// POST /api/cron/emails — verstuurt e-mails die aan de beurt zijn.
// Cloudflare Pages kent geen eigen planning; .github/workflows/email-opvolging.yml
// roept deze route elk uur aan met Authorization: Bearer <EMAIL_CRON_SECRET>.
// Het antwoord bevat alleen aantallen: de logs van een publieke repo zijn openbaar.
import { sameSecret, sendDue } from "../../../leads/email.js";

const reply = (status, data, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex", ...headers,
  },
});

export async function onRequest({ request, env }) {
  if (request.method !== "POST") return reply(405, { ok: false, code: "method" }, { Allow: "POST" });
  const secret = env.EMAIL_CRON_SECRET || "";
  if (!env.LEADS_DB || !env.LEAD_HASH_SALT || secret.length < 32) return reply(503, { ok: false, code: "unavailable" });
  try {
    if (!(await sameSecret(env, request.headers.get("Authorization") || "", `Bearer ${secret}`))) return reply(401, { ok: false, code: "auth" });
    const total = await sendDue(env, new URL(request.url).origin, { final: true });
    // Geen 200 als er iets te herstellen is: dan faalt de geplande taak zichtbaar.
    const ok = !total.mislukt && !total.instelling;
    return reply(ok ? 200 : 502, { ok, ...total });
  } catch (error) {
    console.error("e-mails verwerken mislukt:", error instanceof Error ? error.name : "onbekend");
    return reply(500, { ok: false, code: "server" });
  }
}
