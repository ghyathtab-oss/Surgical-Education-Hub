import { $, t, btn } from "./ui";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const still = () => localStorage.hubMotion === "off" || reduced.matches;
function sync() {
  document.documentElement.classList.toggle("still", still());
}
sync();
reduced.addEventListener("change", sync);
export const motionControl = () =>
  btn(
    localStorage.hubMotion === "off"
      ? t("تشغيل الحركات", "Enable animations")
      : t("إيقاف الحركات", "Disable animations"),
    () => {
      localStorage.hubMotion = localStorage.hubMotion === "off" ? "on" : "off";
      sync();
      location.reload();
    },
    "",
    "Activity",
  );
let source, returnPath, offset, railX, transition, screenY;
document.addEventListener(
  "click",
  (e) => {
    const a = e.target.closest("a[href^='#/read/']");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    source = {
      href: a.hash,
      kind: a.classList.contains("jacket")
        ? "jacket"
        : a.classList.contains("resume")
          ? "resume"
          : "entry",
    };
    screenY = a.getBoundingClientRect().top;
    returnPath = location.hash || "#/home";
    offset = scrollY;
    railX = $("#rail")?.scrollLeft || 0;
  },
  true,
);
export function change(run, back = false) {
  if (!document.startViewTransition || still()) return run();
  transition?.skipTransition();
  document.documentElement.classList.toggle("reverse", back);
  transition = document.startViewTransition(run);
  return transition.updateCallbackDone;
}
export async function navigate(render, from) {
  const dest = location.hash || "#/home",
    back = from === "read" && dest === returnPath;
  const find = () =>
    source &&
    Array.from(document.querySelectorAll("a." + source.kind)).find(
      (a) => a.hash === source.href,
    );
  const el = back ? $("#reader") : source?.href === dest ? find() : null;
  if (el) el.style.viewTransitionName = "volume";
  await change(
    async () => {
      await render();
      if (back) {
        if ($("#rail")) $("#rail").scrollLeft = railX;
        const prev = find();
        window.scrollTo(
          0,
          prev ? prev.getBoundingClientRect().top + scrollY - screenY : offset,
        );
      }
      const next = back ? find() : $("#reader");
      if (el && next) next.style.viewTransitionName = "volume";
      if (back && next)
        requestAnimationFrame(() => {
          if (next.isConnected)
            window.scrollBy(0, next.getBoundingClientRect().top - screenY);
        });
    },
    back || dest === "#/home",
  );
}
export function polish(v) {
  const rail = v.querySelector("#rail"),
    mast = v.querySelector(".mast");
  if (!rail) return;
  let x,
    left,
    drag = false;
  rail.onpointerdown = (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    x = e.clientX;
    left = rail.scrollLeft;
    drag = false;
  };
  rail.ondragstart = (e) => e.preventDefault();
  rail.onpointermove = (e) => {
    if (x == null || !(e.buttons & 1) || Math.abs(x - e.clientX) < 6) return;
    rail.setPointerCapture(e.pointerId);
    drag = true;
    rail.style.scrollSnapType = "none";
    rail.scrollLeft = left + x - e.clientX;
  };
  rail.onpointercancel = rail.onpointerup = () => {
    x = null;
    rail.style.scrollSnapType = "";
    setTimeout(() => (drag = false), 50);
  };
  rail.addEventListener(
    "click",
    (e) => {
      if (drag) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  mast.onpointermove = (e) => {
    if (still() || e.pointerType !== "mouse") return;
    const rect = mast.getBoundingClientRect(),
      p = (e.clientX - rect.x) / rect.width;
    mast.style.setProperty("--light", p * 100 + "%");
    mast.style.setProperty("--dx", (p - 0.5) * 12 + "px");
  };
}
