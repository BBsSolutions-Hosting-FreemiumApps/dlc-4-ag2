// Controleert het mini-CRM: teksten in vijf talen, toegang, sessies, zoeken,
// status en notities, met een SQLite-database in het geheugen.
// Gebruik: node scripts/check-crm.mjs (Node 22.15 of nieuwer)
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";

registerHooks({
  load: (url, context, next) => url.endsWith(".json")
    ? { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true }
    : next(url, context),
});
const { onRequest } = await import("../functions/api/crm/[[path]].js");

// Teksten: zelfde sleutels, plaatshouders en status-ids in elke taal.
const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const nl = read("content.json").crm;
const shape = (v) => Array.isArray(v) ? v.map(shape)
  : typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "id" ? x : shape(x)]))
  : (assert.ok(v.trim(), "lege tekst"), (v.match(/\{\w+\}/g) || []).join());
for (const l of ["en", "de", "fr", "es"]) assert.deepEqual(shape(read(`content.${l}.json`).crm), shape(nl), l);
assert.deepEqual(nl.statuses.map((s) => s.id), ["nieuw", "gesproken", "offerte", "klant"]);

const sql = new DatabaseSync(":memory:");
for (const f of ["0001_leads", "0002_crm", "0004_intake", "0005_intake_uniek"]) sql.exec(readFileSync(`leads/migrations/${f}.sql`, "utf8"));
const LEADS_DB = {
  prepare(q) {
    const make = (args) => ({ bind: (...a) => make(a), run: async () => ({ results: sql.prepare(q).all(...args) }) });
    return make([]);
  },
  batch: (list) => Promise.all(list.map((s) => s.run())),
};
const password = "alleen-voor-deze-test";
const hash = (text) => createHash("sha256").update(text).digest("hex");
const env = { LEADS_DB, LEAD_HASH_SALT: "test", CRM_PASSWORD_HASH: hash(password) };
const site = "https://site.test";
async function call(method, path, { body, cookie, headers = {}, e = env, from = "198.51.100.1" } = {}) {
  const url = new URL(`${site}/api/crm/${path}`);
  const res = await onRequest({
    env: e, params: { path: url.pathname.split("/").slice(3) },
    request: new Request(url, {
      method, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      headers: { Origin: site, "Content-Type": "application/json", "CF-Connecting-IP": from, ...(cookie ? { Cookie: cookie } : {}), ...headers },
    }),
  });
  return { ...(await res.json()), status: res.status, headers: res.headers };
}
const signIn = async () => (await call("POST", "session", { body: { password } })).headers.get("Set-Cookie").split(";")[0];

// Zestig leads, genoeg voor een tweede bladzijde.
const add = sql.prepare("INSERT INTO leads (id, created_at, lang, name, email, chosen_tier, build, consent_at, privacy_version) VALUES (?, ?, 'nl', ?, ?, 'kickstart', ?, '', '')");
const lead = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
for (let i = 1; i <= 60; i++) add.run(lead(i), new Date(Date.UTC(2026, 0, 1, 0, Math.floor(i / 2))).toISOString(), `Persoon ${i}`, `p${i}@example.com`, i === 7 ? "Een 100% WEBSHOP" : "Een site");

// Dicht zonder volledige instellingen, zonder of met een verkeerde sessie.
const routes = [["GET", "leads"], ["PATCH", `leads/${lead(1)}`, { status: "klant" }], ["GET", `leads/${lead(1)}/notes`],
  ["POST", `leads/${lead(1)}/notes`, { id: crypto.randomUUID(), body: "x" }], ["DELETE", "session"], ["GET", "onbekend"], ["GET", "session/x"]];
for (const missing of ["LEADS_DB", "LEAD_HASH_SALT", "CRM_PASSWORD_HASH"]) {
  assert.equal((await call("POST", "session", { body: { password }, e: { ...env, [missing]: undefined } })).status, 503, missing);
}
for (const bad of ["", password, "g".repeat(64)]) assert.equal((await call("GET", "leads", { e: { ...env, CRM_PASSWORD_HASH: bad } })).status, 503);
for (const cookie of [undefined, "__Host-dlc_crm=", `__Host-dlc_crm=${"0".repeat(64)}`, `dlc_crm=${"0".repeat(64)}`]) {
  for (const [method, path, body] of routes) {
    const r = await call(method, path, { body, cookie });
    assert.equal(r.status, 401, `${method} ${path}`);
    assert.deepEqual(Object.keys(r).filter((k) => !["status", "headers"].includes(k)), ["ok", "code"]);
  }
}

assert.equal((await call("GET", "session")).active, false);

// Inloggen: fout wachtwoord, vreemde herkomst, limiet per afzender.
for (const wrong of ["", "fout", hash(password), null, 5, ["x"]]) assert.equal((await call("POST", "session", { body: { password: wrong }, from: "203.0.113.5" })).code, "password");
assert.equal((await call("POST", "session", { body: "null", from: "203.0.113.5" })).status, 401);
assert.equal((await call("POST", "session", { body: { password }, headers: { Origin: "https://kwaad.test" } })).status, 403);
assert.equal((await call("POST", "session", { body: { password }, headers: { "Content-Type": "text/plain" } })).status, 415);
for (let i = 1; i <= 11; i++) assert.equal((await call("POST", "session", { body: { password: "fout" }, from: "203.0.113.9" })).status, i <= 10 ? 401 : 429);
assert.equal((await call("POST", "session", { body: { password }, from: "203.0.113.9" })).status, 429);
const ok = await call("POST", "session", { body: { password } });
assert.equal(ok.status, 200);
const setCookie = ok.headers.get("Set-Cookie");
for (const flag of ["__Host-", "Secure", "HttpOnly", "SameSite=Strict", "Path=/", "Max-Age=28800"]) assert.ok(setCookie.includes(flag), flag);
const cookie = setCookie.split(";")[0];
assert.equal((await call("GET", "session", { cookie })).active, true);
assert.ok(!JSON.stringify(sql.prepare("SELECT * FROM crm_sessions").all()).includes(cookie.split("=")[1]));

// Lijst, bladeren, zoeken en filteren.
const first = await call("GET", "leads", { cookie });
assert.equal(first.leads.length, 50);
assert.equal(first.leads[0].id, lead(60));
assert.equal(first.headers.get("Cache-Control"), "no-store");
const second = await call("GET", `leads?after=${encodeURIComponent(first.next)}`, { cookie });
assert.deepEqual([second.leads.length, second.next, new Set([...first.leads, ...second.leads].map((l) => l.id)).size], [10, "", 60]);
const find = async (q, status = "") => (await call("GET", `leads?${new URLSearchParams({ q, status })}`, { cookie })).leads?.map((l) => l.id);
assert.deepEqual(await find("webshop"), [lead(7)]);
assert.deepEqual(await find("100%"), [lead(7)]);
assert.deepEqual(await find("P12@EXAMPLE"), [lead(12)]);
assert.deepEqual(await find("' OR 1=1 --"), []);
for (const q of ["status=weg", `q=${"x".repeat(101)}`, "after=x|y"]) assert.equal((await call("GET", `leads?${q}`, { cookie })).status, 422, q);

// Opvolging: zonder migratie 0003 onbekend, daarna per lead de stand en het tijdstip.
assert.equal(first.leads[0].followups, null);
for (const f of ["0003_email", "0006_agenda"]) sql.exec(readFileSync(`leads/migrations/${f}.sql`, "utf8"));
const mail = sql.prepare("INSERT INTO email_queue (key, lead_id, kind, status, created_at, due_at, next_at, sent_at, last_error) VALUES (?, ?, ?, ?, 1, 100, 200, ?, ?)");
const states = [[60, "opvolg7", "wacht"], [60, "opvolg3", "verzonden", 300], [59, "opvolg3", "vervallen", null, "afgemeld"], [59, "opvolg7", "mislukt", null, "422_validation_error"], [58, "opvolg3", "bezig"], [57, "bevestiging", "verzonden", 300], [57, "melding", "wacht"]];
for (const [n, kind, status, sentAt = null, error = null] of states) mail.run(`${kind}/${lead(n)}`, lead(n), kind, status, sentAt, error);
const followed = (await call("GET", "leads", { cookie })).leads;
assert.deepEqual(followed.slice(0, 4).map((l) => l.followups), [
  [{ day: 3, status: "verzonden", at: 300 }, { day: 7, status: "wacht", at: 200 }],
  [{ day: 3, status: "vervallen", at: 100 }, { day: 7, status: "mislukt", at: 100 }],
  [{ day: 3, status: "wacht", at: 100 }],
  [],
]);
assert.deepEqual(nl.followup.statuses.map((s) => s.id), ["wacht", "gepauzeerd", "verzonden", "vervallen", "mislukt"]);

// Status.
for (const { id: status } of nl.statuses) {
  assert.equal((await call("PATCH", `leads/${lead(3)}`, { cookie, body: { status } })).status, 200);
  assert.equal(sql.prepare("SELECT status FROM leads WHERE id = ?").get(lead(3)).status, status);
}
assert.deepEqual(await find("", "klant"), [lead(3)]);
for (const status of ["weg", "", null, 1]) assert.equal((await call("PATCH", `leads/${lead(3)}`, { cookie, body: { status } })).status, 422);
assert.equal((await call("PATCH", `leads/${lead(999)}`, { cookie, body: { status: "klant" } })).status, 404);
assert.equal((await call("PATCH", `leads/${lead(3)}`, { cookie, body: { status: "nieuw" }, headers: { Origin: "https://kwaad.test" } })).status, 403);

// Notities: opslaan, dubbel versturen, weigeren, tonen en meewissen met de lead.
const note = { id: crypto.randomUUID(), body: "  <b>Gebeld</b>\nBelt terug '); DROP TABLE leads;--  " };
for (let i = 0; i < 2; i++) assert.equal((await call("POST", `leads/${lead(3)}/notes`, { cookie, body: note })).note.body, note.body.trim());
assert.equal((await call("GET", `leads/${lead(3)}/notes`, { cookie })).notes.length, 1);
assert.equal((await call("GET", "leads?status=klant", { cookie })).leads[0].notes, 1);
for (const bad of [{ body: "x" }, { id: crypto.randomUUID(), body: " " }, { id: crypto.randomUUID(), body: "x".repeat(2001) }, null]) assert.equal((await call("POST", `leads/${lead(3)}/notes`, { cookie, body: bad })).status, 422);
assert.equal((await call("POST", `leads/${lead(999)}/notes`, { cookie, body: { id: crypto.randomUUID(), body: "x" } })).status, 404);
assert.equal((await call("POST", `leads/${lead(4)}/notes`, { cookie, body: note })).status, 404);
sql.prepare("DELETE FROM leads WHERE id = ?").run(lead(3));
assert.equal(sql.prepare("SELECT count(*) AS n FROM lead_notes").get().n, 0);

// Sessie eindigt bij uitloggen, na acht uur en bij een nieuw wachtwoord.
assert.equal((await call("GET", "leads", { cookie, e: { ...env, CRM_PASSWORD_HASH: hash("nieuw") } })).status, 401);
assert.equal((await call("DELETE", "session", { cookie })).status, 200);
assert.equal((await call("GET", "leads", { cookie })).status, 401);
const old = await signIn();
sql.exec("UPDATE crm_sessions SET expires_at = 1");
assert.equal((await call("GET", "leads", { cookie: old })).status, 401);

// Databasefout: dicht, zonder persoonsgegevens in antwoord of log.
const log = [];
const original = console.error;
console.error = (...a) => log.push(a.join(" "));
const broken = await call("GET", "leads", { cookie: old, e: { ...env, LEADS_DB: { prepare() { throw new Error("test@example.com"); } } } });
console.error = original;
assert.deepEqual([broken.status, broken.code], [500, "server"]);
assert.ok(log.length && !log.join().includes("@"));
console.log("crm ok: toegang, sessies, zoeken, opvolging, status en notities; vijf talen compleet");
