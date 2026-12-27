(() => {
  const send = (data) => parent.postMessage({ hub: true, ...data }, "*");
  let wait,
    started = false,
    zoom = 1;
  function report() {
    if (started)
      send({
        percent:
          (100 * window.scrollY) /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
        top: window.scrollY,
        topic: window.currentTopic || "",
        zoom,
      });
  }
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(wait);
      wait = setTimeout(report, 140);
    },
    { passive: true },
  );
  document.addEventListener("click", () => setTimeout(report, 100));
  document.addEventListener("pointerdown", () => send({ reveal: true }), {
    passive: true,
  });
  function path(node) {
    let result = [];
    while (node && node !== document.body) {
      result.unshift(
        Array.prototype.indexOf.call(node.parentNode.childNodes, node),
      );
      node = node.parentNode;
    }
    return result;
  }
  function find(p) {
    return p.reduce((x, i) => x?.childNodes[i], document.body);
  }
  const marks = new Map();
  function mark(m) {
    try {
      const r = document.createRange();
      r.setStart(find(m.a), m.b);
      r.setEnd(find(m.c), m.d);
      if (r.toString() !== m.text || !/^#[0-9a-f]{6}$/i.test(m.color)) return;
      if (window.CSS?.highlights) {
        if (!marks.has(m.color)) {
          const name = "h" + m.color.slice(1),
            style = document.createElement("style");
          style.textContent =
            "::highlight(" +
            name +
            "){background-color:" +
            m.color +
            "99;color:#14262e}";
          document.head.append(style);
          const h = new Highlight();
          marks.set(m.color, h);
          CSS.highlights.set(name, h);
        }
        marks.get(m.color).add(r);
      } else {
        const span = document.createElement("mark");
        span.style.backgroundColor = m.color;
        r.surroundContents(span);
      }
    } catch {}
  }
  let selected;
  document.addEventListener("selectionchange", () => {
    const s = getSelection();
    if (s.rangeCount && s.toString().trim())
      selected = s.getRangeAt(0).cloneRange();
  });
  addEventListener("message", (e) => {
    if (e.source !== parent || !e.data?.hub) return;
    const data = e.data;
    if (data.type === "restore") {
      window.hubStill = data.still;
      const pos = data.pos;
      if (
        pos.topic &&
        typeof showTab === "function" &&
        document.getElementById("p-" + pos.topic)
      )
        showTab(pos.topic, true);
      zoom = Math.min(2.5, Math.max(0.6, Number(pos.zoom) || 1));
      document.body.style.zoom = zoom;
      const restore = () => window.scrollTo(0, Number(pos.top) || 0);
      restore();
      setTimeout(() => {
        restore();
        (pos.marks || []).forEach(mark);
        started = true;
        report();
      }, 450);
    } else if (data.type === "zoom") {
      zoom = Math.min(2.5, Math.max(0.6, zoom + data.delta));
      document.body.style.zoom = zoom;
      report();
    } else if (data.type === "search") {
      if (!window.find(data.query, false, false, true, false, false, false))
        send({ missing: true });
    } else if (data.type === "highlight") {
      const r = selected;
      if (!r || !r.toString().trim()) return send({ select: true });
      const m = {
        a: path(r.startContainer),
        b: r.startOffset,
        c: path(r.endContainer),
        d: r.endOffset,
        color: data.color,
        text: r.toString(),
      };
      mark(m);
      send({ mark: m });
      getSelection().removeAllRanges();
      selected = null;
    } else if (data.type === "clear") {
      CSS.highlights?.clear();
      document
        .querySelectorAll("mark")
        .forEach((x) => x.replaceWith(...x.childNodes));
      selected = null;
    }
  });
  window.addEventListener("load", () => send({ ready: true }));
})();
// Keep internal chapter links inside the lecture in both file and web modes.
document.addEventListener("click", (event) => {
  const a = event.target.closest('a[href^="#"]');
  if (!a) return;
  event.preventDefault();
  const target = document.getElementById(a.getAttribute("href").slice(1));
  if (target)
    target.scrollIntoView({
      block: "start",
      behavior:
        window.matchMedia("(prefers-reduced-motion:reduce)").matches ||
        window.hubStill
          ? "instant"
          : "smooth",
    });
});
