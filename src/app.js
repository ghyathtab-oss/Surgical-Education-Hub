import { welcome, contactCard } from "./welcome";
import { palestine, flagLink, stopFlag } from "./palestine";
import "./palestine.css";
import { lesson, stopLesson } from "./lesson";
import "./style.css";
import "./hub.css";
import "./edition.css";
import { navigate, change, motionControl, polish, still } from "./motion";
import surgery from "./surgery.webp";
import compactSurgery from "./surgery-mobile.webp";
import { validate, keys } from "./schema";
import {
  $,
  db,
  uid,
  storageReady,
  u,
  save,
  esc,
  t,
  en,
  demo,
  title,
  btn,
  link,
  icon,
  go,
  modal,
  close,
  clear,
  day,
  empty,
  option,
  toast,
  fail,
  pic,
  lines,
  pct,
  bar,
  report,
  note,
  notes,
  download,
  fresh,
  rerender,
} from "./ui";
import { z } from "zod";
import {
  authors,
  normalize,
  matches,
  latest,
  residents,
  color,
} from "./catalog";
import { cover, caption } from "./identity";
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#/read/"]');
  if (
    !a ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.altKey ||
    e.defaultPrevented
  )
    return;
  e.preventDefault();
  history.pushState({ hubFrom: true }, "", a.href);
  rerender();
});
const offline = window.HubPack;
const main = $("main");
const navs = {
  home: ["الرئيسية", "Home", "House"],
  categories: ["الأقسام", "Categories", "Layers"],
  lectures: ["المحاضرات", "Lectures", "BookOpen"],
  favorites: ["المفضلة", "Favorites", "Star"],
  recent: ["آخر قراءة", "Recently viewed", "Clock"],
  about: ["عن المنصة", "About", "Info"],
  contact: ["التواصل معنا", "Contact", "User"],
  palestine: ["فلسطين", "Palestine", "Layers"],
  settings: ["الإعدادات", "Settings", "Settings"],
  admin: ["لوحة المدير", "Admin", "Lock"],
};
const label = (k) => navs[k]?.[+en] || "";
let route,
  adminModule,
  pdfModule,
  registration,
  install,
  observer,
  counted = false,
  counter = "",
  savedScroll = 0,
  shown = 12;
const getJSON = async (url) => {
  if (offline) return offline.data[url.slice(5)];
  const r = await fetch(url + ".json", { cache: "no-cache" });
  if (!r.ok) throw Error(url);
  return r.json();
};
const nav = (k, withIcon = false) =>
  k === "palestine"
    ? flagLink(route === k, true)
    : offline && k === "admin"
      ? ""
      : link(
          k,
          label(k),
          route === k ? "active" : "",
          withIcon ? navs[k][2] : "",
        );
const allNav = Object.keys(navs);
async function init() {
  const data = validate(
    demo
      ? await getJSON("demo/index")
      : !offline && import.meta.env.PROD
        ? await getJSON("catalogue")
        : Object.fromEntries(
            await Promise.all(
              keys.map(async (k) => [k, await getJSON("data/" + k)]),
            ),
          ),
  );
  Object.assign(db, data);
  db.categories = db.categories
    .filter((c) => !c.hidden)
    .sort((a, b) => a.order - b.order);
  db.lectures = db.lectures.filter(
    (l) => !l.hidden && db.categories.some((c) => c.id === l.category),
  );
  document.title = db.settings.name;
  document.documentElement.dir = en ? "ltr" : "rtl";
  document.documentElement.lang = en ? "en" : "ar";
  document.body.classList.toggle("dark", localStorage.dark === "1");
  document.documentElement.classList.remove("dim-start");
  history.scrollRestoration = "manual";
  window.onhashchange = () =>
    storageReady.then(() => navigate(render, route)).catch(fail);
  if (location.hash && location.hash !== "#/home") await storageReady;
  await render();
  await storageReady;
  if (route === "home" && !$(".resume") && $(".mast")) {
    $(".mast").insertAdjacentHTML("afterend", resumeLink(db.lectures));
    if ($(".resume")) $(".resume").hidden = !!homeQuery;
  }
}
function more() {
  modal(
    '<div class="more">' +
      motionControl() +
      allNav
        .slice(4)
        .map((k) => nav(k, true))
        .join("") +
      (demo ? '<a href="./">' + t("إنهاء التجربة", "Exit demo") + "</a>" : "") +
      "</div>",
  );
  document
    .querySelectorAll("dialog .more a")
    .forEach((link) => link.addEventListener("click", close));
}
const theme = () =>
  btn(
    '<span class="sr">Theme</span>',
    (b) =>
      change(() => {
        const dark = document.body.classList.toggle("dark");
        localStorage.dark = dark ? "1" : "0";
        b.innerHTML =
          '<span class="sr">Theme</span>' + icon(dark ? "Sun" : "Moon");
      }),
    "plain",
    document.body.classList.contains("dark") ? "Sun" : "Moon",
  );
async function render() {
  if (route === "home") savedScroll = window.scrollY;
  observer?.disconnect();
  stopFlag();
  stopLesson();
  close();
  clear();
  pdfModule?.stop();
  adminModule?.logout();
  const parts = location.hash.slice(2).split("/"),
    id = parts[1];
  route = parts[0] || "home";
  document.body.dataset.page = route;
  document.body.classList.toggle("reading", route === "read");
  document.body.classList.toggle("managing", route === "admin");
  window.scrollTo(0, 0);
  $("header").innerHTML =
    link("home", esc(db.settings.name), "wordmark") +
    "<nav>" +
    allNav
      .slice(0, 7)
      .map((k) => nav(k))
      .join("") +
    '</nav><div class="grow"></div>' +
    flagLink(route === "palestine") +
    btn(
      en ? "عربي" : "EN",
      () => {
        localStorage.lang = en ? "ar" : "en";
        location.reload();
      },
      "plain",
    ) +
    theme() +
    (offline
      ? ""
      : link(
          "admin",
          '<span class="sr">' + label("admin") + "</span>",
          "adminShortcut plain",
          "Lock",
        ).replace("<a ", '<a title="' + label("admin") + '" ')) +
    btn(
      '<span class="sr">' + t("المزيد", "More") + "</span>",
      more,
      "plain extra",
      "Menu",
    );
  $("footer").innerHTML =
    [...allNav.slice(0, 4), "palestine"]
      .map((k) => nav(k, true))
      .join("") + btn(t("المزيد", "More"), more, "plain", "Menu");
  $("footer .ps-link.is-here")?.classList.add("active");
  if (route !== "home" || !$("#boot")) main.innerHTML = '<div id="view"></div>';
  document
    .querySelectorAll("header a.active,footer a.active")
    .forEach((a) => a.setAttribute("aria-current", "page"));
  const v = $("#view");
  if (route === "admin") {
    if (offline) {
      go("home");
      return;
    }
    v.innerHTML = '<div class="skel" aria-busy="true"></div>';
    adminModule = await import("./admin");
    if (route === "admin") adminModule.admin();
    return;
  }
  if (route === "read" || route === "lecture") {
    const l = db.lectures.find((x) => x.id === id);
    if (!l) {
      v.innerHTML = empty() + nav("home");
      return;
    }
    if (route === "lecture") {
      go("read/" + id);
      return;
    }
    if (l.lesson) {
      lesson(l);
      return;
    }
    v.innerHTML = '<div class="skel" aria-busy="true"></div>';
    pdfModule = await import("./pdf");
    if (location.hash.slice(2) == parts.join("/"))
      await pdfModule.reader(l, parts[2]);
    return;
  }
  db.lectures.sort(latest);
  const s = db.settings;
  if (route === "palestine") palestine(v);
  else if (route === "home") home(v);
  else if (route === "categories")
    v.innerHTML =
      "<h1>" +
      t("الأقسام العلمية", "Scientific categories") +
      '</h1><div class="grid">' +
      db.categories
        .map((c) =>
          link(
            "lectures/" + c.id,
            `<span style="background:${color(c)}"></span><div class="grow">${title(c)}<small>${esc(en ? c.titleAr : c.titleEn)}</small></div><b>${db.lectures.filter((l) => l.category === c.id).length}</b>`,
            "box category",
          ),
        )
        .join("") +
      "</div>";
  else if (route === "lectures" || route === "resident") library(v, id);
  else if (route === "settings") settings(v);
  else if (route === "about")
    v.innerHTML = '<article class="journal"><h1>' + label(route) + '</h1>' +
      (t(s.aboutAr, s.aboutEn) || s.name).split(/\n+/).map(p=>lines(p)).join("") +
      '<small>' + t("للتعليم الأكاديمي فقط.","For academic learning only.") + '</small></article>';
  else if (route === "contact") v.innerHTML = contactCard(s.contact);
  else if (["favorites", "recent"].includes(route)) {
    const list =
      route === "favorites"
        ? db.lectures.filter((l) => u.favorites[l.id])
        : db.lectures
            .filter((l) => report(l.id).time)
            .sort((a, b) => report(b.id).time - report(a.id).time);
    v.innerHTML = "<h1>" + label(route) + "</h1>" + rows(list);
  } else v.innerHTML = nav("home");
  if (demo)
    v.insertAdjacentHTML(
      "afterbegin",
      '<div class="demo">' +
        t("معاينة تجريبية ببيانات تعليمية", "Demo content") +
        '<a href="./">' +
        t("خروج", "Exit") +
        "</a></div>",
    );
  v.insertAdjacentHTML(
    "beforeend",
    '<div class="row end" role="contentinfo">' +
      nav("about") +
      nav("contact") +
      nav("palestine") +
      nav("admin") +
      (!demo && !db.lectures.length
        ? '<a href="?demo=1#/home">' + t("عرض التجربة", "Try demo") + "</a>"
        : "") +
      '<div class="thrax" dir="ltr">Powered By : <strong>Dr.Thrax Team</strong></div></div>', 
  );
  if (route === "home")
    requestAnimationFrame(() => {
      if (route === "home") window.scrollTo(0, savedScroll);
    });
  if (!demo && !offline) visits();
}
async function visits() {
  const s = db.settings;
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(s.counter || "")) return;
  const host = "https://" + s.counter + ".goatcounter.com";
  if (!counted && navigator.onLine) {
    counted = true;
    const pixel = new Image();
    pixel.referrerPolicy = "no-referrer";
    pixel.src = host + "/count?p=/library&cb=" + Date.now();
    try {
      const res = await fetch(host + "/counter/TOTAL.json", {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
      });
      if (res.ok) {
        const value = String((await res.json()).count).replace(
          /[, .\u00a0]/g,
          "",
        );
        if (/^\d+$/.test(value))
          counter = (Number(value) + Number(s.previous || 0)).toLocaleString(
            "en-US",
          );
      }
    } catch {}
  }
  if ($("#visits") && counter)
    $("#visits").textContent =
      t("الزيارات المسجلة", "Recorded visits") + "  " + counter;
}
const item = (l, grid = false) =>
  link(
    "read/" + l.id,
    cover(l) + (grid ? "" : caption(l)),
    grid ? "jacket" : "entry",
  );
const rows = (a, grid = false) =>
  a.length
    ? '<div class="' +
      (grid ? "shelf" : "entries") +
      '">' +
      a.map((l) => item(l, grid)).join("") +
      "</div>"
    : empty();
const field = () =>
  `<label class="query">${icon("Search")}<input id="query" type="search" aria-label="${t("بحث في المكتبة", "Search library")}" autocomplete="off" placeholder="${t("ابحث عن محاضرة أو اسم مقيم…", "Search lectures or residents…")}"></label>`;
let homeQuery = "";
function home(v) {
  const list = db.lectures,
    featured = list
      .filter((l) => l.featured)
      .sort((a, b) => (a.order || 99999) - (b.order || 99999));
  const scroll = (dir) =>
    $("#rail").scrollBy({
      left: dir * $("#rail").clientWidth * 0.8,
      behavior: still() ? "instant" : "smooth",
    });
  const resume = resumeLink(list);
  const image = `<img class="engraving" alt="" srcset="${compactSurgery} 820w, ${surgery} 1774w" sizes="(max-width: 660px) 95vw, 680px" src="${surgery}" fetchpriority="high">`;
  const content = `<div class="mastCopy"><div class="kicker">${t("مكتبة الجراحة العامّة", "GENERAL SURGERY LIBRARY")}</div><h1 dir="ltr">${esc(db.settings.name).replace(/(\S+)$/, "<span>$1</span>")}</h1>${field()}<div class="numbers"><span>${icon("BookOpen")}${list.length} ${t("محاضرات", "lectures")}</span><span>${icon("Layers")}${db.categories.length} ${t("قسمًا", "categories")}</span><span id="visits">${!demo && db.settings.previous && !db.settings.counter ? t("رصيد الزيارات الابتدائي", "Initial visit count") + " " + db.settings.previous : ""}</span></div></div>`;
  const boot = $("#boot");
  if (boot) {
    boot.removeAttribute("id");
    boot.querySelector(".mastCopy").remove();
    boot.insertAdjacentHTML("beforeend", content);
  } else
    v.innerHTML = '<section class="mast">' + image + content + "</section>";
  v.insertAdjacentHTML(
    "beforeend",
    `${resume}
 <section id="featured" ${featured.length ? "" : "hidden"}><div class="row heading"><h2>${t("المحاضرات المميزة", "Featured lectures")}</h2><div class="grow"></div><div id="arrows" dir="ltr">${btn('<span aria-hidden="true" dir="ltr">←</span><span class="sr">' + t("تمرير لليسار", "Scroll left") + "</span>", () => scroll(-1))}${btn('<span aria-hidden="true" dir="ltr">→</span><span class="sr">' + t("تمرير لليمين", "Scroll right") + "</span>", () => scroll(1))}</div></div><div id="rail">${featured.map((l) => item(l, true)).join("")}</div></section>
 <div class="row heading"><h2 id="latest"></h2><div class="grow"></div>${link("lectures", t("جميع المحاضرات", "All lectures"), "", "ArrowLeft")}</div>
 <div id="entries" class="entries"></div><div id="sentinel"></div>`,
  );
  const q = $("#query");
  polish(v);
  q.value = homeQuery;
  let filtered = [],
    n = 0;
  function append(limit) {
    const batch = filtered.slice(n, n + limit);
    $("#entries").insertAdjacentHTML(
      "beforeend",
      batch.map((l) => item(l)).join(""),
    );
    n += batch.length;
    shown = n;
    if (n >= filtered.length) observer?.disconnect();
  }
  function update() {
    observer?.disconnect();
    homeQuery = q.value;
    if ($(".resume")) $(".resume").hidden = !!homeQuery;
    n = 0;
    $("#featured").hidden = !featured.length || !!homeQuery;
    $("#latest").textContent = homeQuery
      ? t("نتائج البحث", "Search results")
      : list.some((l) => l.presented)
        ? t("أحدث المحاضرات", "Latest lectures")
        : t("المحاضرات", "Lectures");
    filtered = list.filter((l) => matches(l, homeQuery));
    $("#entries").innerHTML = filtered.length ? "" : empty();
    observer = new IntersectionObserver(
      (entries) => {
        if (route === "home" && entries[0].isIntersecting) append(12);
      },
      { rootMargin: "400px" },
    );
    observer.observe($("#sentinel"));
    append(Math.max(shown, 12));
    requestAnimationFrame(() => {
      if ($("#rail"))
        $("#arrows").hidden = $("#rail").scrollWidth <= $("#rail").clientWidth;
    });
  }
  q.oninput = () => {
    shown = 12;
    update();
  };
  update();
}
function library(v, id) {
  const person = route === "resident" ? decodeURIComponent(id || "") : "";
  const people = residents(db.lectures.flatMap(authors)).sort((a, b) =>
    a.localeCompare(b),
  );
  v.innerHTML = `<h1>${person ? esc(person) : t("جميع المحاضرات", "All lectures")}</h1>${field()}<div class="row box filters">
 <select id="section">${option("", t("كل الأقسام", "All categories"))}${db.categories.map((c) => option(c.id, title(c), person ? "" : id)).join("")}</select>
 <select id="author">${option("", t("كل المقيمين", "All residents"))}${people.map((p) => option(normalize(p), esc(p), normalize(person))).join("")}</select>
 <label>${t("من", "From")}<input type="date" id="from"></label><label>${t("إلى", "To")}<input type="date" id="to"></label>
 <select id="mode">${option("grid", t("شبكة", "Grid"), localStorage.layout)}${option("list", t("قائمة", "List"), localStorage.layout)}</select></div><div id="results"></div>`;
  function update() {
    const val = (k) => $("#" + k).value;
    const list = db.lectures.filter(
      (l) =>
        matches(l, val("query")) &&
        (!val("section") || val("section") === l.category) &&
        (!val("author") ||
          authors(l).some((p) => normalize(p) === val("author"))) &&
        (!val("from") || l.presented >= val("from")) &&
        (!val("to") || l.presented <= val("to")),
    );
    localStorage.layout = val("mode");
    $("#results").innerHTML = rows(list, val("mode") === "grid");
  }
  $(".filters").onchange = update;
  $("#query").oninput = update;
  update();
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && $("#query")) {
    e.preventDefault();
    $("#query").focus();
  }
});
function settings(v) {
  v.innerHTML =
    motionControl() +
    '<div class="box">' +
    lines(
      t(
        "حذف بيانات المتصفح قد يفقدك التقدم والملاحظات. احتفظ بنسخة احتياطية.",
        "Clearing browser data can erase progress. Keep backups.",
      ),
    ) +
    btn(t("تصدير بياناتي", "Export"), () =>
      download({ ...u, downloads: {} }, "study.json"),
    ) +
    "<label>" +
    t("استيراد", "Import") +
    '<input id="import" type="file" accept=".json"></label><div id="install"></div></div>';
  if (install)
    $("#install").innerHTML = btn(t("تثبيت", "Install"), () =>
      install.prompt(),
    );
  $("#import").onchange = async (e) => {
    try {
      const raw = JSON.parse(await e.target.files[0].text()),
        num = z.number(),
        str = z.string(),
        list = z.array(z.object({}).passthrough()),
        map = z.record(z.string(), z.object({}).passthrough()),
        flags = z.record(str, z.boolean());
      const next = z
        .object({
          profile: str,
          progress: z.record(
            str,
            z.object({
              page: num.optional(),
              top: num.optional(),
              zoom: num.optional(),
              topic: str.optional(),
              marks: z
                .array(
                  z.object({
                    a: z.array(num),
                    b: num,
                    c: z.array(num),
                    d: num,
                    color: str,
                    text: str,
                  }),
                )
                .optional(),
              time: num.optional(),
              done: z.boolean().optional(),
              version: num.optional(),
            }),
          ),
          favorites: flags,
          notes: z.array(
            z
              .object({
                text: str,
                lecture: str,
                page: num,
                rects: z.array(z.array(num)),
              })
              .passthrough(),
          ),
          attempts: z.array(
            z.object({ score: num, total: num, date: str }).passthrough(),
          ),
          wrong: flags,
          flags,
          cards: map,
          personal: z.array(
            z
              .object({ id: str, titleAr: str, titleEn: str, back: str })
              .passthrough(),
          ),
          plan: z.array(
            z
              .object({ id: str, date: str, lecture: str, minutes: num })
              .passthrough(),
          ),
          sessions: z.record(str, num),
          read: flags,
          started: z.boolean().optional(),
          exam: str.optional(),
        })
        .parse(raw);
      function apply(merge) {
        const base = merge ? u : fresh();
        for (const [k, v] of Object.entries(next))
          base[k] = !merge
            ? v
            : Array.isArray(v)
              ? [
                  ...new Map(
                    [...u[k], ...v].map((o) => [o.id || JSON.stringify(o), o]),
                  ).values(),
                ]
              : typeof v === "object"
                ? { ...u[k], ...v }
                : v;
        const local = u.downloads;
        if (!merge) for (const key of Object.keys(u)) delete u[key];
        Object.assign(u, { ...base, downloads: local });
        save();
        rerender();
      }
      modal(
        lines(
          next.profile +
            " · " +
            next.notes.length +
            " " +
            t("ملاحظات", "Notes") +
            " · " +
            next.attempts.length +
            " " +
            t("محاولات", "Attempts"),
        ) +
          btn(t("دمج", "Merge"), () => apply(true)) +
          btn(t("استبدال", "Replace"), () => apply(false)),
      );
    } catch (e) {
      fail(e);
    }
  };
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
window.addEventListener("pagehide", () => adminModule?.logout());
if (!offline && import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register("./sw.js")
    .then((r) => {
      if (!r) return;
      registration = r;
      const update = () => {
        if (
          route !== "admin" &&
          r.waiting &&
          navigator.serviceWorker.controller
        )
          modal(
            btn(
              t("تحديث متاح • إعادة تحميل", "Update available • Reload"),
              () => {
                navigator.serviceWorker.addEventListener(
                  "controllerchange",
                  () => location.reload(),
                  { once: true },
                );
                r.waiting.postMessage("update");
              },
              "primary",
            ),
          );
      };
      update();
      r.onupdatefound = () => {
        const w = r.installing;
        w.onstatechange = () => {
          if (w.state === "installed") setTimeout(update, 200);
        };
      };
    })
    .catch(fail);
}
welcome();
document.documentElement.classList.add("welcome-ready");
init().catch((e) => {
  main.textContent = e.message;
  console.error(e);
});

function resumeLink(list) {
  const last = list
    .filter((l) => u.progress[l.id]?.time)
    .sort((a, b) => u.progress[b.id].time - u.progress[a.id].time)[0];
  return last
    ? link(
        "read/" + last.id,
        icon("BookOpen") +
          "<b>" +
          t("متابعة القراءة", "Continue reading") +
          '</b><bdi dir="ltr">' +
          esc(last.titleEn) +
          '</bdi><span class="grow"></span>' +
          icon("ArrowLeft"),
        "resume",
      )
    : "";
}
