// Controleert de inhoud van de interactieve voorkant in alle vijf talen.
// Gebruik: node scripts/check-funnel.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const langs = ["nl", "en", "de", "fr", "es"];
const content = Object.fromEntries(langs.map((l) => [
  l, JSON.parse(readFileSync(l === "nl" ? "content.json" : `content.${l}.json`, "utf8")),
]));

// Laad de echte module, zodat we dezelfde adviesregel testen als de site.
const window = {};
vm.runInNewContext(readFileSync("assets/funnel.js", "utf8"), {
  window, document: { addEventListener() {} }, localStorage: { getItem: () => null },
});
const { advise } = window.dlcFunnel;

// Zelfde structuur en ids; alleen teksten mogen per taal verschillen.
const logicKeys = new Set(["id", "slug", "tier", "tiebreakQuestion"]);
function shape(value, key) {
  if (Array.isArray(value)) return value.map((v) => shape(v));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((k) => [k, shape(value[k], k)]));
  }
  if (typeof value !== "string" || logicKeys.has(key)) return value;
  assert.ok(value.trim(), "lege tekst");
  return (value.match(/\{\w+\}/g) || []).sort().join() || "tekst";
}
const logic = (c) => ({
  funnel: shape(c.funnel),
  tools: c.stackTools.map((t) => [t.slug, t.costType, t.goals]),
  tiers: c.pricingTiers.map((t) => [t.slug, t.order]),
});

const prices = { kickstart: "27.50", "boost-traject": "135–265", "op-afstand": "19.50", "cms-crm": "250–400" };
for (const lang of langs) {
  const c = content[lang];
  assert.deepEqual(logic(c), logic(content.nl), `${lang}: structuur wijkt af van nl`);
  assert.equal(c.stackTools.length, 42);
  for (const t of c.stackTools) {
    assert.ok(c.funnel.stack.costs.some((x) => x.id === t.costType), `${lang}: ${t.slug} kosten`);
    assert.ok(t.goals.length && t.goals.every((g) => c.funnel.stack.goals.some((x) => x.id === g)), `${lang}: ${t.slug} doel`);
  }
  for (const t of c.pricingTiers) {
    assert.ok(t.priceLabel.replace(",", ".").includes(prices[t.slug]), `${lang}: prijs ${t.slug}`);
  }
  assert.deepEqual(c.funnel.demo.scenarios.map((s) => s.slug).sort(), c.assistantExamples.map((e) => e.slug).sort());
  for (const item of [...c.processSteps, ...c.assistantExamples, ...c.pricingTiers]) assert.equal(item.detailBlocks.length, 3);
  assert.ok(!JSON.stringify(c.funnel).includes("€"), `${lang}: prijzen horen alleen in pricingTiers`);

  // Alle antwoordcombinaties: steeds één bestaand tarief met de hoogste score.
  const { questions } = c.funnel.quiz;
  const count = {};
  const walk = (i, answers, score) => {
    if (i === questions.length) {
      const slug = advise(c, answers);
      assert.equal(score[slug], Math.max(...Object.values(score)));
      count[slug] = (count[slug] || 0) + 1;
      return;
    }
    for (const o of questions[i].options) {
      walk(i + 1, { ...answers, [questions[i].id]: o.id }, { ...score, [o.tier]: (score[o.tier] || 0) + o.points });
    }
  };
  walk(0, {}, {});
  assert.equal(Object.keys(count).length, 4, `${lang}: niet elk tarief is bereikbaar`);
  console.log(lang, "ok", JSON.stringify(count));
}
