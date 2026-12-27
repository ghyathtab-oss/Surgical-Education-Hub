import plates from "./surgical-plates.webp";
import { esc, db, t, link, title, btn, u, save, icon, toast } from "./ui";
import { color, ink, authors } from "./catalog";
export const caption = (l) =>
  `<span class="caption"><b dir="ltr" lang="en">${esc(l.titleEn)}</b><span dir="rtl" lang="ar">${esc(l.titleAr)}</span></span>`;
export function cover(l, cat = db.categories.find((c) => c.id === l.category)) {
  const hue = color(cat);
  // Choose related abdominal anatomy or, for other topics, surgical instruments.
  const n = ({ c1: 0, c9: 3, c10: 2, c12: 1, c13: 1, c14: 1, c16: 4,
    c17: 4, c18: 4, c19: 5, c20: 5, c21: 5, c25: 3, medicine: 0
  })[l.category] ?? [0, 2, 3][Math.abs(Number(cat?.order) || 0) % 3] ?? 0;
  return `<span class="book${ink(hue) === "#fff" ? "" : " toned"}" style="--hue:${hue};--ink:#fff"><span class="plate" aria-hidden="true" style="background-image:url('${plates}');background-position:${(n % 3) * 50}% ${n >= 3 ? 100 : 0}%"></span><small>${esc(cat ? t(cat.titleAr, cat.titleEn) : "")}</small>${caption(l)}</span>`;
}
export function info(l) {
  const people = authors(l)
    .map((n) => link("resident/" + encodeURIComponent(n), esc(n), "person"))
    .join(" · ");
  const favorite = () => icon("Star") + " " + t("المفضلة", "Favorites");
  return `<section class="byline"><div class="grow">${caption(l)}<div class="meta">${people ? t("إعداد", "By") + " " + people + "  ·  " : ""}${l.supervisor ? t("إشراف", "Supervisor") + " " + esc(l.supervisor) + "  ·  " : ""}${title(db.categories.find((c) => c.id === l.category))}${l.presented ? " · <bdi>" + esc(l.presented) + "</bdi>" : ""}</div></div>
 ${btn(
   favorite(),
   (b) => {
     u.favorites[l.id] = !u.favorites[l.id];
     b.classList.toggle("fav", u.favorites[l.id]);
     b.setAttribute("aria-pressed", u.favorites[l.id]);
     save();
   },
   u.favorites[l.id] ? "fav" : "",
 )}
 ${
   window.HubPack
     ? ""
     : btn(t("مشاركة", "Share"), async () => {
         const url = location.href.split("#")[0] + "#/read/" + l.id;
         try {
           if (navigator.share)
             await navigator.share({ title: l.titleEn, url });
           else {
             await navigator.clipboard.writeText(url);
             toast(t("نُسخ الرابط", "Link copied"));
           }
         } catch (e) {
           if (e.name !== "AbortError")
             prompt(t("رابط المحاضرة", "Lecture link"), url);
         }
       })
 }</section>`;
}
