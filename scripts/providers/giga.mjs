// giga! plan scraper (Codex implementation, Muse integration).
// Defensive: returns ok=false with error on any failure; never throws,
// so callers keep existing data instead of overwriting with empty results.
import { scrapeProvider } from "./_lib.mjs";
export const fetchPlans = () => scrapeProvider("giga!", "https://www.giga.com.sg/mobile-plans");
