import { fetchPlans as fetchEight } from "./eight.mjs";
import { fetchPlans as fetchSimba } from "./simba.mjs";
import { fetchPlans as fetchGomo } from "./gomo.mjs";
import { fetchPlans as fetchGiga } from "./giga.mjs";
import { fetchPlans as fetchCircles } from "./circles.mjs";
import { fetchPlans as fetchZero1 } from "./zero1.mjs";
import { fetchPlans as fetchZym } from "./zym.mjs";
import { fetchPlans as fetchMaxx } from "./maxx.mjs";

export const PROVIDERS = [
  { provider: "eight", fetchPlans: fetchEight },
  { provider: "simba", fetchPlans: fetchSimba },
  { provider: "gomo", fetchPlans: fetchGomo },
  { provider: "giga", fetchPlans: fetchGiga },
  { provider: "circles", fetchPlans: fetchCircles },
  { provider: "zero1", fetchPlans: fetchZero1 },
  { provider: "zym", fetchPlans: fetchZym },
  { provider: "maxx", fetchPlans: fetchMaxx },
];

export async function fetchAllProviders() {
  const results = [];
  for (const entry of PROVIDERS) {
    try {
      results.push(await entry.fetchPlans());
    } catch (error) {
      results.push({
        provider: entry.provider,
        ok: false,
        plans: [],
        warnings: [],
        error: String(error?.message || error),
      });
    }
  }
  return results;
}
