import { $, btn, link, fail, t, toast, u, save, esc } from "./ui";
import { info } from "./identity";
let dispose;
export function stopLesson() {
  dispose?.();
  dispose = null;
}
export function lesson(l) {
  const pos = (u.progress[l.id] ??= {});
  if (pos.version && pos.version !== l.version) {
    delete pos.top;
    delete pos.marks;
    delete pos.topic;
  }
  pos.time = Date.now();
  pos.version = l.version;
  save();
  function post(type, extra = {}) {
    $("#lesson").contentWindow.postMessage({ hub: true, type, ...extra }, "*");
  }
  let fold;
  function reveal() {
    const r = $("#reader");
    if (!r) return;
    clearTimeout(fold);
    r.classList.remove("folded");
    if (r.classList.contains("quiet"))
      fold = setTimeout(() => {
        if (!r.querySelector(".tools:hover,.tools:focus-within"))
          r.classList.add("folded");
      }, 3100);
  }
  function quiet(b) {
    const on = $("#reader").classList.toggle("quiet");
    document.body.classList.toggle("focus", on);
    b.setAttribute("aria-pressed", String(on));
    b.textContent = on ? t("إنهاء التركيز", "Exit focus") : t("تركيز", "Focus");
    b.blur();
    reveal();
  }
  function search() {
    const query = prompt(
      t("ابحث في الجزء المفتوح", "Search the current section"),
    );
    if (query) post("search", { query });
  }
  $("main").innerHTML = `<div id="reader">${info(l)}<div class="row tools">
 ${btn(t("رجوع", "Back"), () => {
   if (history.state?.hubFrom) history.back();
   else location.hash = "/home";
 })}
 ${btn(t("تركيز", "Focus"), quiet, "focus-toggle", "BookOpen")}
 ${btn("−", () => post("zoom", { delta: -0.1 }))}${btn("+", () => post("zoom", { delta: 0.1 }))}
 ${btn(t("بحث", "Search"), search, "", "Search")}
 ${btn(t("ملء الشاشة", "Full screen"), async () => {
   try {
     if (document.fullscreenElement) await document.exitFullscreen();
     else if (document.fullscreenEnabled)
       await $("#reader").requestFullscreen();
     else document.body.classList.toggle("focus");
   } catch {
     document.body.classList.toggle("focus");
   }
 })}
 <input type="color" id="ink" value="#ffda32" aria-label="Color">
 ${btn(t("تظليل", "Highlight"), () => post("highlight", { color: $("#ink").value }))}
 ${btn(t("مسح التظليل", "Clear highlights"), () => {
   if (
     confirm(
       t("حذف تحديدات هذه المحاضرة؟", "Delete this lecture’s highlights?"),
     )
   ) {
     pos.marks = [];
     save();
     post("clear");
   }
 })}
 ${btn(t("ألوان الأصل", "Original colours"), (b) => b.setAttribute("aria-pressed", frame.classList.toggle("natural")), "original")}
 </div>${btn(t("الأدوات", "Tools"), reveal, "wake", "Settings")}<progress max="100" value="0" aria-label="${t("موضع القراءة", "Section progress")}"></progress><iframe id="lesson" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" title="${esc(l.titleEn)}"></iframe></div>`;
  const frame = $("#lesson");
  $(".tools").onpointerleave = reveal;
  $(".tools").onpointerenter = () => clearTimeout(fold);
  $(".tools").onfocusout = reveal;
  function receive(e) {
    if (e.source !== frame.contentWindow || !e.data?.hub || e.origin !== "null")
      return;
    const d = e.data;
    if (d.ready)
      post("restore", {
        still: document.documentElement.classList.contains("still"),
        pos: {
          topic: pos.topic,
          zoom: pos.zoom,
          top: pos.top,
          marks: pos.marks,
        },
      });
    if (d.missing)
      toast(t("لم يُعثر على النص في الجزء المفتوح", "No match in this section"));
    if (d.select) toast(t("حدد النص أولًا", "Select text first"));
    if (d.reveal) reveal();
    if (Number.isFinite(d.percent)) {
      const meter = $("#reader progress");
      meter.value = Math.min(100, Math.max(0, d.percent));
      meter.title = Math.round(meter.value) + "%";
      pos.percent = meter.value;
      if (
        d.top > pos.top + 24 &&
        $("#reader.quiet") &&
        !$(".tools:focus-within")
      )
        $("#reader").classList.add("folded");
      if (d.top < pos.top - 36) reveal();
    }
    if (Number.isFinite(d.top)) {
      Object.assign(pos, {
        top: d.top,
        topic: String(d.topic || ""),
        zoom: d.zoom,
      });
      save();
    }
    if (d.mark && typeof d.mark.text === "string") {
      (pos.marks ??= []).push(d.mark);
      save();
      toast(t("حُفظ التظليل", "Highlight saved"));
    }
  }
  window.addEventListener("message", receive);
  if (window.HubPack) {
    const pack = window.HubPack;
    frame.srcdoc = pack.html[l.id]
      .replaceAll("script-src 'self'", "script-src data:")
      .replaceAll("style-src 'self'", "style-src data:")
      .replace(/(src|href)="\.\/([\w.-]+)"/g, (text, key, file) =>
        Object.hasOwn(pack.resources, file)
          ? key + '="' + pack.resources[file] + '"'
          : text,
      );
  } else frame.src = l.lesson;
  dispose = () => {
    clearTimeout(fold);
    window.removeEventListener("message", receive);
    document.body.classList.remove("focus");
  };
}
