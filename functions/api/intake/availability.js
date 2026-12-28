// GET /api/intake/availability — bezette intakemomenten, zonder persoonsgegevens.
// Antwoord: { ok, timezone, taken: ["YYYY-MM-DDTHH:MM", ...] } (lokale tijd Europe/Amsterdam).
// Alleen momenten vanaf vandaag; leest uitsluitend de kolom intake_slot.
import content from "../../../content.json";

const today = (tz, now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export async function onRequest({ request, env }) {
  const reply = (status, data, extra = {}) => new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", ...extra },
  });
  if (request.method !== "GET") return reply(405, { ok: false, code: "method" }, { Allow: "GET" });
  if (!env.LEADS_DB) return reply(503, { ok: false, code: "unavailable" });
  const tz = content.intake.timezone;
  try {
    const { results } = await env.LEADS_DB.prepare("SELECT DISTINCT intake_slot AS slot FROM leads WHERE intake_slot IS NOT NULL AND intake_slot >= ? ORDER BY 1")
      .bind(today(tz)).run();
    return reply(200, { ok: true, timezone: tz, taken: results.map((r) => r.slot) });
  } catch (error) {
    console.error("beschikbaarheid lezen mislukt:", error instanceof Error ? error.name : "onbekend");
    return reply(500, { ok: false, code: "server" });
  }
}
