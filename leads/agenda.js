// Google Agenda: maakt bij een intake een agenda-item met Google Meet-link en
// laat Google de uitnodiging (met Ja/Nee) naar de deelnemer sturen.
// Gebruikt door leads/email.js, stap 'agenda' in de wachtrij.
// Instellingen (secrets, zie leads/README.md):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
//   GOOGLE_CALENDAR_ID   optioneel, standaard 'primary'
import content from "../content.json";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/calendar/v3/calendars";
export const MEET = /^https:\/\/meet\.google\.com\/[a-z0-9-]{3,60}$/;
const SLOT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const pad = (n) => String(n).padStart(2, "0");
const code = (value, fallback = "onbekend") => (/^[A-Za-z_]{1,40}$/.test(value) ? value : fallback);

// Zo lang wachten we tussen twee keer teruglezen als de Meet-link nog niet klaar is.
export const poll = { waits: [1_000, 2_000] };

export const agendaConfigured = (env) => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN);

// Vast id per lead: dezelfde lead geeft nooit een tweede agenda-item (Google antwoordt dan 409).
// Google staat alleen a-v en 0-9 toe; een UUID zonder streepjes past daarin.
export const eventId = (leadId) => `dlc${leadId.replaceAll("-", "").toLowerCase()}`;

/** Het agenda-item zoals het naar Google gaat. Tijden zijn lokale tijd Europe/Amsterdam. */
export function eventBody(lead) {
  const m = SLOT.exec(lead.intake_slot || "");
  if (!m) throw new Error("ongeldig intake_slot");
  // Eindtijd uitrekenen zonder tijdzoneomrekening; Google rekent zelf met timeZone.
  const end = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) + content.intake.durationMinutes * 60_000);
  const local = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:00`;
  const timeZone = content.intake.timezone;
  const id = eventId(lead.id);
  const t = content.emails.agenda;
  // Een naam met leestekens kan een webadres zijn; die gaat niet mee in de uitnodiging.
  const name = /^[\p{L}\p{M}' -]{1,40}$/u.test(lead.name) ? lead.name : "";
  return {
    id,
    summary: t.summary,
    description: t.description,
    start: { dateTime: `${lead.intake_slot}:00`, timeZone },
    end: { dateTime: local(end), timeZone },
    attendees: [{ email: lead.email, ...(name ? { displayName: name } : {}) }],
    conferenceData: { createRequest: { requestId: id, conferenceSolutionKey: { type: "hangoutsMeet" } } },
    guestsCanInviteOthers: false,
    reminders: { useDefault: true },
  };
}

// Geeft altijd { status, data }; status 0 betekent: geen antwoord (netwerk of time-out).
async function call(url, options) {
  try {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(8_000) });
    return { status: response.status, data: await response.json().catch(() => null) };
  } catch {
    return { status: 0, data: null };
  }
}
const ok = (r) => r.status >= 200 && r.status < 300;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function accessToken(env) {
  const r = await call(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: env.GOOGLE_REFRESH_TOKEN, grant_type: "refresh_token",
    }).toString(),
  });
  if (ok(r) && typeof r.data?.access_token === "string") return { token: r.data.access_token };
  if (!r.status) return { error: "netwerk", permanent: false };
  // invalid_grant: het refresh token is verlopen of ingetrokken. Opnieuw proberen helpt dan niet.
  const name = code(r.data?.error);
  return { error: name === "invalid_grant" ? name : `token_${r.status}_${name}`, permanent: r.status >= 400 && r.status < 500 && r.status !== 429 };
}

function apiError(r) {
  if (!r.status) return { error: "netwerk", permanent: false };
  const reason = code(r.data?.error?.errors?.[0]?.reason);
  // Limieten komen ook als 403 binnen; die zijn tijdelijk.
  const temporary = r.status === 429 || r.status >= 500 || /rateLimit|quota/i.test(reason);
  return { error: `${r.status}_${reason}`, permanent: !temporary };
}

const meetOf = (event) => {
  const url = event?.hangoutLink || event?.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video")?.uri || "";
  return MEET.test(url) ? url : "";
};

/**
 * Maakt het agenda-item, of haalt het bestaande op als het er al is.
 * Geeft { eventId, meetUrl } en bij een probleem ook { error, permanent }.
 * Zonder eventId staat er niets in de agenda. De foutcode bevat nooit persoonsgegevens.
 */
export async function createEvent(env, lead) {
  const auth = await accessToken(env);
  if (auth.error) return auth;
  const headers = { Authorization: `Bearer ${auth.token}`, "Content-Type": "application/json" };
  const base = `${API}/${encodeURIComponent(env.GOOGLE_CALENDAR_ID || "primary")}/events`;
  const body = eventBody(lead);
  const read = () => call(`${base}/${body.id}`, { headers });

  let r = await call(`${base}?conferenceDataVersion=1&sendUpdates=all`, { method: "POST", headers, body: JSON.stringify(body) });
  // 409: dit id bestaat al, dus een eerdere poging is gelukt. Niet opnieuw maken, wel ophalen.
  if (r.status === 409) r = await read();
  if (!ok(r)) return apiError(r);
  let event = r.data;
  // Een verwijderd agenda-item houdt zijn id; het kan niet opnieuw worden gemaakt.
  if (event?.status === "cancelled") return { error: "geannuleerd", permanent: true };

  // De Meet-link wordt op de achtergrond gemaakt: zo nodig kort wachten en teruglezen.
  const state = () => event?.conferenceData?.createRequest?.status?.statusCode;
  for (const wait of poll.waits) {
    if (meetOf(event) || state() !== "pending") break;
    await sleep(wait);
    const again = await read();
    if (!ok(again)) break;
    event = again.data;
  }
  const meetUrl = meetOf(event);
  if (meetUrl) return { eventId: body.id, meetUrl };
  return state() === "pending"
    ? { eventId: body.id, meetUrl: "", error: "meet_wacht", permanent: false }
    : { eventId: body.id, meetUrl: "", error: "geen_meet", permanent: true };
}
