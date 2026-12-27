import {
  $,
  uid,
  esc,
  title,
  option,
  btn,
  modal,
  close,
  toast,
  fail,
  lines,
} from "./ui";
import { authors, residents, clean, normalize } from "./catalog";
import { cover } from "./identity";
import { validate } from "./schema";

export function uploadQueue(store, publish, back) {
  const items = new Map();
  $("main").innerHTML =
    `<div dir="rtl">${btn("رجوع", back)}<h1>رفع عدة محاضرات</h1>
 <div class="box"><p>اختر ملفات PDF. راجع العناوين وأسماء المقيمين وتاريخ التقديم لكل ملف قبل نشر الدفعة في تعديل واحد. الحد لكل ملف 20 MiB.</p>
 <label class="drop">إضافة ملفات<input id="many" type="file" accept="application/pdf,.pdf" multiple></label>
 <div class="grid"><label>القسم المشترك<select id="group">${options()}</select></label><label>تاريخ مشترك<input id="date" type="date"></label><label>مقيمون مشتركون<input id="common" list="authors" placeholder="افصل الأسماء بفاصلة"></label></div>
 ${btn("تعبئة الحقول الفارغة", apply)}
 <p>لا تُرسل الملفات عند المعاينة. لا تنشر أي بيانات تعريفية للمرضى أو مواد خاصة.</p></div>
 <datalist id="authors">${residents(store.lectures.flatMap(authors))
   .map((n) => option(n, esc(n)))
   .join("")}</datalist>
 <form id="queue"></form><div id="error" role="alert"></div><div class="row sticky"><b id="size"></b>${btn("مراجعة الدفعة", review, "primary")}</div></div>`;
  function options() {
    return (
      option("", "اختر القسم") +
      store.categories.map((c) => option(c.id, title(c))).join("")
    );
  }
  function summary() {
    $("#size").textContent =
      items.size +
      " ملفات · " +
      (
        [...items.values()].reduce((s, x) => s + x.file.size, 0) / 1048576
      ).toFixed(1) +
      " MiB";
  }
  function apply() {
    for (const { row } of items.values()) {
      const field = (n) => row.querySelector('[name="' + n + '"]');
      field("category").value ||= $("#group").value;
      field("presented").value ||= $("#date").value;
      field("names").value ||= $("#common").value;
    }
  }
  $("#many").onchange = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    const errors = [];
    for (const file of files) {
      if (
        !file.size ||
        file.size > 20971520 ||
        (await file.slice(0, 5).text()) !== "%PDF-"
      ) {
        errors.push(file.name + " • تحقق من صيغة PDF والحجم");
        continue;
      }
      if (
        [...items.values()].some(
          (x) => x.file.name === file.name && x.file.size === file.size,
        )
      ) {
        errors.push(file.name + " • مكرر في الدفعة");
        continue;
      }
      const id = uid(),
        row = document.createElement("fieldset"),
        name = file.name
          .replace(/\.pdf$/i, "")
          .replaceAll("_", " ")
          .trim();
      row.className = "box";
      row.innerHTML = `<legend dir="auto">${esc(file.name)}</legend><div class="grid">
 <label>English title<input name="titleEn" dir="ltr" required value="${/[a-z]/i.test(name) ? esc(name) : ""}"></label>
 <label>العنوان العربي<input name="titleAr" required value="${/[ء-ي]/.test(name) ? esc(name) : ""}"></label>
 <label>القسم<select required name="category">${options()}</select></label>
 <label>تاريخ التقديم<input name="presented" type="date" required></label>
 <label>المقيمون<input name="names" required list="authors" placeholder="افصل الأسماء بفاصلة"></label>
 <label>المشرف (اختياري)<input name="supervisor"></label>
 <label><input name="featured" type="checkbox">مميزة</label></div>
 ${btn(
   "إزالة من الدفعة",
   () => {
     items.delete(id);
     row.remove();
     summary();
   },
   "danger",
 )}`;
      $("#queue").append(row);
      items.set(id, { row, file });
    }
    $("#error").textContent = errors.join(" • ");
    apply();
    summary();
  };
  async function review(button) {
    if (!items.size) return toast("اختر ملفات أولًا");
    if (!$("#queue").reportValidity()) return;
    button.disabled = true;
    const error = $("#error");
    error.textContent = "";
    try {
      const { inspect } = await import("./pdf");
      const changes = {},
        records = [],
        existing = new Set(
          store.lectures.map((x) => normalize(x.titleEn) + "/" + x.presented),
        );
      for (const [id, { row, file }] of items) {
        error.textContent = "جارٍ فحص " + file.name;
        const obj = { id };
        for (const input of row.querySelectorAll("[name]"))
          obj[input.name] =
            input.type === "checkbox" ? input.checked : clean(input.value);
        obj.residents = residents(obj.names.split(/[,،;؛]/));
        delete obj.names;
        if (!obj.residents.length || !obj.titleEn || !obj.titleAr)
          throw Error(file.name + " • بيانات ناقصة");
        const key = normalize(obj.titleEn) + "/" + obj.presented;
        if (existing.has(key))
          throw Error(file.name + " • عنوان وتاريخ مكرران، راجع السجل أولًا");
        existing.add(key);
        const dir = "content/lectures/" + id + "/",
          now = new Date().toISOString();
        const { pages } = await inspect(file);
        Object.assign(obj, {
          created: now,
          updated: now,
          pages,
          bytes: file.size,
          pdf: dir + "lecture.pdf",
          version: 1,
          download: false,
        });
        changes["public/" + obj.pdf] = file;
        changes["public/" + dir + "lecture.json"] = obj;
        records.push(obj);
      }
      const next = validate({
        ...store,
        lectures: [...store.lectures, ...records],
      });
      error.textContent = "";
      modal(
        "<h2>تأكيد نشر الدفعة</h2>" +
          records
            .map(
              (l) =>
                '<div class="box">' +
                cover(
                  l,
                  store.categories.find((c) => c.id === l.category),
                ) +
                lines(l.residents.join("، ")) +
                lines(l.supervisor) +
                lines(
                  title(store.categories.find((c) => c.id === l.category)) +
                    " · " +
                    l.presented +
                    " · " +
                    l.pages +
                    " صفحة",
                ) +
                "</div>",
            )
            .join("") +
          btn("رجوع", close) +
          btn(
            "نشر الدفعة (" + records.length + ")",
            () => publish(next, changes, ["lectures"]),
            "primary",
          ),
      );
    } catch (e) {
      error.textContent += " • " + e.message;
      fail(e);
    } finally {
      button.disabled = false;
    }
  }
  summary();
}
