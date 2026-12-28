// Controleert de e-mailopvolging: klaarzetten, versturen, opnieuw proberen,
// planning, afmelden en toegang. Resend is nagebootst; er gaat niets de deur uit.
// Gebruik: node scripts/check-email.mjs (Node 22.15 of nieuwer)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

registerHooks({
  load: (url, context, next) => url.endsWith(".json")
    ? { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true }
    : next(url, context),
});
const { onRequest: leads } = await import("../functions/api/leads.js");
const { onRequest: cron } = await import("../functions/api/cron/emails.js");
const { onRequest: stop } = await import("../functions/api/unsubscribe.js");
const nl = JSON.parse(readFileSync("content.json", "utf8"));

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const site = "https://site.test";
const secret = "s".repeat(32);
let sql, env, sent, answer, ip = 0;
const log = [];
console.error = (...a) => log.push(a.join(" "));
const realNow = Date.now;
let shift = 0;
Date.now = () => realNow() + shift;

globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://api.resend.com/emails");
  const mail = { ...JSON.parse(options.body), key: options.headers["Idempotency-Key"], auth: options.headers.Authorization };
  const result = answer(mail);
  if (result instanceof Error) throw result;
  if (result.status === 200) sent.push(mail);
  return Response.json(result.body, { status: result.status });
};
const good = () => ({ status: 200, body: { id: "re_1" } });
const bad = (status, name) => () => ({ status, body: { name, message: "Fout bij test@example.com" } });

function reset(migrations = ["0001_leads", "0002_crm", "0003_email", "0004_intake", "0005_intake_uniek"]) {
  sql = new DatabaseSync(":memory:");
  for (const f of migrations) sql.exec(readFileSync(`leads/migrations/${f}.sql`, "utf8"));
  const LEADS_DB = {
    prepare(q) {
      const make = (args) => ({ bind: (...a) => make(a), run: async () => ({ results: sql.prepare(q).all(...args) }) });
      return make([]);
    },
    batch: (list) => Promise.all(list.map((s) => s.run())),
  };
  env = { LEADS_DB, LEAD_HASH_SALT: "test", RESEND_API_KEY: "re_test", ADMIN_NOTIFY_EMAIL: "ben@example.com", EMAIL_CRON_SECRET: secret };
  sent = []; answer = good; shift = 0; log.length = 0;
}
const quiz = Object.fromEntries(nl.funnel.quiz.questions.map((q) => [q.id, q.options[0].id]));
async function submit(over = {}) {
  const body = { id: crypto.randomUUID(), lang: "nl", name: "Zoë Test", email: "test@example.com", tier: "kickstart", build: "Een site",
    stuck: "", quiz: null, stack: null, consent: true, followup: false, trap: "", elapsed: 9000, ...over };
  const waiting = [];
  const res = await leads({ env, waitUntil: (p) => waiting.push(p), request: new Request(`${site}/api/leads`, {
    method: "POST", body: JSON.stringify(body), headers: { Origin: site, "Content-Type": "application/json", "CF-Connecting-IP": `198.51.100.${++ip}` },
  }) });
  await Promise.all(waiting);
  return { id: body.id, status: res.status };
}
async function run(auth = `Bearer ${secret}`, method = "POST") {
  const res = await cron({ env, request: new Request(`${site}/api/cron/emails`, { method, headers: auth ? { Authorization: auth } : {} }) });
  return { ...(await res.json()), status: res.status };
}
const queue = (kind) => sql.prepare("SELECT * FROM email_queue WHERE kind = ? ORDER BY created_at, key").all(kind);
const lead = (id) => sql.prepare("SELECT * FROM leads WHERE id = ?").get(id);
const to = (address) => sent.filter((m) => m.to[0] === address);

// Nieuwe lead zonder opvolging: alleen bevestiging en melding.
reset();
const a = await submit({ quiz });
assert.equal(a.status, 201);
assert.deepEqual(sent.map((m) => m.key).sort(), [`bevestiging/${a.id}`, `melding/${a.id}`]);
const [confirm] = to("test@example.com");
assert.equal(confirm.auth, "Bearer re_test");
assert.equal(confirm.from, `Benjamin Smit <${nl.siteSettings.email}>`);
assert.ok(!/BENjamin|undefined|[Ii]ntakemoment/.test(confirm.text), "gewone aanvraag: geen slotregel");
assert.ok(confirm.text.startsWith("Hoi Zoë Test,") && confirm.text.includes("Kickstart"));
assert.ok(!/\{\w+\}|undefined/.test(JSON.stringify(sent.map(({ html, text, subject }) => [html, text, subject]))));
const link = confirm.headers["List-Unsubscribe"].slice(1, -1);
assert.ok(link.startsWith(`${site}/api/unsubscribe?lead=${a.id}&code=`) && confirm.text.includes(link));
const [notice] = to("ben@example.com");
assert.equal(notice.reply_to, "test@example.com");
for (const part of ["Zoë Test", "test@example.com", "Kickstart", "https://datalabcoach.nl/crm/", ...nl.funnel.quiz.questions.map((q) => q.options[0].label)]) assert.ok(notice.text.includes(part), part);
assert.ok(!notice.headers);
// Ook vanaf een pages.dev-adres wijst de melding naar het vaste CRM-adres.
const { buildMessage } = await import("../leads/email.js");
const previewNotice = await buildMessage(env, "melding", lead(a.id), "https://test.dlc-4-ag2-git.pages.dev");
// Intake met slot: moment in bevestiging en melding; zonder slot geen regel.
assert.ok(!/intakemoment/i.test(notice.text));
for (const kind of ["bevestiging", "melding"]) {
  const m = await buildMessage(env, kind, { ...lead(a.id), intake_slot: "2027-01-12T10:30" }, site);
  assert.ok(m.text.includes("Gekozen intakemoment: dinsdag 12 januari 2027 om 10:30 (Europe/Amsterdam)"), kind);
  assert.ok(m.html.includes("dinsdag 12 januari 2027 om 10:30") && !/undefined|\{\w+\}/.test(m.text + m.html), kind);
}
// .ics-bijlage: alleen bij een bevestiging met slot, nooit bij gewone aanvragen of meldingen.
assert.ok(!confirm.attachments && !notice.attachments, "gewone aanvraag: geen bijlage");
{
  const m = await buildMessage(env, "bevestiging", { ...lead(a.id), intake_slot: "2027-01-12T10:30" }, site);
  assert.equal(m.attachments.length, 1);
  const [att] = m.attachments;
  assert.deepEqual([att.filename, att.content_type], ["intake-datalabcoach.ics", "text/calendar"]);
  const ics = Buffer.from(att.content, "base64").toString("utf8");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.trimEnd().endsWith("END:VCALENDAR"));
  for (const part of ["BEGIN:VEVENT", "TZID:Europe/Amsterdam", "DTSTART;TZID=Europe/Amsterdam:20270112T103000",
    "DTEND;TZID=Europe/Amsterdam:20270112T105000", "SUMMARY:Intake Datalab Coach met Benjamin Smit",
    `UID:${a.id}@datalabcoach.nl`, "ORGANIZER;CN=Benjamin Smit:mailto:", "mailto:test@example.com"]) assert.ok(ics.includes(part), part);
  assert.ok(ics.split("\r\n").every((l) => Buffer.byteLength(l) <= 75), "regels gevouwen");
  assert.equal(m.from, `Benjamin Smit <${nl.siteSettings.email}>`);
  assert.ok(m.text.includes("Benjamin Smit"));
  // Ongeldig slot voor de agenda: mail gaat door, zonder bijlage.
  const broken = await buildMessage(env, "bevestiging", { ...lead(a.id), intake_slot: "2027-02-31T10:30" }, site);
  assert.ok(!broken.attachments && broken.text);
  const melding = await buildMessage(env, "melding", { ...lead(a.id), intake_slot: "2027-01-12T10:30" }, site);
  assert.ok(!melding.attachments);
  // De helper weigert een ongeldig slot.
  const { buildIcs } = await import("../leads/ics.js");
  assert.throws(() => buildIcs({ uid: "x", slot: "geen", summary: "s", organizerName: "B", organizerEmail: "b@x" }));
}
log.length = 0;
assert.ok(previewNotice.html.includes('href="https://datalabcoach.nl/crm/"') && !JSON.stringify(previewNotice).includes("pages.dev"));
assert.equal(queue("opvolg3").length, 0);
// Dubbel versturen geeft geen dubbele e-mail.
await submit({ id: a.id });
assert.equal(sent.length, 2);

// Reeks met toestemming: dag 3 en dag 7, elk één keer.
reset();
const b = await submit({ followup: true });
assert.ok(lead(b.id).followup_consent_at);
assert.deepEqual([(await run()).verzonden, sent.length], [0, 2]);
shift = 3 * DAY - HOUR; assert.equal((await run()).verzonden, 0);
shift = 3 * DAY + HOUR; assert.equal((await run()).verzonden, 1);
assert.equal((await run()).verzonden, 0);
shift = 7 * DAY + HOUR; assert.equal((await run()).verzonden, 1);
assert.deepEqual(to("test@example.com").map((m) => m.key.split("/")[0]), ["bevestiging", "opvolg3", "opvolg7"]);

// Geen opvolging meer zodra Ben de lead heeft opgepakt.
reset();
const c = await submit({ followup: true });
sql.prepare("UPDATE leads SET status = 'gesproken' WHERE id = ?").run(c.id);
shift = 3 * DAY + HOUR; assert.equal((await run()).vervallen, 1);
assert.equal(queue("opvolg3")[0].last_error, "al_opgevolgd");

// Een nieuwe aanvraag van hetzelfde adres vervangt de oude reeks.
reset();
const d = await submit({ followup: true });
const e = await submit({ followup: true, email: "TEST@example.com" });
assert.deepEqual(queue("opvolg3").map((m) => [m.lead_id, m.status]).sort(), [[d.id, "vervallen"], [e.id, "wacht"]].sort());

// Storing of ontbrekende sleutel: de lead staat er altijd, en de e-mail gaat later alsnog.
for (const failure of [bad(500, "internal_server_error"), bad(429, "rate_limit_exceeded"), bad(401, "validation_error"), () => new Error("timeout test@example.com")]) {
  reset(); answer = failure;
  const r = await submit();
  assert.deepEqual([r.status, Boolean(lead(r.id)), sent.length], [201, true, 0]);
  assert.equal((await run()).verzonden, 0); // nog niet aan de beurt
  answer = good; shift = 20 * 60_000;
  await run();
  assert.equal(sent.length, 2);
  assert.ok(!log.join().includes("@"), "geen e-mailadres in de log");
  assert.ok(!JSON.stringify(sql.prepare("SELECT * FROM email_queue").all()).includes("@"));
}
reset(); delete env.RESEND_API_KEY;
assert.equal((await submit()).status, 201);
assert.deepEqual([(await run()).status, queue("melding")[0].attempts], [502, 0]);
env.RESEND_API_KEY = "re_test";
assert.equal((await run()).verzonden, 2);
// Migratie 0003 nog niet gedraaid: de lead wordt toch opgeslagen.
reset(["0001_leads", "0002_crm", "0004_intake", "0005_intake_uniek"]);
const early = await submit({ followup: true });
assert.deepEqual([early.status, Boolean(lead(early.id))], [201, true]);

// Een definitieve fout stopt en maakt de geplande taak rood; ook na te veel pogingen.
reset(); answer = bad(422, "validation_error");
await submit();
shift = 20 * 60_000;
assert.deepEqual([await run()].map((r) => [r.status, r.mislukt]), [[502, 2]]);
assert.equal((await run()).status, 200);
reset(); answer = bad(500, "internal_server_error");
await submit();
for (let i = 0; i < 40; i++) { shift += HOUR; await run(); }
assert.deepEqual(queue("melding").map((m) => m.status), ["mislukt"]);
assert.ok(queue("melding")[0].attempts <= 7);
// Veel te laat: niet meer versturen.
reset(); delete env.RESEND_API_KEY;
await submit();
env.RESEND_API_KEY = "re_test"; shift = 3 * DAY;
assert.deepEqual([(await run()).mislukt, sent.length], [2, 0]);

// Twee verwerkingen tegelijk versturen samen elke e-mail één keer; een vastgelopen poging komt vrij.
reset(); delete env.RESEND_API_KEY;
await submit(); await submit({ email: "ander@example.com" });
env.RESEND_API_KEY = "re_test";
await Promise.all([run(), run(), run()]);
assert.deepEqual([sent.length, new Set(sent.map((m) => m.key)).size], [4, 4]);
sql.prepare("UPDATE email_queue SET status = 'bezig', next_at = ? WHERE kind = 'melding'").run(Date.now() + 1000);
assert.equal((await run()).verzonden, 0);
shift = HOUR; assert.equal((await run()).verzonden, 2);

// Formulier is niet te gebruiken om iemand te bestoken of een webadres te mailen.
reset();
for (let i = 0; i < 5; i++) await submit({ name: "kwaad.example" });
assert.deepEqual([to("test@example.com").length, to("ben@example.com").length], [3, 5]);
assert.ok(!JSON.stringify(to("test@example.com")).includes("kwaad"));
reset();
await submit({ name: "<b>Jan</b> $& {choice}" });
assert.ok(to("ben@example.com")[0].html.includes("&#60;b&#62;Jan&#60;/b&#62; $&#38; {choice}"));

// Afmelden: GET wijzigt niets, POST stopt alles voor dit adres.
reset();
const f = await submit({ followup: true });
await submit({ email: "Test@example.com" });
const good_link = to("test@example.com")[0].headers["List-Unsubscribe"].slice(1, -1);
const visit = async (method, url = good_link) => {
  const res = await stop({ env, request: new Request(url, { method, body: method === "POST" ? new URLSearchParams({ "List-Unsubscribe": "One-Click" }) : undefined }) });
  return { status: res.status, text: await res.text() };
};
assert.ok((await visit("GET")).text.includes('<form method="post">'));
assert.equal(lead(f.id).unsubscribed_at, null);
for (const url of [good_link.slice(0, -1), good_link.replace(f.id, crypto.randomUUID()), `${site}/api/unsubscribe`, `${site}/api/unsubscribe?lead=x&code=y`]) assert.equal((await visit("POST", url)).status, 400);
assert.equal(lead(f.id).unsubscribed_at, null);
for (let i = 0; i < 2; i++) assert.ok((await visit("POST")).text.includes(nl.emails.unsubscribe.doneTitle));
assert.equal(sql.prepare("SELECT count(*) AS n FROM leads WHERE unsubscribed_at IS NOT NULL").get().n, 2);
const before = sent.length;
shift = 3 * DAY + HOUR; await run(); shift = 7 * DAY + HOUR; await run();
assert.equal(sent.length, before);
assert.equal((await visit("PUT")).status, 405);
// Wie later zelf opnieuw toestemming geeft, krijgt weer een reeks.
await submit({ followup: true }); shift += 3 * DAY + HOUR;
assert.equal((await run()).verzonden, 1);
// Lead gewist: wachtrij ook weg, afmeldlink geeft geen fout.
sql.exec("DELETE FROM leads");
assert.equal(sql.prepare("SELECT count(*) AS n FROM email_queue").get().n, 0);
assert.equal((await visit("POST")).status, 200);

// Verwerkingsroute alleen met het juiste geheim.
for (const auth of ["", "Bearer ", secret, `Bearer ${secret}x`]) assert.equal((await run(auth)).status, 401, auth);
assert.equal((await run(undefined, "GET")).status, 405);
for (const [key, value] of [["EMAIL_CRON_SECRET", undefined], ["EMAIL_CRON_SECRET", "kort"], ["LEADS_DB", undefined]]) {
  const full = env; env = { ...env, [key]: value };
  assert.equal((await run()).status, 503); env = full;
}
console.log("e-mail ok: bevestiging, melding, reeks, storingen, afmelden en toegang");
