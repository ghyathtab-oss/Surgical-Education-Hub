import { get, set } from "idb-keyval";
import {
  House,
  BookOpen,
  Layers,
  Clock,
  Star,
  NotebookPen,
  ListChecks,
  ClipboardCheck,
  Stethoscope,
  HeartPulse,
  Copy,
  Calendar,
  RotateCcw,
  ChartColumn,
  Bell,
  Settings,
  Info,
  Lock,
  Menu,
  Search,
  Moon,
  User,
  Download,
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Bookmark,
  Sun,
  PanelRight,
  Activity,
  X,
} from "lucide";
const icons = {
  House,
  BookOpen,
  Layers,
  Clock,
  Star,
  NotebookPen,
  ListChecks,
  ClipboardCheck,
  Stethoscope,
  HeartPulse,
  Copy,
  Calendar,
  RotateCcw,
  ChartColumn,
  Bell,
  Settings,
  Info,
  Lock,
  Menu,
  Search,
  Moon,
  User,
  Download,
  ArrowLeft,
  Check,
  Plus,
  Trash2,
  Bookmark,
  Sun,
  PanelRight,
  Activity,
  X,
};
export const $ = (s) => document.querySelector(s),
  uid = () => crypto.randomUUID(),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
export const demo =
    !window.HubPack && new URLSearchParams(location.search).has("demo"),
  key = "study-" + location.pathname + demo;
export const fresh = () => ({
  profile: "",
  progress: {},
  favorites: {},
  notes: [],
  attempts: [],
  wrong: {},
  flags: {},
  cards: {},
  personal: [],
  plan: [],
  sessions: {},
  read: {},
  downloads: {},
});
export const u = fresh(),
  storageReady = get(key)
    .then((saved) => Object.assign(u, saved))
    .catch(() => u),
  save = () =>
    set(key, u).catch(() =>
      toast(t("يتعذر حفظ البيانات على الجهاز", "Storage unavailable")),
    ),
  db = {};
export const en = localStorage.lang === "en",
  t = (a, b) => (en ? b : a),
  title = (x) => esc(x?.[en ? "titleEn" : "titleAr"]),
  day = (d = new Date()) =>
    new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const icon = (n) =>
  n
    ? `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${(
        icons[n] || Activity
      )
        .map(
          ([tag, a]) =>
            "<" +
            tag +
            " " +
            Object.entries(a)
              .map(([k, v]) => k + '="' + v + '"')
              .join(" ") +
            "/>",
        )
        .join("")}</svg>`
    : "";
let handlers = new Map(),
  seq = 0;
export function clear() {
  handlers.clear();
}
export function on(fn) {
  handlers.set(++seq, fn);
  return 'data-act="' + seq + '"';
}
export const btn = (label, fn, cls = "", i = "") =>
  `<button type="button" class="${cls}" ${on(fn)}>${icon(i)}${label}</button>`;
export const link = (path, label, cls = "", i = "") =>
  `<a class="${cls}" href="#/${esc(path)}">${icon(i)}${label}</a>`;
let timeout;
export function toast(m) {
  $("output").textContent = m;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("output").textContent = ""), 5500);
}
export function fail(e) {
  toast(e?.message || String(e));
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-act]");
  if (b)
    try {
      await handlers.get(+b.dataset.act)?.(b);
    } catch (err) {
      fail(err);
    }
});
export const close = () => $("dialog").close();
export function modal(html) {
  const el = $("dialog");
  el.innerHTML = btn("×", close, "close") + html;
  el.showModal();
}
export const empty = () =>
  '<div class="box muted">' +
  t("لا توجد عناصر لعرضها حاليًا", "Nothing here yet") +
  "</div>";
export function download(data, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export const lines = (x) => '<p class="lines" dir="auto">' + esc(x) + "</p>";
export const pic = (x) =>
  x ? '<img class="pic" src="' + esc(x) + '" alt="">' : "";
export const option = (v, label, sel) =>
  `<option value="${esc(v)}" ${v == sel ? "selected" : ""}>${label}</option>`;
export const go = (p) => (location.hash = "/" + p);
export const report = (id) => u.progress[id] || {};
export const pct = (l) =>
  report(l.id).done
    ? 100
    : Math.min(99, Math.floor(((report(l.id).page || 0) / l.pages) * 100));
export const bar = (n) =>
  '<progress max="100" value="' + Number(n) + '"></progress>';
export const rerender = () => window.dispatchEvent(new Event("hashchange"));
export function note(
  l,
  page = 1,
  text = "",
  rects = [],
  color = "",
  rotation = 0,
) {
  const body = text || prompt(t("ملاحظة", "Note"));
  if (!body) return;
  u.notes.unshift({
    id: uid(),
    lecture: l.id,
    version: l.version,
    page,
    text: body,
    rects,
    color,
    rotation,
  });
  save();
  toast(t("تم الحفظ", "Saved"));
}
export function notes(id) {
  return (
    u.notes
      .filter((n) => !id || n.lecture === id)
      .map(
        (n) =>
          `<article class="box">${link("read/" + n.lecture + "/" + n.page, (title(db.lectures.find((l) => l.id === n.lecture)) || "—") + " · " + Number(n.page) + " · v" + Number(n.version))}${lines(n.text)}${btn(
            t("تعديل", "Edit"),
            () => {
              const v = prompt("", n.text);
              if (v) {
                n.text = v;
                save();
                rerender();
              }
            },
          )}${btn(t("حذف", "Delete"), () => {
            if (confirm("Delete?")) {
              u.notes = u.notes.filter((x) => x !== n);
              save();
              rerender();
            }
          })}</article>`,
      )
      .join("") || empty()
  );
}
