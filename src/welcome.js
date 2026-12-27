import { t, esc } from "./ui";
import { still } from "./motion";

export function welcome() {
  if (still() || (location.hash && location.hash !== "#/home")) return;
  const veil = document.createElement("div");
  veil.className = "incision";
  veil.dir = "ltr";
  veil.innerHTML = `<div class="cut-top"><div>Surgical Education <em>Hub</em></div></div><div class="cut-bottom"></div>
  <div class="suture" aria-hidden="true"><i></i><b></b>
  <svg viewBox="0 0 240 54" fill="none">
    <defs>
     <linearGradient id="steel" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".25" stop-color="#869996"/><stop offset=".6" stop-color="#e8f1eb"/><stop offset=".92" stop-color="#687875"/><stop offset="1" stop-color="#fafaf2"/></linearGradient>
     <pattern id="knurl" width="4" height="19" patternUnits="userSpaceOnUse"><path d="M1 0V19" stroke="#364746" stroke-width="1.4"/></pattern>
    </defs>
    <g transform="translate(239 48) rotate(9)">
     <path d="M0 0Q-12 9-36 7L-73 6V-7L-27-9Z" fill="url(#steel)" stroke="#fff"/>
     <path d="M0 0Q-15 9-56 6" stroke="white" stroke-width="2"/>
     <path d="M-24-2H-83" stroke="#374846" stroke-width="4" stroke-linecap="round"/>
     <path d="M-227-14Q-237-14-237-3Q-237 8-227 8H-105L-75 2H-46L-42-6H-75L-106-14Z" fill="url(#steel)" stroke="#f2e7c9"/>
     <path d="M-156-12H-108V6H-156Z" fill="url(#knurl)"/>
     <path d="M-225-3H-167" stroke="#647676" stroke-width="5" stroke-linecap="round"/>
    </g>
  </svg></div>
  <button type="button">${t("تخطّي", "Skip")}</button>`;
  document.body.append(veil);
  const finish = () => {
    veil.remove();
    clearTimeout(timer);
    removeEventListener("hashchange", finish);
    removeEventListener("keydown", key);
  };
  const key = (e) => {
    if (e.key === "Escape" || e.key === "Tab") finish();
  };
  const timer = setTimeout(finish, 2170);
  addEventListener("hashchange", finish);
  addEventListener("keydown", key);
  veil.onclick = finish;
}
export function contactCard(contact) {
  const wa = /^\+[1-9]\d{6,14}$/.test(contact);
  const row = (href, name, shape) =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">${shape}</svg><span>${name}</span></a>`;
  return `<section class="journal channels"><h1>${t("التواصل معنا", "Contact us")}</h1>
  ${wa ? row("https://wa.me/" + contact.slice(1), t("واتساب", "WhatsApp"), '<path d="M4 17a9.5 9.5 0 1 1 3 3l-5 1.5z"/><path d="M8 7c-3 3 4 11 8 10l1-2-3-1.6-1 1c-1-.5-3-2.4-3.4-3.7l1-1L9 7Z"/>') : /^[^\s@?]+@[^\s@?]+$/.test(contact) ? row("mailto:" + esc(contact), t("البريد", "Email"), '<path d="M2 4H22V20H2ZM2 5L12 13 22 5"/>') : ""}
  ${row("https://t.me/ghyath_1st", t("تلغرام", "Telegram"), '<path d="M2 11 22 3 18 21 10 15 17 8 7 13Z"/>')}
  ${row("https://www.instagram.com/ghyath_dahdouh/", t("إنستغرام", "Instagram"), '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".55"/>')}
  </section>`;
}
