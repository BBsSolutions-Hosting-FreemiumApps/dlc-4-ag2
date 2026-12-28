// E-mail via Resend: wachtrij vullen, versturen en afmelden.
// Gebruikt door functions/api/leads.js, unsubscribe.js en cron/emails.js.
// Alle teksten staan in content.json, sleutel `emails`. Instellingen: leads/README.md.
import content from "../content.json";
import { buildIcs, toBase64, ICS_FILENAME } from "./ics.js";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const LEASE = 15 * MINUTE; // zo lang is een e-mail gereserveerd voor één verwerking
const RETRY = [10 * MINUTE, HOUR, 3 * HOUR, 6 * HOUR, 9 * HOUR];
const RETRY_WINDOW = 23 * HOUR; // Resend onthoudt een Idempotency-Key 24 uur
const EXPIRES = 2 * DAY; // te laat is niet meer versturen
const MAX_CONFIRMATIONS = 3; // per adres per dag, tegen misbruik van het formulier
const BATCH = 20;
const FOLLOWUPS = { opvolg3: 3 * DAY, opvolg7: 7 * DAY };

const texts = content.emails;
const site = content.siteSettings;
// Vast adres: de melding wijst nooit naar een preview- of pages.dev-adres.
const CRM_URL = `https://${site.domain}/crm/`;
const rows = async (statement) => (await statement.run()).results;
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
export const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function sign(env, text) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.LEAD_HASH_SALT),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Vergelijkt handtekeningen, zodat de duur niets over het geheim verraadt.
export const sameSecret = async (env, a, b) => (await sign(env, `gelijk|${a}`)) === (await sign(env, `gelijk|${b}`));
export const unsubscribeCode = (env, leadId) => sign(env, `afmelden|${leadId}`);

/** Zet de e-mails voor een opgeslagen lead klaar. Dezelfde lead nogmaals geeft geen dubbele e-mails. */
export async function enqueue(db, lead, followup, now = Date.now()) {
  const insert = "INSERT INTO email_queue (key, lead_id, kind, created_at, due_at, next_at) ";
  const add = (kind, delay) => db.prepare(`${insert} VALUES (?1, ?2, ?3, ?4, ?5, ?5) ON CONFLICT (key) DO NOTHING`)
    .bind(`${kind}/${lead.id}`, lead.id, kind, now, now + delay);
  const work = [
    db.prepare(`${insert} SELECT ?1, ?2, 'bevestiging', ?3, ?3, ?3 WHERE (SELECT count(*) FROM email_queue q JOIN leads l ON l.id = q.lead_id `
      + "WHERE q.kind = 'bevestiging' AND q.created_at > ?4 AND lower(l.email) = lower(?5)) < ?6 ON CONFLICT (key) DO NOTHING")
      .bind(`bevestiging/${lead.id}`, lead.id, now, now - DAY, lead.email, MAX_CONFIRMATIONS),
    add("melding", 0),
  ];
  if (followup) {
    work.push(
      db.prepare("UPDATE leads SET followup_consent_at = ? WHERE id = ? AND followup_consent_at IS NULL").bind(new Date(now).toISOString(), lead.id),
      // Een nieuwe aanvraag van hetzelfde adres vervangt de oude reeks.
      db.prepare("UPDATE email_queue SET status = 'vervallen', last_error = 'nieuwe_aanvraag' WHERE status = 'wacht' "
        + "AND kind IN ('opvolg3', 'opvolg7') AND lead_id IN (SELECT id FROM leads WHERE lower(email) = lower(?) AND id <> ?)").bind(lead.email, lead.id),
      ...Object.entries(FOLLOWUPS).map(([kind, delay]) => add(kind, delay)),
    );
  }
  await db.batch(work);
}

/** Meldt het adres van deze lead af en laat wachtende e-mails vervallen. */
export async function unsubscribe(db, leadId, now = Date.now()) {
  const same = "(SELECT id FROM leads WHERE lower(email) = (SELECT lower(email) FROM leads WHERE id = ?))";
  await db.batch([
    db.prepare(`UPDATE leads SET unsubscribed_at = ? WHERE unsubscribed_at IS NULL AND id IN ${same}`).bind(new Date(now).toISOString(), leadId),
    db.prepare(`UPDATE email_queue SET status = 'vervallen', last_error = 'afgemeld' WHERE status = 'wacht' AND kind <> 'melding' AND lead_id IN ${same}`).bind(leadId),
  ]);
}

// intake_slot is lokale tijd Europe/Amsterdam ("YYYY-MM-DDTHH:MM"); geen slot geeft "".
const SLOT_FMT = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export function slotLabel(lead) {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(lead.intake_slot || "");
  return m ? `${SLOT_FMT.format(new Date(`${m[1]}T12:00:00Z`))} om ${m[2]}` : "";
}

const tierName = (slug) => content.pricingTiers.find((t) => t.slug === slug)?.name
  || { intake: content.leadForm.tierIntake, onbekend: content.leadForm.tierUnknown }[slug] || slug;

function notificationLines(lead) {
  const t = texts.melding;
  const lines = [`${t.name}: ${lead.name}`, `${t.email}: ${lead.email}`, `${t.choice}: ${tierName(lead.chosen_tier)}`];
  if (slotLabel(lead)) lines.push(fill(texts.intakeSlot, { slot: slotLabel(lead) }));
  if (lead.advised_tier) lines.push(`${t.advice}: ${tierName(lead.advised_tier)}`);
  const answers = JSON.parse(lead.quiz_answers) || {};
  for (const q of content.funnel.quiz.questions) {
    const option = q.options.find((o) => o.id === answers[q.id]);
    if (option) lines.push(`${q.question} ${option.label}`);
  }
  return { lines, link: { label: t.link, url: CRM_URL } };
}

export async function buildMessage(env, kind, lead, origin) {
  const t = texts[kind];
  const from = env.RESEND_FROM_EMAIL || `${texts.fromName} <${site.email}>`;
  // Een naam met leestekens kan een webadres zijn; die komt niet in een mail naar buiten.
  const name = /^[\p{L}\p{M}' -]{1,40}$/u.test(lead.name) ? ` ${lead.name}` : "";
  const values = { name: kind === "melding" ? lead.name : name, choice: tierName(lead.chosen_tier), slot: slotLabel(lead) };
  const subject = fill(t.subject, values);
  const toLead = kind !== "melding";
  const { lines, link } = toLead
    ? { lines: [texts.greeting, ...t.lines, ...(kind === "bevestiging" && slotLabel(lead) ? [texts.intakeSlot] : []), texts.signature].map((line) => fill(line, values)), link: null }
    : notificationLines(lead);
  const stop = toLead ? `${origin}/api/unsubscribe?lead=${lead.id}&code=${await unsubscribeCode(env, lead.id)}` : "";
  const anchor = (url, label) => `<a href="${escapeHtml(url)}" style="color:#9a3412">${escapeHtml(label)}</a>`;
  const text = [...lines, ...(link ? [`${link.label}: ${link.url}`] : []), ...(stop ? [`${texts.unsubscribe.link}: ${stop}`] : [])].join("\n\n");
  const html = `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><title>${escapeHtml(subject)}</title></head>`
    + `<body style="margin:0;padding:24px;background:#ffffff;color:#1f1f1f;font:16px/1.5 Arial,sans-serif"><div style="max-width:560px">`
    + lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("")
    + (link ? `<p>${anchor(link.url, link.label)}</p>` : "")
    + (stop ? `<p style="font-size:14px">${anchor(stop, texts.unsubscribe.link)}</p>` : "")
    + "</div></body></html>";
  // Agenda-uitnodiging alleen bij een bevestiging met intakemoment. Lukt het
  // opbouwen niet, dan gaat de mail gewoon zonder bijlage.
  let attachments;
  if (kind === "bevestiging" && slotLabel(lead)) {
    try {
      const ics = buildIcs({
        uid: lead.id, slot: lead.intake_slot, name: name.trim(), email: lead.email,
        organizerName: texts.fromName, organizerEmail: site.email,
        summary: "Intake Datalab Coach met Benjamin Smit",
        description: `${fill(texts.intakeSlot, values)}\n${fill(texts.signature, values)}`,
      });
      attachments = [{ filename: ICS_FILENAME, content: toBase64(ics), content_type: "text/calendar" }];
    } catch {
      console.error("ics niet gemaakt:", lead.id);
    }
  }
  return {
    ...(attachments ? { attachments } : {}),
    from,
    to: [toLead ? lead.email : env.ADMIN_NOTIFY_EMAIL || site.email],
    reply_to: toLead ? site.email : lead.email,
    subject, html, text,
    ...(stop ? { headers: { "List-Unsubscribe": `<${stop}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
  };
}

// Geeft { id } of { error, permanent, stop }. De foutmelding zelf kan een
// e-mailadres bevatten; bewaar daarom alleen de status en de foutsoort.
async function post(env, key, message) {
  let response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8_000),
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json",
        "Idempotency-Key": key, "User-Agent": "datalabcoach-leads",
      },
      body: JSON.stringify(message),
    });
  } catch {
    return { error: "netwerk", permanent: false, stop: true };
  }
  const data = await response.json().catch(() => null);
  if (response.ok) return { id: typeof data?.id === "string" ? data.id : null };
  const type = /^[a-z_]{1,40}$/.test(data?.name) ? data.name : "onbekend";
  const { status } = response;
  // Sleutel (401) en domein (403) zijn te herstellen, dus later opnieuw proberen.
  const permanent = type === "invalid_idempotent_request" || [400, 404, 405, 422].includes(status);
  return { error: `${status}_${type}`, permanent, stop: status === 429 || status >= 500 };
}

function refusal(mail, lead, now) {
  if (mail.kind !== "melding" && lead.unsubscribed_at) return ["vervallen", "afgemeld"];
  if (mail.kind in FOLLOWUPS && !lead.followup_consent_at) return ["vervallen", "geen_toestemming"];
  if (mail.kind in FOLLOWUPS && lead.status !== "nieuw") return ["vervallen", "al_opgevolgd"];
  if (now > mail.due_at + EXPIRES) return ["mislukt", "verlopen"];
  if (now > mail.first_attempt_at + RETRY_WINDOW) return ["mislukt", "te_lang_geprobeerd"];
  return null;
}

/**
 * Verstuurt wat aan de beurt is en geeft aantallen terug.
 * Alleen de geplande verwerking (final) geeft een e-mail definitief op, zodat
 * elke definitieve fout zichtbaar wordt in de uurlijkse controle.
 */
export async function sendDue(env, origin, { leadId = "", final = false } = {}) {
  const db = env.LEADS_DB;
  const total = { verzonden: 0, opnieuw: 0, vervallen: 0, mislukt: 0, instelling: 0 };
  const ready = "status IN ('wacht', 'bezig') AND next_at <= ?";
  const due = await rows(db.prepare(`SELECT key FROM email_queue WHERE ${ready} AND (? = '' OR lead_id = ?) ORDER BY next_at, key LIMIT ?`)
    .bind(Date.now(), leadId, leadId, BATCH));
  if (!env.RESEND_API_KEY) return due.length ? { ...total, instelling: due.length } : total;

  for (const { key } of due) {
    const now = Date.now();
    // Reserveren in één stap: twee verwerkingen tegelijk pakken nooit dezelfde e-mail.
    const [mail] = await rows(db.prepare("UPDATE email_queue SET status = 'bezig', attempts = attempts + 1, "
      + `first_attempt_at = coalesce(first_attempt_at, ?), next_at = ? WHERE key = ? AND ${ready} RETURNING *`).bind(now, now + LEASE, key, now));
    if (!mail) continue;
    const [lead] = await rows(db.prepare("SELECT * FROM leads WHERE id = ?").bind(mail.lead_id));
    if (!lead) continue;
    const save = (status, error, next = mail.next_at) => db.prepare("UPDATE email_queue SET status = ?, last_error = ?, next_at = ? WHERE key = ?")
      .bind(status, error, next, key).run();

    const refused = refusal(mail, lead, now);
    if (refused) {
      await save(...refused);
      total[refused[0]]++;
      continue;
    }
    const result = await post(env, key, await buildMessage(env, mail.kind, lead, origin));
    if (!result.error) {
      await db.prepare("UPDATE email_queue SET status = 'verzonden', sent_at = ?, provider_id = ?, last_error = NULL WHERE key = ?")
        .bind(Date.now(), result.id, key).run();
      total.verzonden++;
      continue;
    }
    console.error("e-mail niet verstuurd:", mail.kind, result.error);
    if (final && (result.permanent || mail.attempts > RETRY.length)) {
      await save("mislukt", result.error);
      total.mislukt++;
    } else {
      await save("wacht", result.error, now + RETRY[Math.min(mail.attempts, RETRY.length) - 1]);
      total.opnieuw++;
      if (/^40[13]_/.test(result.error)) total.instelling++;
    }
    if (result.stop) break;
  }
  return total;
}
