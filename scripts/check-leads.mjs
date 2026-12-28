// Controleert de leadopslag: teksten in vijf talen, validatie, spamafweer
// en de SQL-migratie, met een SQLite-database in het geheugen.
// Gebruik: node scripts/check-leads.mjs (Node 22.15 of nieuwer)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import vm from "node:vm";

// Wrangler leest JSON-imports zelf in; Node heeft daar deze omweg voor nodig.
registerHooks({
  load: (url, context, next) => url.endsWith(".json")
    ? { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true }
    : next(url, context),
});
const { advise, ipGroup, onRequest } = await import("../functions/api/leads.js");

const read = (f) => JSON.parse(readFileSync(f, "utf8"));
const nl = read("content.json");

// Teksten: zelfde sleutels, plaatshouders en privacyversie in elke taal.
const shape = (v) => Array.isArray(v) ? v.map(shape)
  : typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)]))
  : (assert.ok(v.trim(), "lege tekst"), (v.match(/\{\w+\}/g) || []).join());
for (const l of ["en", "de", "fr", "es"]) {
  const c = read(`content.${l}.json`);
  assert.deepEqual(shape(c.leadForm), shape(nl.leadForm), l);
  assert.deepEqual(shape(c.privacy), shape(nl.privacy), l);
  assert.equal(c.privacy.version, nl.privacy.version);
  assert.notEqual(c.leadForm.consent, nl.leadForm.consent);
}

// Server en browser geven voor alle combinaties hetzelfde advies.
const window = {};
vm.runInNewContext(readFileSync("assets/funnel.js", "utf8"), {
  window, document: { addEventListener() {} }, localStorage: { getItem: () => null },
});
let combos = [{}];
for (const q of nl.funnel.quiz.questions) combos = combos.flatMap((a) => q.options.map((o) => ({ ...a, [q.id]: o.id })));
assert.equal(combos.length, 1024);
for (const a of combos) assert.equal(advise(a), window.dlcFunnel.advise(nl, a));

assert.equal(ipGroup("203.0.113.9"), "203.0.113.9");
assert.equal(ipGroup("2001:db8:1:2:3:4:5:6"), ipGroup("2001:0db8:1:2::9"));
assert.notEqual(ipGroup("2001:db8:1:2::1"), ipGroup("2001:db8:1:3::1"));

// D1 nagebootst op node:sqlite, met de echte migraties.
const sql = new DatabaseSync(":memory:");
for (const f of ["0001_leads", "0002_crm", "0003_email", "0004_intake"]) sql.exec(readFileSync(`leads/migrations/${f}.sql`, "utf8"));
const LEADS_DB = {
  prepare(q) {
    const make = (args) => ({
      bind: (...a) => make(a),
      run: async () => ({ results: sql.prepare(q).all(...args) }),
    });
    return make([]);
  },
  batch: (list) => Promise.all(list.map((s) => s.run())),
};
const env = { LEADS_DB, LEAD_HASH_SALT: "test" };
const site = "https://site.test";
let ip = 0;
const good = (over = {}) => ({
  id: crypto.randomUUID(), lang: "nl", name: "Test Persoon", email: "test@example.com", tier: "kickstart",
  build: "Een site", stuck: "", quiz: null, stack: null, consent: true, trap: "", elapsed: 9000, ...over,
});
async function send(body, { headers = {}, method = "POST", e = env, from = `198.51.100.${++ip}` } = {}) {
  const res = await onRequest({
    env: e,
    request: new Request(`${site}/api/leads`, {
      method,
      headers: { Origin: site, "Content-Type": "application/json", "CF-Connecting-IP": from, ...headers },
      body: ["GET", "OPTIONS"].includes(method) ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    }),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, ...(text ? JSON.parse(text) : {}) };
}
const count = () => sql.prepare("SELECT count(*) AS n FROM leads").get().n;

// Intake met gewenst moment (/intake/): slot wordt opgeslagen; fout of verleden slot geweigerd.
{
  const d = new Date(Date.now() + 3 * 24 * 3_600_000).toISOString().slice(0, 10);
  const ok = good({ tier: "intake", slot: `${d}T10:30` });
  assert.equal((await send(ok)).status, 201);
  assert.equal(sql.prepare("SELECT intake_slot FROM leads WHERE id = ?").get(ok.id).intake_slot, `${d}T10:30`);
  for (const slot of ["2020-01-01T10:30", `${d}T25:00`, `${d} 10:30`, "2027-02-30T10:00", 5]) {
    assert.equal((await send(good({ tier: "intake", slot }))).status, 422, String(slot));
  }
  assert.equal((await send(good({ tier: "kickstart", slot: `${d}T10:30` }))).status, 422);
  sql.exec("DELETE FROM leads WHERE id = '" + ok.id + "'");
}
// Goede aanvraag, met keuzehulp en stackkeuze; dubbel versturen geeft één lead.
const full = good({ quiz: combos[0], stack: { cost: "free", goal: "website" }, name: "  Zoë O'Neil '); DROP TABLE leads;-- " });
assert.equal((await send(full)).status, 201);
assert.equal((await send(full)).status, 201);
const row = sql.prepare("SELECT * FROM leads").all();
assert.equal(row.length, 1);
assert.equal(row[0].status, "nieuw");
assert.equal(row[0].name, "Zoë O'Neil '); DROP TABLE leads;--");
assert.equal(row[0].advised_tier, advise(combos[0]));
assert.deepEqual(JSON.parse(row[0].quiz_answers), combos[0]);
assert.equal(row[0].privacy_version, nl.privacy.version);
for (const tier of ["intake", "onbekend", ...nl.pricingTiers.map((t) => t.slug)]) assert.equal((await send(good({ tier }))).status, 201, tier);

// Ongeldige invoer wordt geweigerd en niet opgeslagen.
let before = count();
const bad = {
  name: ["", "x".repeat(101), "a\nb", "http://spam.test", 5], email: ["", "a", "a@b", "a@b.c", "a b@c.nl", "a@b.nl\nBcc: x@y.nl", null],
  build: ["", " ", "x".repeat(2001), "a\u0000b", "http://a ".repeat(6)], stuck: [null, "x".repeat(2001)],
  consent: [false, "true", 1, undefined], lang: ["it", undefined], tier: ["gratis", "__proto__", null], id: ["1", undefined],
  quiz: [{}, { ...combos[0], extra: "x" }, { ...combos[0], doel: "x" }, [], undefined], stack: [{ cost: "free" }, { cost: "x", goal: "all" }, "x"],
  elapsed: [-1, "9000", null], followup: ["true", 1, null],
};
for (const [key, values] of Object.entries(bad)) for (const value of values) {
  const r = await send(good({ [key]: value }));
  assert.equal(r.status, 422, `${key}=${value}`);
  assert.ok(key in r.fields, key);
}
assert.equal((await send(good({ extra: 1 }))).status, 422);
assert.equal((await send("geen json")).status, 400);
assert.equal((await send("[]")).status, 422);
assert.equal((await send("null")).status, 422);
assert.equal((await send(good({ build: "é".repeat(20_000) }))).status, 413);
assert.equal((await send(good({ elapsed: 100 }))).code, "too_fast");
assert.deepEqual(await send(good({ trap: "bot" })).then((r) => [r.status, r.ok]), [201, true]);

// Herkomst, methode, type en ontbrekende instellingen.
assert.equal((await send(good(), { headers: { Origin: "https://kwaad.test" } })).status, 403);
assert.equal((await send(good(), { headers: { Origin: "null" } })).status, 403);
assert.equal((await send(good(), { headers: { "Content-Type": "text/plain" } })).status, 415);
assert.equal((await send(null, { method: "GET" })).status, 405);
assert.equal((await send(good(), { e: {} })).code, "unavailable");
assert.equal((await send(good(), { e: { LEADS_DB } })).code, "unavailable");
const partner = { headers: { Origin: "https://partner.test" }, e: { ...env, ALLOWED_ORIGINS: "https://partner.test" } };
const preflight = await send(null, { ...partner, method: "OPTIONS" });
assert.equal(preflight.status, 204);
assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "https://partner.test");
assert.equal(count(), before);
assert.equal((await send(good(), partner)).status, 201);

// Databasefout: algemene melding, geen persoonsgegevens in antwoord of log.
const log = [];
const original = console.error;
console.error = (...a) => log.push(a.join(" "));
const broken = await send(good(), { e: { ...env, LEADS_DB: { prepare() { throw new Error("geheim test@example.com"); } } } });
console.error = original;
assert.equal(broken.status, 500);
assert.deepEqual([broken.ok, broken.code], [false, "server"]);
assert.ok(!log.join().includes("@"));

// Maximaal vijf per uur per afzender; oude leads verdwijnen, klanten blijven.
for (let i = 1; i <= 6; i++) assert.equal((await send(good(), { from: "203.0.113.1" })).status, i <= 5 ? 201 : 429);
assert.ok(!JSON.stringify(sql.prepare("SELECT * FROM lead_rate").all()).includes("203.0.113"));
const ids = sql.prepare("SELECT id FROM leads LIMIT 2").all().map((r) => r.id);
sql.prepare("UPDATE leads SET created_at = '2020-01-01T00:00:00.000Z' WHERE id IN (?, ?)").run(...ids);
sql.prepare("UPDATE leads SET status = 'klant' WHERE id = ?").run(ids[0]);
await send(good());
assert.deepEqual(ids.map((id) => sql.prepare("SELECT count(*) AS n FROM leads WHERE id = ?").get(id).n), [1, 0]);
console.log("leads ok:", count(), "testleads, 1024 adviezen gelijk, vijf talen compleet");
