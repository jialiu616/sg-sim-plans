const USER_AGENT =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.text();
}

export function stripHtml(html) {
  return String(html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&dollar;/gi, "$")
    .replace(/&#(?:36|x24);/gi, "$")
    .replace(/&pound;/gi, "£")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function findPrices(text) {
  const prices = [];
  const pattern = /(?:S\$|\$)\s*(\d+(?:\.\d{1,2})?)/gi;
  for (const match of String(text).matchAll(pattern)) {
    prices.push(Number(match[1]));
  }
  return prices;
}

export function findDataGB(text) {
  const values = [];
  const pattern =
    /(\d+(?:\.\d+)?)\s*(GB|TB)\b|\b(unlimited)\s*(?:data)?/gi;
  for (const match of String(text).matchAll(pattern)) {
    if (match[3]) values.push(Infinity);
    else values.push(Number(match[1]) * (match[2].toUpperCase() === "TB" ? 1024 : 1));
  }
  return values;
}

export function validatePlan(plan) {
  const errors = [];
  if (!plan || typeof plan !== "object") return ["Plan must be an object"];
  if (typeof plan.planName !== "string" || !plan.planName.trim()) {
    errors.push("planName is required");
  }
  if (typeof plan.price !== "number" || !Number.isFinite(plan.price) || plan.price < 0) {
    errors.push("price must be a non-negative number");
  }
  if (
    typeof plan.dataGB !== "number" ||
    (!Number.isFinite(plan.dataGB) && plan.dataGB !== Infinity) ||
    plan.dataGB < 0
  ) {
    errors.push("dataGB must be a non-negative number or Infinity");
  }
  if (typeof plan.raw !== "string") errors.push("raw must be a string");
  return errors;
}

export function makeResult(provider, plans, warnings = []) {
  const validPlans = [];
  for (const plan of plans) {
    const errors = validatePlan(plan);
    if (errors.length) warnings.push(`${plan?.planName ?? "Unknown plan"}: ${errors.join(", ")}`);
    else validPlans.push(plan);
  }
  return {
    provider,
    ok: validPlans.length > 0,
    plans: validPlans,
    warnings,
    error: validPlans.length ? null : "No valid plans parsed",
  };
}

/**
 * Extract (dataGB, price) candidate pairs that appear close together in
 * page text (either order). Defensive: filters implausible values and
 * de-duplicates. Returns [] when nothing plausible is found.
 */
export function extractCandidates(text, provider) {
  const seen = new Map();
  const dataRe = /(\d{2,4})\s*GB\b/gi;
  for (const m of String(text).matchAll(dataRe)) {
    const dataGB = Number(m[1]);
    if (dataGB < 50 || dataGB > 3000) continue;
    const window = text.slice(Math.max(0, m.index - 220), m.index + 220);
    const prices = findPrices(window).filter(p => p >= 4 && p <= 90);
    if (!prices.length) continue;
    // nearest price to the data mention
    let best = null, bestDist = 1e9;
    for (const pm of window.matchAll(/(?:S\$|\$)\s*(\d+(?:\.\d{1,2})?)/gi)) {
      const p = Number(pm[1]); if (p < 4 || p > 90) continue;
      const d = Math.abs(pm.index - 220);
      if (d < bestDist) { bestDist = d; best = p; }
    }
    if (best === null) continue;
    const key = dataGB + "@" + best;
    if (!seen.has(key)) seen.set(key, { planName: provider + " " + dataGB + "GB", price: best, dataGB, raw: window.trim().slice(0, 240) });
  }
  return [...seen.values()].sort((a,b)=>a.price-b.price).slice(0, 12);
}

export async function scrapeProvider(provider, url) {
  try {
    const text = stripHtml(await fetchText(url));
    const plans = extractCandidates(text, provider);
    if (!plans.length) return { provider, ok: false, plans: [], warnings: [], error: "No price/data pairs parsed from " + url };
    return { provider, ok: true, plans, warnings: [], error: null };
  } catch (e) {
    return { provider, ok: false, plans: [], warnings: [], error: String(e.message || e) };
  }
}
