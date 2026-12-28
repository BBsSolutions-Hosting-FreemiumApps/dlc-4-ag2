// Maakt een agenda-uitnodiging (.ics, RFC 5545) voor een gekozen intakemoment.
// Tijden zijn lokale tijd Europe/Amsterdam; de VTIMEZONE hoort erbij zodat
// elke agenda (Outlook, Apple, Google, Proton) de juiste tijd toont.
export const ICS_FILENAME = "intake-datalabcoach.ics";
export const ICS_DURATION = 20; // minuten

const VTIMEZONE = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Amsterdam",
  "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST",
  "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT",
  "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET",
  "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD",
  "END:VTIMEZONE",
];

const pad = (n) => String(n).padStart(2, "0");
const text = (value) => String(value).replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
// Regels van hoogstens 75 bytes; vervolgregels beginnen met een spatie.
function fold(line) {
  const out = [];
  let part = "", size = 0;
  for (const ch of line) {
    const bytes = new TextEncoder().encode(ch).length;
    if (size + bytes > (out.length ? 74 : 75)) { out.push(part); part = ""; size = 0; }
    part += ch; size += bytes;
  }
  out.push(part);
  return out.join("\r\n ");
}

/**
 * slot: "YYYY-MM-DDTHH:MM" (lokale tijd Europe/Amsterdam).
 * Geeft de VCALENDAR-tekst, of gooit een fout bij een ongeldig slot.
 */
export function buildIcs({ uid, slot, name, email, organizerName, organizerEmail, summary, description = "", now = Date.now(), duration = ICS_DURATION }) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(slot || "");
  if (!m) throw new Error("ongeldig intake_slot");
  // Rekenen in "zwevende" tijd: start + duur, zonder tijdzoneomrekening.
  const start = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]));
  if (Number.isNaN(start.getTime()) || start.getUTCDate() !== +m[3]) throw new Error("ongeldig intake_slot");
  const end = new Date(start.getTime() + duration * 60_000);
  const local = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
  const stamp = new Date(now).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BenBuilds Solutions//Datalab Coach intake//NL",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...VTIMEZONE,
    "BEGIN:VEVENT",
    `UID:${text(uid)}@datalabcoach.nl`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Europe/Amsterdam:${local(start)}`,
    `DTEND;TZID=Europe/Amsterdam:${local(end)}`,
    `SUMMARY:${text(summary)}`,
    ...(description ? [`DESCRIPTION:${text(description)}`] : []),
    `ORGANIZER;CN=${text(organizerName)}:mailto:${organizerEmail}`,
    ...(email ? [`ATTENDEE;CN=${text(name || email)};ROLE=REQ-PARTICIPANT:mailto:${email}`] : []),
    "STATUS:CONFIRMED", "TRANSP:OPAQUE",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(summary)}`, "TRIGGER:-PT30M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Base64 van UTF-8-tekst, werkt in Workers en Node. */
export function toBase64(value) {
  let binary = "";
  for (const b of new TextEncoder().encode(value)) binary += String.fromCharCode(b);
  return btoa(binary);
}
