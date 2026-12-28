// /api/crm/* — mini-CRM op de leads in D1. Alleen voor de beheerder.
//   POST   session            inloggen met { password }
//   GET    session            { active }: is er een geldige sessie?
//   DELETE session            uitloggen
//   GET    leads              lijst met opvolging; ?q= zoeken, ?status= filter, ?after= volgende bladzijde
//   PATCH  leads/<id>         { status }
//   GET    leads/<id>/notes   notities
//   POST   leads/<id>/notes   { id, body }
// Instellingen (zie leads/README.md): LEADS_DB, LEAD_HASH_SALT en het secret
// CRM_PASSWORD_HASH. Ontbreekt er een, dan is alles dicht (503).
import content from "../../../content.json";
import { CONTROL, UUID, rateKey, readBody } from "../leads.js";

const COOKIE = "__Host-dlc_crm";
const SESSION_MS = 8 * 3_600_000;
const HOUR = 3_600_000;
const MAX_LOGINS = 10;
const PAGE = 50;
const MAX_NOTE = 2000;
const STATUSES = content.crm.statuses.map((s) => s.id);

const encoder = new TextEncoder();
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
const rows = async (statement) => (await statement.run()).results;

function reply(status, data, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      ...headers,
    },
  });
}
const fail = (status, code, headers) => reply(status, { ok: false, code }, headers);
const cookie = (value, seconds) => ({
  "Set-Cookie": `${COOKIE}=${value}; Path=/; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Strict`,
});

function sameText(a, b) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Het wachtwoord is mee-ondertekend: een nieuw wachtwoord beëindigt alle sessies.
async function sessionKey(env, token) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.CRM_PASSWORD_HASH),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(token)));
}

async function currentSession(request, env) {
  const match = (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`));
  if (!match) return null;
  const key = await sessionKey(env, match[1]);
  const found = await rows(env.LEADS_DB.prepare("SELECT 1 FROM crm_sessions WHERE key = ? AND expires_at > ?").bind(key, Date.now()));
  return found.length ? key : null;
}

async function login(request, env, body) {
  const db = env.LEADS_DB;
  const now = Date.now();
  const hour = Math.floor(now / HOUR);
  const attempt = await rateKey(request, env, `login|${hour}`);
  const [rate] = await rows(db.prepare("INSERT INTO lead_rate (key, hour, count) VALUES (?, ?, 1) "
    + "ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count").bind(attempt, hour));
  if (rate.count > MAX_LOGINS) return fail(429, "rate", { "Retry-After": "3600" });

  const password = typeof body?.password === "string" && body.password.length <= 200 ? body.password.trim() : "";
  const hash = hex(await crypto.subtle.digest("SHA-256", encoder.encode(password)));
  if (!sameText(hash, env.CRM_PASSWORD_HASH)) return fail(401, "password");

  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare("DELETE FROM crm_sessions WHERE expires_at <= ?").bind(now),
    db.prepare("DELETE FROM lead_rate WHERE key = ? OR hour < ?").bind(attempt, hour),
    db.prepare("INSERT INTO crm_sessions (key, expires_at) VALUES (?, ?)").bind(await sessionKey(env, token), now + SESSION_MS),
  ]);
  return reply(200, { ok: true }, cookie(token, SESSION_MS / 1000));
}

// Stand van de e-mails na 3 en 7 dagen, per lead-id. Null als migratie 0003
// nog niet is gedraaid; de leadlijst moet dan gewoon blijven werken.
async function followups(db, ids) {
  let found;
  try {
    found = await rows(db.prepare("SELECT lead_id, kind, status, due_at, next_at, sent_at FROM email_queue "
      + "WHERE kind IN ('opvolg3', 'opvolg7') AND lead_id IN (SELECT value FROM json_each(?)) ORDER BY kind").bind(JSON.stringify(ids)));
  } catch (error) {
    if (/no such table: email_queue/.test(error?.message)) return null;
    throw error;
  }
  const byLead = Object.fromEntries(ids.map((id) => [id, []]));
  for (const { lead_id, kind, status, due_at, next_at, sent_at } of found) {
    // 'bezig' duurt hooguit een kwartier en telt hier als gepland. Bij 'wacht' is
    // next_at de eerstvolgende poging. Van overslaan of mislukken is geen tijdstip bekend.
    const at = status === "verzonden" ? sent_at : status === "wacht" ? next_at : due_at;
    byLead[lead_id].push({ day: Number(kind.slice(-1)), status: status === "bezig" ? "wacht" : status, at });
  }
  return byLead;
}

async function listLeads(db, search) {
  const q = (search.get("q") || "").trim();
  const status = search.get("status") || "";
  const [created = "", id = ""] = (search.get("after") || "").split("|");
  if (q.length > 100 || (status && !STATUSES.includes(status))
    || (created && !(UUID.test(id) && !Number.isNaN(Date.parse(created))))) return fail(422, "invalid");
  // instr in plaats van LIKE: geen jokertekens en geen limiet op de lengte van het patroon.
  const found = await rows(db.prepare(
    "SELECT l.*, (SELECT count(*) FROM lead_notes n WHERE n.lead_id = l.id) AS notes FROM leads l "
    + "WHERE (?1 = '' OR l.status = ?1) "
    + "AND (?2 = '' OR instr(lower(l.name || char(10) || l.email || char(10) || l.build || char(10) || coalesce(l.stuck, '')), lower(?2)) > 0) "
    + "AND (?3 = '' OR (l.created_at, l.id) < (?3, ?4)) "
    + "ORDER BY l.created_at DESC, l.id DESC LIMIT ?5").bind(status, q, created, id, PAGE + 1));
  const page = found.slice(0, PAGE);
  const last = page[page.length - 1];
  const mails = await followups(db, page.map((lead) => lead.id));
  return reply(200, {
    ok: true,
    leads: page.map(({ quiz_answers, stack_choice, privacy_version, ...lead }) => ({
      ...lead, quiz: JSON.parse(quiz_answers), stack: JSON.parse(stack_choice), followups: mails && mails[lead.id],
    })),
    next: found.length > PAGE ? `${last.created_at}|${last.id}` : "",
  });
}

async function setStatus(db, id, body) {
  if (!STATUSES.includes(body?.status)) return fail(422, "invalid");
  const changed = await rows(db.prepare("UPDATE leads SET status = ? WHERE id = ? RETURNING status").bind(body.status, id));
  return changed.length ? reply(200, { ok: true, status: changed[0].status }) : fail(404, "not_found");
}

async function addNote(db, leadId, body) {
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text || text.length > MAX_NOTE || CONTROL.test(text) || typeof body.id !== "string" || !UUID.test(body.id)) return fail(422, "invalid");
  // Zelfde id nogmaals (nieuwe poging na een storing) geeft geen dubbele notitie.
  await db.prepare("INSERT INTO lead_notes (id, lead_id, created_at, body) SELECT ?, id, ?, ? FROM leads WHERE id = ? "
    + "ON CONFLICT (id) DO NOTHING").bind(body.id, new Date().toISOString(), text, leadId).run();
  const [note] = await rows(db.prepare("SELECT id, created_at, body FROM lead_notes WHERE id = ? AND lead_id = ?").bind(body.id, leadId));
  return note ? reply(201, { ok: true, note }) : fail(404, "not_found");
}

export async function onRequest({ request, env, params }) {
  if (!env.LEADS_DB || !env.LEAD_HASH_SALT || !/^[0-9a-f]{64}$/.test(env.CRM_PASSWORD_HASH || "")) return fail(503, "unavailable");
  const url = new URL(request.url);
  const method = request.method;
  if (method !== "GET" && request.headers.get("Origin") !== url.origin) return fail(403, "origin");
  try {
    let body = null;
    if (method === "POST" || method === "PATCH") {
      if (!/^application\/json\s*(;|$)/i.test(request.headers.get("Content-Type") || "")) return fail(415, "type");
      const read = await readBody(request);
      if (read.code) return fail(read.code === "too_large" ? 413 : 400, read.code);
      body = read.body;
    }
    const path = params.path || [];
    const route = `${method} ${path.map((part, i) => (i === 1 ? ":id" : part)).join("/")}`;
    if (route === "POST session") return await login(request, env, body);

    // Na de sessievraag is alles alleen met login, ook onbekende adressen.
    const session = await currentSession(request, env);
    if (route === "GET session") return reply(200, { ok: true, active: session !== null });
    if (!session) return fail(401, "auth");
    const db = env.LEADS_DB;
    if (route === "DELETE session") {
      await db.prepare("DELETE FROM crm_sessions WHERE key = ?").bind(session).run();
      return reply(200, { ok: true }, cookie("", 0));
    }
    if (route === "GET leads") return await listLeads(db, url.searchParams);
    const id = path[1];
    if (route === "PATCH leads/:id") return await setStatus(db, id, body);
    if (route === "POST leads/:id/notes") return await addNote(db, id, body);
    if (route === "GET leads/:id/notes") {
      return reply(200, { ok: true, notes: await rows(db.prepare(
        "SELECT id, created_at, body FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC, id").bind(id)) });
    }
    return fail(404, "not_found");
  } catch (error) {
    // Alleen de foutsoort loggen: een databasefout kan persoonsgegevens bevatten.
    console.error("crm mislukt:", error instanceof Error ? error.name : "onbekend");
    return fail(500, "server");
  }
}
