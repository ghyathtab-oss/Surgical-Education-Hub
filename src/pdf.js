import { info } from "./identity";
import {
  getDocument,
  GlobalWorkerOptions,
  TextLayer,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import {
  $,
  btn,
  link,
  t,
  u,
  save,
  note,
  notes,
  report,
  toast,
  fail,
  day,
} from "./ui";
GlobalWorkerOptions.workerSrc = worker;
const open = (src) =>
  getDocument({
    ...(typeof src === "string" ? { url: src } : { data: src }),
    isEvalSupported: false,
    useSystemFonts: true,
    standardFontDataUrl: new URL(
      "./pdf-assets/standard_fonts/",
      document.baseURI,
    ).href,
    cMapUrl: new URL("./pdf-assets/cmaps/", document.baseURI).href,
    cMapPacked: true,
    wasmUrl: new URL("./pdf-assets/wasm/", document.baseURI).href,
  }).promise;
export async function paint(page, width, canvas, angle = 0) {
  const rotation = (page.rotate + angle) % 360;
  const viewport = page.getViewport({
    scale: width / page.getViewport({ scale: 1, rotation }).width,
    rotation,
  });
  const ratio = Math.min(
    2,
    devicePixelRatio,
    Math.sqrt(10000000 / (viewport.width * viewport.height)),
  );
  canvas.width = viewport.width * ratio;
  canvas.height = viewport.height * ratio;
  canvas.style.width = viewport.width + "px";
  await page.render({ canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0] })
    .promise;
  return viewport;
}
export const webp = (c) =>
  new Promise((resolve, reject) =>
    c.toBlob(
      (b) =>
        b && b.type === "image/webp"
          ? resolve(b)
          : reject(Error("WebP unsupported")),
      "image/webp",
      0.84,
    ),
  );
export async function inspect(file) {
  const doc = await open(await file.arrayBuffer()),
    canvas = document.createElement("canvas");
  try {
    await paint(await doc.getPage(1), 480, canvas);
    return { pages: doc.numPages };
  } finally {
    doc.destroy();
  }
}
let dispose;
export function stop() {
  dispose?.();
  dispose = null;
}
export async function reader(l, start) {
  const root = $("main");
  let page = +start || report(l.id).page || 1,
    angle = 0,
    zoom = 1,
    fit = false,
    continuous = false,
    dead = false,
    observer,
    doc,
    selection,
    active = Date.now();
  const pos = (u.progress[l.id] ??= {});
  if (pos.version && pos.version !== l.version) {
    toast(
      t(
        "تم تحديث الملف. الملاحظات السابقة مرتبطة بالإصدار القديم.",
        "New PDF version. Prior annotations remain in notes.",
      ),
    );
    page = 1;
    pos.done = false;
  }
  const activity = () => (active = Date.now());
  const timer = setInterval(() => {
    if (
      !document.hidden &&
      document.hasFocus() &&
      Date.now() - active < 90000
    ) {
      u.sessions[day()] = (u.sessions[day()] || 0) + 10;
      save();
    }
  }, 10000);
  for (const ev of ["pointerdown", "keydown", "wheel", "touchmove"])
    window.addEventListener(ev, activity);
  dispose = () => {
    dead = true;
    clearInterval(timer);
    observer?.disconnect();
    doc?.destroy();
    for (const ev of ["pointerdown", "keydown", "wheel", "touchmove"])
      window.removeEventListener(ev, activity);
    document.body.classList.remove("focus");
  };
  root.innerHTML = `<div id="reader">${info(l)}<div class="row tools">${btn(
    t("رجوع", "Back"),
    () => {
      if (history.state?.hubFrom) history.back();
      else location.hash = "/home";
    },
  )}${btn("−", () => {
    zoom = Math.max(0.4, zoom - 0.2);
    show();
  })}${btn("+", () => {
    zoom += 0.2;
    show();
  })}${btn(t("العرض", "Width"), () => {
    fit = false;
    zoom = 1;
    show();
  })}${btn(t("ملاءمة", "Fit"), () => {
    fit = true;
    zoom = 1;
    show();
  })}${btn("↻", () => {
    angle = (angle + 90) % 360;
    show();
  })}${btn(t("مستمر / مفرد", "Scroll / Single"), () => {
    continuous = !continuous;
    show();
  })}${btn(t("تركيز", "Focus"), () => {
    document.body.classList.toggle("focus");
    show();
  })}${document.fullscreenEnabled ? btn("⛶", () => (document.fullscreenElement ? document.exitFullscreen() : $("#reader").requestFullscreen())) : ""}
${btn(t("بحث", "Search"), async () => {
  let q = prompt("PDF");
  if (!q) return;
  for (let i = 1; i <= doc.numPages; i++) {
    let p = await doc.getPage(((page + i - 1) % doc.numPages) + 1);
    if (
      (await p.getTextContent()).items
        .map((x) => x.str)
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase())
    )
      return show(p.pageNumber);
  }
  toast(
    t(
      "لم يوجد النص. الصور الممسوحة لا تدعم البحث أو التحديد.",
      "No match. Scans require OCR.",
    ),
  );
})}
${btn(t("مصغرات", "Pages"), thumbs)}${btn(t("ملاحظاتي", "Notes"), () => {
    const n = $("#side");
    n.hidden = !n.hidden;
    n.innerHTML = notes(l.id);
    show();
  })}
</div>
<div id="work"><div id="thumbs" hidden></div><div id="paper">…</div><div id="side" hidden></div></div>
<div class="row tools">${btn("−1", () => show(page - 1))}<input id="num" type="number" min="1" max="${l.pages}" value="${page}"> / ${l.pages} ${btn("+1", () => show(page + 1))}${btn(t("ملاحظة", "Note"), () => add())}${btn("⚑", () => add("Bookmark"))}<input type="color" value="#ffda32" id="ink" aria-label="Color">${btn(
    t("تظليل", "Highlight"),
    () => {
      if (!selection)
        return toast(
          t(
            "حدد نصًا أولًا. الصور لا تدعم التحديد.",
            "Select text first. Scans lack text.",
          ),
        );
      note(
        l,
        selection.p,
        selection.text,
        selection.rects,
        $("#ink").value,
        angle,
      );
      selection = null;
      show();
    },
  )}${btn(t("نسخ الرابط", "Copy link"), () => navigator.clipboard.writeText(location.href.split("#")[0] + "#/read/" + l.id + "/" + page).then(() => toast("✓")))}</div></div>`;
  const paper = $("#paper");
  const meter = document.createElement("progress");
  meter.max = l.pages;
  meter.value = page;
  meter.setAttribute("aria-label", t("تقدّم القراءة", "Reading progress"));
  $("#work").before(meter);
  $(".tools").insertAdjacentHTML(
    "beforeend",
    btn(
      t("عكس الألوان", "Invert colours"),
      (b) => b.setAttribute("aria-pressed", paper.classList.toggle("invert")),
      "invert-control",
    ),
  );
  let lastWidth = paper.clientWidth;
  const resize = new ResizeObserver(() => {
    if (lastWidth !== paper.clientWidth) {
      lastWidth = paper.clientWidth;
      show();
    }
  });
  resize.observe(paper);
  const oldDispose = dispose;
  dispose = () => {
    resize.disconnect();
    oldDispose();
  };
  function add(text) {
    note(l, page, text);
    $("#side").innerHTML = notes(l.id);
  }
  paper.onpointerup = () =>
    setTimeout(() => {
      const s = getSelection(),
        el = s.anchorNode?.parentElement?.closest(".sheet");
      if (!el || !s.toString()) return;
      const b = el.getBoundingClientRect();
      selection = {
        p: +el.dataset.p,
        text: s.toString(),
        rects: [...s.getRangeAt(0).getClientRects()].map((r) => [
          (r.left - b.left) / b.width,
          (r.top - b.top) / b.height,
          r.width / b.width,
          r.height / b.height,
        ]),
      };
    }, 30);
  $("#num").onchange = (e) => show(+e.target.value);
  try {
    doc = await open(l.pdf);
  } catch (e) {
    if (!dead)
      paper.textContent = t(
        "تعذر فتح الملف. تحقق من الاتصال أو النسخة المحفوظة.",
        "Cannot open file. Check the connection or saved copy.",
      );
    throw e;
  }
  if (dead) return doc.destroy();
  function record(n) {
    if (start)
      history.replaceState(history.state, "", "#/read/" + l.id + "/" + n);
    page = n;
    meter.value = n;
    $("#num").value = n;
    Object.assign(pos, { page, version: l.version, time: Date.now() });
    save();
  }
  async function draw(el, width) {
    if (el.childNodes.length) return;
    const n = +el.dataset.p,
      c = document.createElement("canvas"),
      rot = angle;
    el.append(c);
    const p = await doc.getPage(n);
    if (!c.isConnected) return;
    if (fit) {
      let v = p.getViewport({ rotation: (p.rotate + rot) % 360, scale: 1 });
      width = Math.min(
        width,
        (((paper.clientHeight - 24) * v.width) / v.height) * zoom,
      );
    }
    const v = await paint(p, width, c, rot);
    if (!c.isConnected) return;
    el.style.height = v.height + "px";
    el.style.width = v.width + "px";
    const layer = document.createElement("div");
    layer.className = "textLayer";
    layer.style.setProperty("--scale-factor", v.scale);
    layer.style.setProperty("--total-scale-factor", v.scale);
    el.append(layer);
    await new TextLayer({
      container: layer,
      viewport: v,
      textContentSource: await p.getTextContent(),
    }).render();
    for (const a of u.notes.filter(
      (a) =>
        a.lecture === l.id &&
        a.page === n &&
        a.version === l.version &&
        a.rotation === rot &&
        /^#[0-9a-f]{6}$/i.test(a.color),
    ))
      for (const [x, y, w, h] of a.rects) {
        const mark = document.createElement("div");
        Object.assign(mark.style, {
          position: "absolute",
          pointerEvents: "none",
          left: x * 100 + "%",
          top: y * 100 + "%",
          width: w * 100 + "%",
          height: h * 100 + "%",
          background: a.color,
          opacity: 0.38,
        });
        el.append(mark);
      }
  }
  function show(n = page) {
    if (!doc || dead) return;
    observer?.disconnect();
    record(Math.min(doc.numPages, Math.max(1, Math.floor(n) || 1)));
    const w = Math.max(120, paper.clientWidth - 26) * zoom;
    paper.innerHTML = Array.from(
      { length: continuous ? doc.numPages : 1 },
      (_, i) =>
        `<div class="sheet" data-p="${continuous ? i + 1 : page}" style="width:${w}px;height:${w * 1.35}px"></div>`,
    ).join("");
    paper.scrollTop = continuous ? (page - 1) * (w * 1.35 + 12) : 0;
    observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting)
            draw(target, w).catch((e) => {
              if (!dead) fail(e);
            });
          else target.replaceChildren();
        }
      },
      { root: paper, rootMargin: "300px" },
    );
    for (const el of paper.children) observer.observe(el);
    paper.onscroll = () => {
      if (continuous) {
        const el = [...paper.children].find(
          (e) =>
            e.getBoundingClientRect().bottom >
            paper.getBoundingClientRect().top + 60,
        );
        if (el && +el.dataset.p !== page) record(+el.dataset.p);
      }
    };
  }
  function thumbs() {
    const box = $("#thumbs");
    box.hidden = !box.hidden;
    show();
    if (box.hidden || box.childNodes.length) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach(async (e) => {
          if (!e.isIntersecting || dead) return;
          io.unobserve(e.target);
          const c = document.createElement("canvas");
          e.target.append(c);
          await paint(await doc.getPage(+e.target.dataset.p), 80, c);
        }),
      { root: box },
    );
    for (let i = 1; i <= doc.numPages; i++) {
      const b = document.createElement("button");
      b.dataset.p = i;
      b.textContent = i;
      b.onclick = () => show(i);
      box.append(b);
      io.observe(b);
    }
  }
  show();
}
