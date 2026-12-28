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
const { advise, ipGroup, onRequest, overlaps, BLOCK } = await import("../functions/api/leads.js");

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
for (const f of ["0001_leads", "0002_crm", "0003_email", "0004_intake", "0005_intake_uniek", "0006_agenda"]) sql.exec(readFileSync(`leads/migrations/${f}.sql`, "utf8"));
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

// Intake (/intake/): alleen 17:30-19:30 op werkdagen (20 min + 10 min buffer), één lead per moment, beschikbaarheid zonder PII.
{
  const { onRequest: availability } = await import("../functions/api/intake/availability.js");
  const day = (n) => { const x = new Date(Date.now() + n * 24 * 3_600_000); while ([0, 6].includes(x.getUTCDay())) x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
  const d = day(3), sat = (() => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + ((6 - x.getUTCDay() + 7) % 7 || 7)); return x.toISOString().slice(0, 10); })();
  const ok = good({ tier: "intake", slot: `${d}T17:30` });
  assert.equal((await send(ok)).status, 201);
  assert.equal((await send(ok)).status, 201, "zelfde id opnieuw is geen dubbele boeking");
  assert.equal(sql.prepare("SELECT intake_slot FROM leads WHERE id = ?").get(ok.id).intake_slot, `${d}T17:30`);
  // Dubbele boeking: ander id, zelfde moment.
  const dup = await send(good({ tier: "intake", slot: `${d}T17:30` }));
  assert.deepEqual([dup.status, dup.code, dup.fields], [409, "slot_taken", { slot: "taken" }]);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM leads WHERE intake_slot = ?").get(`${d}T17:30`).n, 1);
  // Index vangt ook een gelijktijdige tweede insert.
  assert.throws(() => sql.prepare("INSERT INTO leads (id, created_at, lang, name, email, chosen_tier, build, consent_at, privacy_version, intake_slot) VALUES ('x', '', 'nl', 'a', 'a@b.nl', 'intake', 'b', '', '1', ?)").run(`${d}T17:30`), /UNIQUE/);
  // Alle vier de starttijden in het venster zijn geldig.
  for (const t of ["18:00", "18:30", "19:00"]) assert.equal((await send(good({ tier: "intake", slot: `${d}T${t}` }))).status, 201, t);
  // Buiten 17:30-19:30, niet op het raster, weekend, verleden of fout formaat: 422.
  for (const slot of [`${d}T17:00`, `${d}T17:29`, `${d}T17:40`, `${d}T17:50`, `${d}T19:10`, `${d}T19:30`, `${d}T10:30`, `${sat}T17:30`,
    "2020-01-06T17:30", `${d}T25:00`, `${d} 17:30`, "2027-02-30T17:30", 5]) {
    assert.equal((await send(good({ tier: "intake", slot }))).status, 422, String(slot));
  }
  assert.equal((await send(good({ tier: "kickstart", slot: `${d}T18:30` }))).status, 422);
  // Bufferoverlap: een (oud) blok om 17:50 maakt 18:00 bezet (10 < 30 min), 18:30 blijft vrij.
  const d2 = day(5);
  sql.prepare("INSERT INTO leads (id, created_at, lang, name, email, chosen_tier, build, consent_at, privacy_version, intake_slot) VALUES ('oud', ?, 'nl', 'a', 'a@b.nl', 'intake', 'b', '', '1', ?)").run(new Date().toISOString(), `${d2}T17:50`);
  const lap = await send(good({ tier: "intake", slot: `${d2}T18:00` }));
  assert.deepEqual([lap.status, lap.code], [409, "slot_taken"], "bufferoverlap");
  assert.equal((await send(good({ tier: "intake", slot: `${d2}T18:30` }))).status, 201);
  assert.ok(overlaps(`${d2}T17:30`, `${d2}T17:59`) && !overlaps(`${d2}T17:30`, `${d2}T18:00`) && !overlaps(`${d2}T17:30`, `${d}T17:30`));
  assert.equal(BLOCK, 30);
  sql.exec(`DELETE FROM leads WHERE intake_slot LIKE '${d2}%'`);
  // Gewone contactleads (NULL) botsen niet met elkaar.
  assert.equal((await send(good())).status, 201);
  assert.equal((await send(good())).status, 201);
  // Beschikbaarheid: alleen momenten, geen namen of e-mail.
  const res = await availability({ env, request: new Request(`${site}/api/intake/availability`) });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.deepEqual(body.taken, ["17:30", "18:00", "18:30", "19:00"].map((t) => `${d}T${t}`));
  assert.ok(!/@|Test Persoon/.test(JSON.stringify(body)) && res.headers.get("Cache-Control") === "no-store");
  assert.equal((await availability({ env, request: new Request(`${site}/api/intake/availability`, { method: "POST" }) })).status, 405);
  sql.exec("DELETE FROM leads");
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
