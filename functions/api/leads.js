// POST /api/leads — slaat een aanvraag op in D1.
// Pages Function (draait op Cloudflare Workers). Bindings, zie leads/README.md:
//   LEADS_DB          D1-database
//   LEAD_HASH_SALT    secret, voor de code waarmee we pogingen per IP tellen
//   ALLOWED_ORIGINS   optioneel, extra origins gescheiden door komma's
// Bewust zonder `with { type: "json" }`: de build van Cloudflare Pages kan dat niet lezen.
import content from "../../content.json";
import { enqueue, sendDue, sign } from "../../leads/email.js";

const MAX_BODY = 20_000;
const MAX_PER_HOUR = 5;
const MIN_FILL_MS = 2_000;
const RETENTION_DAYS = 365;
const HOUR = 3_600_000;

const LANGS = ["nl", "en", "de", "fr", "es"];
const quiz = content.funnel.quiz;
const TIERS = [...content.pricingTiers].sort((a, b) => a.order - b.order).map((t) => t.slug);
const CHOICES = ["intake", ...TIERS, "onbekend"];
const COSTS = ["all", ...content.funnel.stack.costs.map((x) => x.id)];
const GOALS = ["all", ...content.funnel.stack.goals.map((x) => x.id)];
const KEYS = ["id", "lang", "name", "email", "tier", "build", "stuck", "quiz", "stack", "consent", "followup", "trap", "elapsed", "slot"];
// Gewenst intakemoment, lokale tijd Europe/Amsterdam, bv. "2027-01-12T17:30" (zie /intake/).
// Alleen tijden uit content.intake.slotTimes, binnen windowStart-windowEnd, op intake.weekdays.
const INTAKE = content.intake;
const SLOT = /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;
const SLOT_DAYS = 120;
const toMin = (hhmm) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3, 5);
// Blok = intake + buffer. Slot moet in de lijst staan en het blok moet uiterlijk op windowEnd eindigen.
export const BLOCK = INTAKE.durationMinutes + (INTAKE.bufferMinutes || 0);
export function inWindow(hhmm) {
  return INTAKE.slotTimes.includes(hhmm) && toMin(hhmm) >= toMin(INTAKE.windowStart)
    && toMin(hhmm) + BLOCK <= toMin(INTAKE.windowEnd);
}
// Twee slots op dezelfde dag overlappen als hun blokken (intake + buffer) elkaar raken.
export const overlaps = (a, b) => a.slice(0, 10) === b.slice(0, 10) && Math.abs(toMin(a.slice(11)) - toMin(b.slice(11))) < BLOCK;
export function validSlot(v, now = Date.now()) {
  const m = typeof v === "string" && SLOT.exec(v);
  if (!m) return false;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  const d = new Date(t);
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return false;
  if (!inWindow(`${m[4]}:${m[5]}`) || !INTAKE.weekdays.includes(d.getUTCDay() || 7)) return false;
  // Ruime marge rond UTC+1/UTC+2: niet in het verleden, niet verder dan SLOT_DAYS.
  return t > now - 2 * HOUR && t < now + SLOT_DAYS * 24 * HOUR;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const EMAIL = /^[^\s@<>"'(),;:\\[\]]+@[^\s@<>"'(),;:\\[\]]+\.[^\s@<>"'(),;:\\[\].]{2,}$/;
const LINK = /https?:\/\/|www\./gi;
export const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const hasOnly = (v, keys) => Object.keys(v).every((k) => keys.includes(k));

// Zelfde regel als advise() in assets/funnel.js; scripts/check-leads.mjs
// vergelijkt beide voor alle antwoordcombinaties.
export function advise(answers) {
  const score = {};
  let goalTier = null;
  for (const q of quiz.questions) {
    const option = q.options.find((o) => o.id === answers[q.id]);
    score[option.tier] = (score[option.tier] || 0) + option.points;
    if (q.id === quiz.tiebreakQuestion) goalTier = option.tier;
  }
  const max = Math.max(...Object.values(score));
  const top = TIERS.filter((t) => score[t] === max);
  return top.includes(goalTier) ? goalTier : top[0];
}

function validQuiz(v) {
  return isObject(v) && Object.keys(v).length === quiz.questions.length
    && quiz.questions.every((q) => Object.hasOwn(v, q.id) && q.options.some((o) => o.id === v[q.id]));
}

/** Geeft { lead } of { fields }: per veld de reden van afwijzing. */
export function validate(body) {
  if (!isObject(body) || !hasOnly(body, KEYS)) return { fields: { body: "invalid" } };
  const fields = {};
  const text = (key, max, required, singleLine) => {
    const value = typeof body[key] === "string" ? body[key].trim() : null;
    if (value === null || value.length > max || (required && !value) || CONTROL.test(value)
      || (singleLine && /[\r\n\t]/.test(value))) fields[key] = "invalid";
    return value;
  };
  const name = text("name", 100, true, true);
  const email = text("email", 254, true, true);
  const build = text("build", 2000, true);
  const stuck = text("stuck", 2000, false);
  if (!fields.name && name.search(LINK) >= 0) fields.name = "invalid";
  if (!fields.email && !EMAIL.test(email)) fields.email = "invalid";
  if (!fields.build && !fields.stuck && ((build + " " + stuck).match(LINK) || []).length > 5) fields.build = "links";
  if (typeof body.id !== "string" || !UUID.test(body.id)) fields.id = "invalid";
  if (!LANGS.includes(body.lang)) fields.lang = "invalid";
  if (!CHOICES.includes(body.tier)) fields.tier = "invalid";
  if (body.consent !== true) fields.consent = "required";
  if (![true, false, undefined].includes(body.followup)) fields.followup = "invalid";
  if (body.slot !== undefined && body.slot !== null && !validSlot(body.slot)) fields.slot = "invalid";
  if (body.tier !== "intake" && body.slot) fields.slot = "invalid";
  if (!Number.isFinite(body.elapsed) || body.elapsed < 0) fields.elapsed = "invalid";
  if (body.quiz !== null && !validQuiz(body.quiz)) fields.quiz = "invalid";
  if (body.stack !== null && !(isObject(body.stack) && Object.keys(body.stack).length === 2
    && COSTS.includes(body.stack.cost) && GOALS.includes(body.stack.goal))) fields.stack = "invalid";
  if (Object.keys(fields).length) return { fields };
  return { lead: { id: body.id, lang: body.lang, name, email, tier: body.tier, build, stuck, quiz: body.quiz, stack: body.stack, slot: body.slot || null } };
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  const extra = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return [new URL(request.url).origin, ...extra].includes(origin) ? origin : null;
}

export async function readBody(request) {
  if (Number(request.headers.get("Content-Length")) > MAX_BODY) return { code: "too_large" };
  const chunks = [];
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); return { code: "too_large" }; }
      chunks.push(value);
    }
  }
  try {
    return { body: JSON.parse(await new Blob(chunks).text()) };
  } catch {
    return { code: "invalid" };
  }
}

// IPv6-gebruikers hebben een heel /64-blok; dat telt als één afzender.
export function ipGroup(ip) {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [left, right] = ip.split("::");
  const head = left ? left.split(":") : [];
  const tail = right ? right.split(":") : [];
  const full = right === undefined ? head : [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail];
  return full.slice(0, 4).map((x) => parseInt(x, 16).toString(16)).join(":");
}

export async function rateKey(request, env, hour) {
  const ip = ipGroup(request.headers.get("CF-Connecting-IP") || "onbekend");
  return sign(env, `${hour}|${ip}`);
}

async function store(request, env, lead) {
  const db = env.LEADS_DB;
  const now = Date.now();
  const hour = Math.floor(now / HOUR);
  const key = await rateKey(request, env, hour);
  const [, , rate] = await db.batch([
    db.prepare("DELETE FROM lead_rate WHERE hour < ?").bind(hour),
    db.prepare("DELETE FROM leads WHERE status <> 'klant' AND created_at < ?")
      .bind(new Date(now - RETENTION_DAYS * 24 * HOUR).toISOString()),
    db.prepare("INSERT INTO lead_rate (key, hour, count) VALUES (?, ?, 1) "
      + "ON CONFLICT (key) DO UPDATE SET count = count + 1 RETURNING count").bind(key, hour),
  ]);
  if (rate.results[0].count > MAX_PER_HOUR) return false;
  // Slot al bezet door een andere lead: weigeren. De unieke index (0005) vangt gelijktijdige aanvragen.
  if (lead.slot) {
    const { results } = await db.prepare("SELECT intake_slot AS slot FROM leads WHERE substr(intake_slot, 1, 10) = ? AND id <> ?")
      .bind(lead.slot.slice(0, 10), lead.id).run();
    if (results.some((r) => overlaps(r.slot, lead.slot))) return "taken";
  }
  // Zelfde id nogmaals (dubbelklik, nieuwe poging) geeft geen tweede lead.
  const inserted = await db.prepare("INSERT INTO leads (id, created_at, lang, name, email, chosen_tier, advised_tier, "
    + "build, stuck, quiz_answers, stack_choice, consent_at, privacy_version, intake_slot) "
    + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING")
    .bind(lead.id, new Date(now).toISOString(), lead.lang, lead.name, lead.email, lead.tier,
      lead.quiz ? advise(lead.quiz) : null, lead.build, lead.stuck || null,
      lead.quiz ? JSON.stringify(lead.quiz) : null, lead.stack ? JSON.stringify(lead.stack) : null,
      new Date(now).toISOString(), content.privacy.version, lead.slot).run()
    .catch((error) => { if (lead.slot && /UNIQUE/i.test(String(error && error.message))) return "taken"; throw error; });
  return inserted === "taken" ? "taken" : true;
}

// De lead staat al in D1. Een fout hier, ook een ontbrekende migratie of een
// storing bij Resend, mag het antwoord aan de bezoeker nooit veranderen.
async function mail(context, lead, followup) {
  const report = (error) => console.error("e-mail klaarzetten of versturen mislukt:", error instanceof Error ? error.name : "onbekend");
  try {
    await enqueue(context.env.LEADS_DB, lead, followup);
    const sending = sendDue(context.env, new URL(context.request.url).origin, { leadId: lead.id }).catch(report);
    if (context.waitUntil) context.waitUntil(sending);
    else await sending;
  } catch (error) {
    report(error);
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const origin = allowedOrigin(request, env);
  const reply = (status, data, extra = {}) => new Response(data ? JSON.stringify(data) : null, {
    status,
    headers: {
      ...(data ? { "Content-Type": "application/json; charset=utf-8" } : {}),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      Vary: "Origin",
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
      ...extra,
    },
  });
  const fail = (status, code, extra, fields) => reply(status, { ok: false, code, ...(fields ? { fields } : {}) }, extra);

  if (!["POST", "OPTIONS"].includes(request.method)) return fail(405, "method", { Allow: "POST, OPTIONS" });
  if (!origin) return fail(403, "origin");
  if (request.method === "OPTIONS") {
    return reply(204, null, {
      "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400",
    });
  }
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get("Content-Type") || "")) return fail(415, "type");
  if (!env.LEADS_DB || !env.LEAD_HASH_SALT) return fail(503, "unavailable");

  try {
    const { body, code } = await readBody(request);
    if (code) return fail(code === "too_large" ? 413 : 400, code);
    // Honeypot gevuld: doe alsof het gelukt is, sla niets op.
    if (isObject(body) && body.trap) return reply(201, { ok: true });
    const { lead, fields } = validate(body);
    if (fields) return fail(422, "invalid", {}, fields);
    if (body.elapsed < MIN_FILL_MS) return fail(422, "too_fast");
    const stored = await store(request, env, lead);
    if (stored === "taken") return fail(409, "slot_taken", {}, { slot: "taken" });
    if (!stored) return fail(429, "rate", { "Retry-After": "3600" });
    await mail(context, lead, body.followup === true);
    return reply(201, { ok: true });
  } catch (error) {
    // Alleen de foutsoort loggen: een databasefout kan persoonsgegevens bevatten.
    console.error("lead opslaan mislukt:", error instanceof Error ? error.name : "onbekend");
    return fail(500, "server");
  }
}
