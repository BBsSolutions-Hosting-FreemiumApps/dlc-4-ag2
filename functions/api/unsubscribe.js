// /api/unsubscribe?lead=<id>&code=<handtekening> — afmelden voor automatische e-mails.
//   GET   toont een knop en wijzigt niets: mailscanners openen links vanzelf
//   POST  meldt af; ook gebruikt door de afmeldknop van mailprogramma's (RFC 8058)
import content from "../../content.json";
import { escapeHtml, sameSecret, unsubscribe, unsubscribeCode } from "../../leads/email.js";
import { UUID } from "./leads.js";

const t = content.emails.unsubscribe;

function page(status, title, text, form = "") {
  return new Response(`<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + `<meta name="robots" content="noindex"><title>${escapeHtml(title)}</title><style>body{margin:0;padding:24px;background:#fff;color:#1f1f1f;font:18px/1.5 Arial,sans-serif}`
    + `main{max-width:560px;margin:10vh auto 0}h1{font-size:1.6rem;line-height:1.2}button{min-height:48px;padding:0 20px;border:0;border-radius:8px;background:#9a3412;color:#fff;font:inherit;cursor:pointer}`
    + `button:focus-visible{outline:3px solid #1f1f1f;outline-offset:3px}</style></head><body><main><h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p>${form}</main></body></html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

export async function onRequest({ request, env }) {
  if (!["GET", "HEAD", "POST"].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD, POST" } });
  const failed = () => page(503, t.errorTitle, t.errorText);
  if (!env.LEADS_DB || !env.LEAD_HASH_SALT) return failed();
  try {
    const query = new URL(request.url).searchParams;
    const lead = query.get("lead") || "";
    if (!UUID.test(lead) || !(await sameSecret(env, query.get("code") || "", await unsubscribeCode(env, lead)))) {
      return page(400, t.invalidTitle, t.invalidText);
    }
    if (request.method !== "POST") return page(200, t.title, t.text, `<form method="post"><button type="submit">${escapeHtml(t.button)}</button></form>`);
    await unsubscribe(env.LEADS_DB, lead);
    return page(200, t.doneTitle, t.doneText);
  } catch (error) {
    console.error("afmelden mislukt:", error instanceof Error ? error.name : "onbekend");
    return failed();
  }
}
