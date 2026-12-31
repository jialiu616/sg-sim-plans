// Circles.Life plan scraper (Codex implementation, Muse integration).
// Defensive: returns ok=false with error on any failure; never throws,
// so callers keep existing data instead of overwriting with empty results.
import { scrapeProvider } from "./_lib.mjs";
export const fetchPlans = () => scrapeProvider("Circles.Life", "https://www.circles.life/sg/plans");
