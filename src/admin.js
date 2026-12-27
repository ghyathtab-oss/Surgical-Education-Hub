import { authors, residents, palette } from "./catalog";
import { cover } from "./identity";
import { uploadQueue } from "./queue";
import { get, set, del } from "idb-keyval";
import { GitHubService, allowed } from "./github";
import { validate, keys, paths } from "./schema";
import {
  $,
  db,
  uid,
  esc,
  btn,
  link,
  on,
  lines,
  pic,
  title,
  toast,
  modal,
  close,
  download,
  option,
  empty,
  fail,
  demo,
} from "./ui";
const names = {
  lectures: "المحاضرات",
  categories: "الأقسام",

  settings: "مظهر الموقع",
  files: "الملفات",
  history: "سجل النشر",
};
let usePR = false,
  storeHead,
  gh,
  store,
  section = "lectures",
  timer,
  abort,
  busy = false,
  pending = "";
const content = (l) => "public/content/lectures/" + l.id + "/",
  data = (k) => "public/data/" + k + ".json";
export function logout() {
  gh?.disconnect();
  gh = null;
  store = null;
  abort?.abort();
  clearTimeout(timer);
  busy = false;
  pending = "";
}
function reset() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    logout();
    location.reload();
  }, 30 * 60000);
}
export function admin() {
  if (demo) {
    $("main").innerHTML = '<a href="./#/admin">العودة إلى الإدارة الحقيقية</a>';
    return;
  }
  if (store) return dashboard();
  const s = db.settings;
  $("main").innerHTML =
    `<section class="box connect" dir="rtl"><small>GITHUB • CONTENT MANAGEMENT</small><h1>الاتصال بالمستودع</h1><p>استخدم رمزًا قصير الأجل لمستودع واحد فقط. تتيح صلاحية Contents للرمز تعديل ملفات المستودع. لا تشاركه مع أحد.</p>
 <form id="login" autocomplete="off"><label>المالك<input dir="ltr" name="owner" required value="${esc(s.owner || (location.hostname.endsWith(".github.io") ? location.hostname.split(".")[0] : "ghyathtab-oss"))}"></label><label>المستودع<input dir="ltr" name="repo" required value="${esc(s.repo || (location.hostname.endsWith(".github.io") ? location.pathname.split("/")[1] : "Surgical-Education-Hub"))}"></label><label>الفرع<input dir="ltr" name="branch" required value="${esc(s.branch || "main")}"></label><label>Fine-grained token · Contents read & write<input type="password" id="secret" required autocomplete="off" dir="ltr"></label><label><input type="checkbox" id="pr">النشر عبر Pull Request للفرع المحمي (يتطلب صلاحية Pull requests للكتابة)</label><button class="primary">اتصال آمن</button></form><p id="status"></p>الرمز في ذاكرة الصفحة فقط. تنتهي الجلسة بعد ٣٠ دقيقة أو بمغادرة الإدارة.</section>`;
  $("#login").onsubmit = async (e) => {
    e.preventDefault();
    if (!isSecureContext) return toast("HTTPS required");
    usePR = $("#pr").checked;
    const f = new FormData(e.target),
      token = $("#secret").value.trim();
    $("#secret").value = "";
    const status = $("#status");
    status.textContent = "جارٍ الاتصال…";
    const service = new GitHubService();
    gh = service;
    try {
      await gh.connect(
        f.get("owner").trim(),
        f.get("repo").trim(),
        f.get("branch").trim(),
        token,
      );
      await load(service);
    } catch (err) {
      service.disconnect();
      status.textContent = err.message;
    }
  };
}
async function load(service) {
  const snapshot = service.sha;
  const obj = {};
  for (const k of keys) obj[k] = await service.json(k);
  if (gh !== service || service.sha !== snapshot) return;
  store = validate(obj);
  storeHead = snapshot;
  reset();
  dashboard();
}
function space(files = gh.files) {
  const bytes = files.reduce((a, b) => a + b.size, 0) + 12000000;
  const ratio = bytes / 1e7;
  return (
    (ratio >= 95
      ? "خطر 95% • "
      : ratio >= 85
        ? "تنبيه 85% • "
        : ratio >= 70
          ? "تنبيه 70% • "
          : "") +
    Math.ceil(bytes / 1e6) +
    " / 1000 MB تقديري"
  );
}
const size = (n) => (n / 1048576).toFixed(2) + " MiB";
function dashboard() {
  const items =
    section === "lectures"
      ? [...store.lectures].sort(
          (a, b) => (a.order || 9999) - (b.order || 9999),
        )
      : store[section];
  $("main").innerHTML =
    `<div dir="rtl"><div class="row"><h1>إدارة المحتوى</h1><small>● GitHub · ${esc(gh.branch)}</small>${btn(
      "قطع الاتصال",
      () => {
        logout();
        admin();
      },
    )}${btn("فحص الكتابة", async () => {
      await gh.verifyAccess();
      toast("نجح إنشاء Git blob");
    })}${btn("إعادة تحميل", async () => {
      await gh.refresh();
      await load(gh);
    })}</div>
 <div class="admin-totals">${[
   [store.lectures.length, "إجمالي المحاضرات"],
   [store.categories.length, "الأقسام العلمية"],
   [residents(store.lectures.flatMap(authors)).length, "المقيمون"],
   [
     store.lectures.filter((l) => l.featured && !l.hidden).length,
     "المحاضرات المميزة",
   ],
 ]
   .map(
     ([num, label]) =>
       `<div><strong>${num}</strong><span>${label}</span></div>`,
   )
   .join("")}</div>
 <div class="box row">${Object.keys(names)
   .map((k) =>
     btn(
       names[k] + (Array.isArray(store[k]) ? " · " + store[k].length : ""),
       () => {
         section = k;
         dashboard();
       },
       section === k ? "primary" : "",
     ),
   )
   .join("")}</div>
 <div class="row sticky">${btn("إضافة محاضرة جديدة", () => edit("lectures"), "primary", "Plus")}${btn("رفع عدة محاضرات", () => uploadQueue(store, publish, dashboard))}${btn(
   "استعادة المسودة",
   async () => {
     const d = await get("draft-" + gh.base + gh.branch);
     if (!d) return toast("لا توجد مسودة");
     if (
       d.head !== gh.sha &&
       !confirm(
         "تغيّر الفرع. راجع حقول المسودة قبل النشر لتجنب استبدال تعديل أحدث.",
       )
     )
       return;
     edit(d.k, d.obj, d.files);
   },
 )}${btn("نسخة الفهارس", () => download(store, "catalog.json"))}${btn("استعادة الفهارس", restore)}</div>
 <p>${space()} · ${esc(store.version.updated)}</p><div id="pending">${pending}</div><section id="manage"></section></div>`;
  const m = $("#manage");
  if (section === "files") {
    const used = new Set(paths(store).map((p) => "public/" + p)),
      seen = new Set();
    const files = gh.files
      .filter((f) => f.path.startsWith("public/content/"))
      .sort((a, b) => b.size - a.size);
    m.innerHTML =
      ["pdf", "webp", "attachments/"]
        .map(
          (s) =>
            esc(s) +
            " " +
            size(
              files
                .filter((f) => f.path.includes(s))
                .reduce((a, f) => a + f.size, 0),
            ),
        )
        .join(" · ") +
      files
        .map((f) => {
          const dup = seen.has(f.sha);
          seen.add(f.sha);
          return (
            '<div class="box">' +
            esc(f.path) +
            " · " +
            size(f.size) +
            (dup ? " • مكرر" : "") +
            (!used.has(f.path) && !f.path.endsWith(".json")
              ? " • خارج الفهرس"
              : "") +
            "</div>"
          );
        })
        .join("");
    return;
  }
  if (section === "history") {
    gh.api("commits?sha=" + encodeURIComponent(gh.branch) + "&per_page=20")
      .then(
        (list) =>
          (m.innerHTML = list
            .map(
              (c) =>
                '<p><a href="' +
                esc(c.html_url) +
                '" target="_blank" rel="noopener">' +
                esc(c.commit.message) +
                " · " +
                esc(c.commit.author.date) +
                "</a></p>",
            )
            .join("")),
      )
      .catch(fail);
    return;
  }
  if (section === "settings") return edit(section, items);
  m.innerHTML =
    (section === "lectures" && items.length
      ? '<input type="search" id="findAdmin" aria-label="البحث في المحاضرات" placeholder="ابحث في المحاضرات أو أسماء المقيمين…"><div class="row">' +
        btn("إخفاء المحدد", () => batch({ hidden: true })) +
        btn("إظهار المحدد", () => batch({ hidden: false })) +
        btn("تمييز المحدد", () => batch({ featured: true })) +
        btn("إلغاء التمييز", () => batch({ featured: false })) +
        '<select id="move">' +
        option("", "اختر القسم") +
        store.categories.map((c) => option(c.id, title(c))).join("") +
        "</select>" +
        btn("نقل المحدد", () => {
          if ($("#move").value) return batch({ category: $("#move").value });
        }) +
        "</div>"
      : "") +
    (section !== "lectures"
      ? btn("إضافة", () => edit(section), "primary", "Plus")
      : "") +
    (section === "questions" ? btn("استيراد CSV / XLSX / JSON", bulk) : "") +
    (items
      .map(
        (x) =>
          `<article class="box row" data-record="${x.id}" draggable="${section === "lectures"}">${section === "lectures" ? '<input type="checkbox" aria-label="تحديد" class="selection" value="' + x.id + '">' : ""}${pic(paths(db).includes(x.cover || x.image) ? x.cover || x.image : "")}<div class="grow"><strong>${esc(x.number)} ${title(x)}</strong><br>${esc(x.titleEn)} · ${x.hidden ? "مخفي" : "ظاهر"}<br>${x.pdf || x.lesson ? esc([store.categories.find((c) => c.id === x.category)?.titleAr, authors(x).join("، "), x.presented, x.lesson ? "HTML" : x.pages + " ص", size(x.bytes || 0), x.updated].join(" · ")) : ""}</div>${db.lectures.some((l) => l.id === x.id) ? link("read/" + x.id, "فتح") : ""}${btn("تعديل", () => edit(section, x))}${btn(
            "نسخ",
            () => {
              const copy = { ...x, id: uid() };
              delete copy.pdf;
              delete copy.lesson;
              delete copy.cover;
              delete copy.attachments;
              delete copy.image;
              edit(section, copy);
            },
          )}${x.lesson ? "" : btn("حذف", () => remove(section, x), "danger")}</article>`,
      )
      .join("") || empty());
  const finder = $("#findAdmin");
  if (finder)
    finder.oninput = () => {
      document.querySelectorAll("#manage article").forEach((el) => {
        el.hidden = !el.textContent
          .toLowerCase()
          .includes(finder.value.trim().toLowerCase());
      });
    };
}
async function batch(change, reorder) {
  const selected = [...document.querySelectorAll(".selection:checked")].map(
    (el) => el.value,
  );
  if (!selected.length && !reorder) throw Error("حدد محاضرات أولاً");
  const changes = {};
  const lectures = (reorder || store.lectures).map((x, i) => {
    if (!reorder && !selected.includes(x.id)) return x;
    const l = {
      ...x,
      ...(reorder ? { order: i + 1 } : change),
      updated: new Date().toISOString(),
    };
    changes[content(l) + "lecture.json"] = l;
    return l;
  });
  if (confirm("نشر تغييرات " + Object.keys(changes).length + " محاضرة؟"))
    await publish({ ...store, lectures }, changes, ["lectures"]);
}
document.addEventListener("dragstart", (e) => {
  const row = e.target.closest("[data-record]");
  if (row && section === "lectures")
    e.dataTransfer.setData("text/plain", row.dataset.record);
});
document.addEventListener("dragover", (e) => {
  if (e.target.closest("[data-record]")) e.preventDefault();
});
document.addEventListener("drop", (e) => {
  const row = e.target.closest("[data-record]");
  if (!store || !row || section !== "lectures") return;
  e.preventDefault();
  const list = [...store.lectures].sort(
      (a, b) => (a.order || 9999) - (b.order || 9999),
    ),
    i = list.findIndex((l) => l.id === e.dataTransfer.getData("text/plain")),
    j = list.findIndex((l) => l.id === row.dataset.record);
  if (i >= 0 && j >= 0 && i !== j) {
    list.splice(j, 0, list.splice(i, 1)[0]);
    batch({}, list).catch(fail);
  }
});
function restore() {
  modal(
    '<h2>استعادة الفهارس فقط</h2><input type="file" id="restore" accept=".json">',
  );
  $("#restore").onchange = async (e) => {
    try {
      const obj = validate(JSON.parse(await e.target.files[0].text()));
      if (confirm("استبدال الفهارس؟ يجب أن تكون الملفات الأصلية موجودة."))
        await publish(obj, {}, keys);
    } catch (e) {
      fail(e);
    }
  };
}
async function remove(k, x) {
  const files =
    k === "lectures"
      ? gh.files.filter((f) => f.path.startsWith(content(x))).map((f) => f.path)
      : [];
  if (x.lesson)
    return toast(
      "استخدم الإخفاء للمحاضرات التفاعلية المضمّنة. حذف المصدر يتطلب تعديل حزمة الدرس.",
    );
  if (
    !confirm(
      "حذف " +
        x.titleAr +
        "؟ تشمل العملية المرفقات المدرجة وتبقى النسخ في تاريخ Git.\n" +
        files.join("\n"),
    )
  )
    return;
  await publish(
    { ...store, [k]: store[k].filter((y) => y !== x) },
    Object.fromEntries(files.map((f) => [f, null])),
    [k],
  );
}
const fields = {
  lectures:
    "category:القسم! presented:تاريخ_التقديم@ supervisor:المشرف_اختياري",
  categories:
    "description:الوصف~ sub:الأصل color:اللون% icon:الأيقونة order:الترتيب# hidden:مخفي?",
  questions:
    "options:الخيارات_كل_خيار_بسطر~ correct:أرقام_الإجابات_بفاصلة_إنجليزية explanation:الشرح~ wrong:شرح_الخاطئة~ difficulty:الصعوبة reference:المرجع",
  exams: "minutes:الدقائق# difficulty:الصعوبة description:التعليمات~",
  flashcards: "back:الخلف~ explanation:الشرح~ group:المجموعة",
  cases:
    "stages:مراحل_الحالة_مرحلة_بكل_سطر~ options:اختيارات_النقاش~ explanation:التغذية_الراجعة~",
  osce: "scenario:السيناريو~ instructions:التعليمات~ minutes:الدقائق# checklist:عناصر_التقييم_كل_عنصر_بسطر~ answer:نموذج_الإجابة~ mistakes:الأخطاء~ points:النقاط~",
  announcements:
    "description:النص~ pinned:تثبيت? important:مهم? start:البداية@ end:النهاية@",
  settings:
    "name:اسم_المنصة aboutAr:عن_المنصة~ aboutEn:About~ contact:رقم_واتساب_الدولي_أو_البريد~ counter:رمز_موقع_GoatCounter previous:عدد_الزيارات_السابقة_الموثقة# owner:المالك repo:المستودع branch:الفرع",
};
function control(spec, x) {
  let [key, label] = spec.split(":"),
    type = label.slice(-1);
  if ("!%#@?~".includes(type)) label = label.slice(0, -1);
  if (key === "color")
    return (
      '<label>لون القسم<select name="color">' +
      palette
        .map((c) =>
          option(
            c,
            c,
            x.color || palette[store.categories.length % palette.length],
          ),
        )
        .join("") +
      "</select></label>"
    );
  const v = x[key] ?? "",
    a = 'name="' + key + '"',
    value = esc(v);
  let input =
    type === "!"
      ? "<select " +
        a +
        ">" +
        option("", "—", v) +
        store[key === "lecture" ? "lectures" : "categories"]
          .map((c) => option(c.id, title(c), v))
          .join("") +
        "</select>"
      : type === "~"
        ? "<textarea " + a + ">" + value + "</textarea>"
        : type === "?"
          ? '<input type="checkbox" ' + a + (v ? " checked" : "") + ">"
          : `<input ${a} type="${{ "#": "number", "%": "color", "@": "date" }[type] || "text"}" placeholder="${key === "previous" ? "423" : ""}" value="${type === "%" && !v ? (key === "secondary" ? "#0b1324" : "#0f766e") : value}" min="0">`;
  return "<label>" + label.replaceAll("_", " ") + input + "</label>";
}
function edit(k, x = { id: uid(), download: false }, files = {}) {
  const lecture = k === "lectures",
    settings = k === "settings",
    old = store.lectures.find((l) => l.id === x.id);
  const specs =
    (settings ? "" : "titleAr:العنوان_العربي titleEn:English ") +
    fields[k] +
    (!lecture && !settings && k !== "categories"
      ? " category:القسم! lecture:المحاضرة!"
      : "");
  const controls = (s) =>
    s
      .split(" ")
      .map((v) => control(v, x))
      .join("");
  const upload = (key, label, accept) =>
    `<label class="drop">${label}<input type="file" data-file="${key}" accept="${accept}" ${key === "attachments" ? "multiple" : ""}><div id="${key}Info"></div></label>`;
  const img = "image/jpeg,image/png,image/webp";
  $("main").innerHTML = `<div dir="rtl">${btn("رجوع", () => {
    if (settings) section = "lectures";
    dashboard();
  })}<h1>${names[k]}</h1><form id="editor"><h3>١ · البيانات</h3><div class="grid box">${controls(specs)}</div>
 ${
   lecture
     ? '<section class="box"><h3>إعداد المقيمين</h3><datalist id="known">' +
       residents(store.lectures.flatMap(authors))
         .map((n) => option(n, esc(n)))
         .join("") +
       '</datalist><div id="people"></div>' +
       btn("إضافة مقيم آخر", () => addResident(), "", "Plus") +
       "</section>"
     : ""
 }
 ${settings ? "" : "<h3>٢ · الملفات • 20 MiB لكل ملف</h3>"}<div class="grid">${lecture ? upload("pdf", x.lesson ? "محاضرة HTML مضمّنة • اترك الحقل فارغًا للحفاظ على التفاعل أو استبدلها بملف PDF" : "PDF", "application/pdf") : settings ? "" : upload("image", "صورة", img)}</div>
 ${lecture ? '<h3>٣ · العرض</h3><div class="grid box">' + controls("hidden:إخفاء? featured:مميزة? order:ترتيب_المميزة#") + "</div>" : ""}
 <p>الملفات المنشورة عامة حتى عند إخفائها. لا ترفع بيانات مرضى أو مواد خاصة.</p>
 <div class="row">${btn("حفظ مسودة محلية", async () => {
   await set("draft-" + gh.base + gh.branch, {
     k,
     obj: collect(),
     files,
     head: gh.sha,
   });
   toast("حُفظت محليًا");
 })}${settings ? btn("القيم الافتراضية", () => edit(k, { name: "Surgical Education Hub", branch: "main" })) : ""}${btn("معاينة ونشر", preview, "primary")}</div></form></div>`;
  const form = $("#editor");
  form.onsubmit = (e) => e.preventDefault();
  function addResident(name = "") {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML =
      '<input list="known" aria-label="اسم المقيم" placeholder="اسم المقيم" value="' +
      esc(name) +
      '">' +
      btn("حذف", () => row.remove());
    $("#people").append(row);
  }
  if (lecture) {
    for (const n of authors(x)) addResident(n);
    if (!authors(x).length) addResident();
  }
  function collect() {
    const obj = { ...x };
    for (const el of form.elements)
      if (el.name)
        obj[el.name] =
          el.type === "checkbox"
            ? el.checked
            : el.type === "number"
              ? +el.value
              : el.value.trim();
    if (lecture) {
      obj.residents = residents(
        [...form.querySelectorAll("#people input")].map((el) => el.value),
      );
      obj.download = false;
      delete obj.cover;
      delete obj.lecturer;
    }
    return obj;
  }
  for (const el of form.querySelectorAll("[data-file]")) {
    const key = el.dataset.file,
      box = $("#" + key + "Info");
    el.parentElement.ondragover = (e) => e.preventDefault();
    el.parentElement.ondrop = (e) => {
      e.preventDefault();
      el.files = e.dataTransfer.files;
      el.onchange();
    };
    const update = () => {
      box.innerHTML = (files[key] || [])
        .map(
          (f, i) =>
            esc(f.name) +
            " · " +
            size(f.size) +
            " " +
            esc(f.type) +
            btn("×", (b) => {
              files[key].splice(i, 1);
              el.value = "";
              update();
            }),
        )
        .join("<br>");
    };
    update();
    el.onchange = () => {
      const list = [...el.files];
      if (list.length > 1 && !el.multiple) return toast("اختر ملفاً واحداً");
      if (list.some((f) => f.size > 20971520 || !f.size)) {
        el.value = "";
        return toast("حجم غير صالح");
      }
      if (list.some((f) => f.size > 10485760))
        toast("ملف كبير، قد يستغرق الرفع وقتًا");
      files[key] = list;
      update();
    };
  }
  async function preview() {
    if (!form.reportValidity()) return;
    const obj = structuredClone(collect()),
      changes = {},
      dir = content({ id: obj.id || "branding" });
    if (
      lecture &&
      files.pdf?.length &&
      (await files.pdf[0].slice(0, 5).text()) !== "%PDF-"
    )
      throw Error("توقيع PDF غير صالح");
    if (lecture && (!obj.titleAr || !obj.titleEn))
      throw Error("أدخل العنوان باللغتين");
    if (
      lecture &&
      (!obj.category || (!obj.lesson && !obj.pdf && !files.pdf?.length))
    )
      throw Error("اختر القسم وملف PDF");
    if (
      lecture &&
      (!obj.lesson || files.pdf?.length) &&
      (!obj.presented || !obj.residents.length)
    )
      throw Error("أدخل تاريخ التقديم واسم مقيم واحد على الأقل");
    const { inspect, webp } = await import("./pdf");
    toast("تجهيز المعاينة…");
    const put = (kind, blob, ext) => {
      const path = dir + kind + "-" + uid() + "." + ext;
      changes[path] = blob;
      return path.slice(7);
    };
    if (files.pdf?.length) {
      delete obj.lesson;
      const file = files.pdf[0],
        info = await inspect(file);
      Object.assign(obj, {
        pdf: put("lecture", file, "pdf"),
        pages: info.pages,
        version: (old?.version || 0) + 1,
        bytes: file.size,
      });
    }
    for (const key of ["cover", "image", "logo", "favicon"])
      if (files[key]?.length) {
        const bitmap = await createImageBitmap(files[key][0]),
          c = document.createElement("canvas"),
          r = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
        c.width = bitmap.width * r;
        c.height = bitmap.height * r;
        c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
        bitmap.close();
        if (key === "cover" && obj.cover) delete changes["public/" + obj.cover];
        obj[key] = put(key, await webp(c), "webp");
      }
    for (const f of files.attachments || []) {
      const ext = {
        "application/pdf": "pdf",
        "image/png": "png",
        "image/webp": "webp",
        "image/jpeg": "jpg",
      }[f.type];
      if (!ext) throw Error("نوع مرفق غير مدعوم");
      if (ext === "pdf") await inspect(f);
      else (await createImageBitmap(f)).close();
      (obj.attachments ??= []).push(put("attachments/file", f, ext));
    }
    if (lecture) {
      obj.updated = new Date().toISOString();
      obj.created ??= obj.updated;
      changes[dir + "lecture.json"] = obj;
      changes[dir + "summary.json"] = { summary: obj.summary, high: obj.high };
    }
    const next = {
      ...store,
      [k]: settings ? obj : [...store[k].filter((y) => y.id !== obj.id), obj],
    };
    validate(next);
    const image = obj.cover || obj.logo || obj.image,
      blob = changes["public/" + image],
      url = blob ? URL.createObjectURL(blob) : image;
    modal(
      "<h2>" +
        esc(obj.titleAr || obj.name) +
        "</h2>" +
        (lecture
          ? cover(
              obj,
              store.categories.find((c) => c.id === obj.category),
            ) +
            lines(obj.residents.join("، ")) +
            lines(obj.supervisor) +
            lines(obj.presented)
          : pic(url)) +
        lines(obj.titleEn || obj.welcome) +
        lines(obj.description || obj.options || obj.summary) +
        lines(obj.goals) +
        lines(obj.high) +
        lines(obj.scenario) +
        lines(obj.stages) +
        lines(obj.back) +
        lines(obj.explanation) +
        (obj.attachments?.length
          ? lines("المرفقات • " + obj.attachments.length)
          : "") +
        lines(obj.pages ? obj.pages + " صفحة" : "") +
        btn("رجوع", close) +
        btn(
          "نشر",
          async () => {
            await publish(next, changes, [k]);
            if (usePR) return;
            const key = "draft-" + gh.base + gh.branch;
            const d = await get(key);
            if (d?.k === k && d.obj.id === obj.id) await del(key);
          },
          "primary",
        ),
    );
    if (blob)
      $("dialog").addEventListener("close", () => URL.revokeObjectURL(url), {
        once: true,
      });
  }
}
async function publish(next, changes, changed) {
  if (busy) throw Error("توجد عملية نشر قيد التنفيذ");
  if (storeHead !== gh.sha) throw Error("أعد تحميل الفهرس قبل المتابعة");
  const version = { id: uid(), updated: new Date().toISOString() };
  next = validate({ ...next, version });
  for (const k of [...changed, "version"]) changes[data(k)] = next[k];
  const lookup = new Set(gh.files.map((f) => f.path));
  let total = gh.files
    .filter((f) => !(f.path in changes))
    .reduce((s, f) => s + f.size, 12000000);
  for (const [path, value] of Object.entries(changes)) {
    if (!allowed(path)) throw Error("Invalid path");
    if (value === null) lookup.delete(path);
    else {
      lookup.add(path);
      total +=
        value instanceof Blob
          ? value.size
          : new Blob([JSON.stringify(value, null, 2)]).size;
    }
  }
  if (total >= 1e9) throw Error("تجاوز حد الموقع");
  for (const l of next.lectures)
    if (!lookup.has(content(l) + "lecture.json"))
      throw Error("Missing metadata");
  for (const p of paths(next))
    if (!lookup.has("public/" + p) || p.startsWith("demo/"))
      throw Error("Missing: " + p);
  busy = true;
  abort = new AbortController();
  const service = gh;
  modal(
    '<h2>النشر</h2><p id="stage">Preparing</p>' +
      btn("إلغاء قبل التثبيت", () => abort.abort()),
  );
  const stage = $("#stage");
  const panel = $("dialog");
  panel.querySelector(".close").hidden = true;
  panel.oncancel = (e) => {
    e.preventDefault();
    abort.abort();
  };
  try {
    const sha = await service.publish(
      changes,
      (s) => {
        stage.textContent = s;
        if (s === "Committing") stage.nextElementSibling.hidden = true;
      },
      abort.signal,
      usePR,
    );
    if (usePR) {
      const head = "surgora-" + sha.slice(0, 12);
      stage.textContent = "Branch: " + head;
      let result;
      try {
        result = await service.api("pulls", "POST", {
          title: "Surgical Education Hub • Review content",
          head,
          base: service.branch,
        });
      } catch {
        throw Error(
          "تم إنشاء الفرع " + head + " ولم يتأكد إنشاء الطلب. راجع GitHub.",
        );
      }
      pending =
        '<a target="_blank" rel="noopener" href="' +
        esc(result.html_url) +
        '">طلب مراجعة • النشر ينتظر الدمج</a>';
      close();
      dashboard();
      return;
    }
    const url =
      service.base.replace("api.github.com/repos", "github.com") +
      "/commit/" +
      sha;
    pending =
      '<a href="' +
      esc(url) +
      '" target="_blank" rel="noopener">Commit · ' +
      esc(sha.slice(0, 8)) +
      '</a> <span id="deploy">بانتظار التحقق من Pages</span>';
    store = next;
    storeHead = sha;
    close();
    dashboard();
    monitor(service, sha, version.id);
    try {
      await service.refresh();
      if (service.sha !== sha) {
        toast("حدث تعديل آخر. أعد تحميل الفهرس");
        return;
      }
      if (service === gh && $("#manage")) dashboard();
    } catch {
      toast("تم التثبيت. أعد الاتصال لتحديث الفهرس");
    }
  } catch (e) {
    stage.textContent =
      e.message + " • احتفظ بالمسودة وأعد الاتصال عند التعارض";
    throw e;
  } finally {
    panel.oncancel = null;
    if (panel.open && panel.querySelector(".close"))
      panel.querySelector(".close").hidden = false;
    busy = false;
  }
}
async function monitor(service, sha, id) {
  for (let i = 0; i < 36 && gh === service; i++) {
    await new Promise((r) => setTimeout(r, 10000));
    if (gh !== service || gh.sha !== sha) return;
    let status = "Deploying…";
    try {
      const v = await (
        await fetch("./data/version.json?v=" + id, { cache: "no-store" })
      ).json();
      if (v.id === id) {
        status = "Published ✓";
        if (service === gh && $("#manage")) {
          Object.assign(db, structuredClone(store));
          db.categories = db.categories.filter((c) => !c.hidden);
          db.lectures = db.lectures.filter(
            (l) => !l.hidden && db.categories.some((c) => c.id === l.category),
          );
          dashboard();
        }
      }
    } catch {}
    if (!status.includes("✓") && i % 3 === 0)
      try {
        const r = (await service.api("actions/runs?head_sha=" + sha))
          .workflow_runs[0];
        if (r) status += " " + (r.conclusion || r.status);
      } catch {}
    if ($("#deploy")) $("#deploy").textContent = status;
    if (status.includes("✓")) {
      pending = pending.replace("بانتظار التحقق من Pages", status);
      return;
    }
  }
  if ($("#deploy")) $("#deploy").textContent = "لم يُؤكَّد النشر. راجع Actions.";
}
function bulk() {
  const template = [
    {
      titleAr: "سؤال",
      titleEn: "Question",
      options: "A|B",
      correct: "1",
      explanation: "شرح",
      lecture: "",
      category: "",
    },
  ];
  modal(
    "<h2>استيراد الأسئلة</h2><p>افصل الخيارات بالرمز | والإجابات بفاصلة. يبدأ الترقيم من 1.</p>" +
      btn("نموذج JSON", () => download(template, "questions.json")) +
      '<input id="batch" type="file" accept=".csv,.xlsx,.json">',
  );
  $("#batch").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (file.size > 5e6) throw Error("5 MB max");
      let rows;
      if (/xlsx$/i.test(file.name)) {
        const { readSheet } = await import("read-excel-file/browser");
        const [keys, ...values] = await readSheet(file);
        rows = values.map((r) =>
          Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ""])),
        );
      } else if (/csv$/i.test(file.name)) {
        const { default: p } = await import("papaparse");
        rows = p.parse(await file.text(), {
          header: true,
          skipEmptyLines: true,
        }).data;
      } else rows = JSON.parse(await file.text());
      const questions = rows.map((r) => ({
        ...r,
        options: String(r.options || "").replaceAll("|", "\n"),
        correct: String(r.correct || ""),
        id: uid(),
      }));
      const next = validate({
        ...store,
        questions: [...store.questions, ...questions],
      });
      modal(
        lines(questions.map((x) => x.titleAr).join("\n")) +
          btn(
            "نشر " + questions.length,
            () => publish(next, {}, ["questions"]),
            "primary",
          ),
      );
    } catch (e) {
      fail(e);
    }
  };
}
