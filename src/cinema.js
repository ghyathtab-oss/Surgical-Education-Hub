import { still } from "./motion";
import { t } from "./ui";
import shapes from "./map-shapes.json";
function branch(x, y, a, len, level) {
  const u = x + len * Math.sin(a),
    v = y - len * Math.cos(a);
  const line = `<path d="M${x} ${y}Q${x + len * 0.26 * Math.sin(a)} ${y - len * 0.59 * Math.cos(a)} ${u} ${v}" stroke-width="${level * level * 0.32 + 0.6}"/>`;
  if (level === 0)
    return (
      line +
      `<g transform="translate(${u} ${v}) rotate(${a * 57})" stroke="none"><path fill="#8daa83" d="M0 0Q-14 -3 -15 -20Q-2 -14 0 0"/><path fill="#c5cf96" d="M0 0Q1 -17 14 -19Q11 -4 0 0"/><ellipse rx="2.7" ry="4.5" fill="#ccaa63"/></g>`
    );
  return (
    line +
    branch(u, v, a * 0.84 - 0.54, len * 0.77, level - 1) +
    branch(u, v, a * 0.81 + 0.61, len * 0.79, level - 1)
  );
}
export function ending() {
  return `<section class="roots"><svg aria-hidden="true" viewBox="-195 -16 390 244"><g stroke="#b99a68" stroke-linecap="round" fill="none">${branch(0, 213, -0.1, 63, 5)}<path d="M-96 218Q-25 215 0 208Q22 214 95 218" /></g></svg>
 <h2>${t("ما نَعُدُّه عاديًّا", "The things we take for granted")}</h2>
 <p>${t("أن نُطفئ الضوء وننام، وأن نعرف أين سيصحو أحبّتنا غدًا. لعلّنا حين نغلق أبوابنا الليلة نتذكّر مَن لا يزال يحمل مفتاحه.", "To turn out the light and know where our loved ones will wake tomorrow. As we close our doors tonight, may we remember those who still carry their keys.")}</p></section>`;
}
export function cinema(root) {
  const stage = root.querySelector(".ps-hero");
  const full = document.createElement("button");
  full.className = "cinema-full";
  full.type = "button";
  function name() {
    full.textContent =
      document.fullscreenElement === stage || stage.classList.contains("wide")
        ? t("عودة", "Exit")
        : t("ملء الشاشة", "Full screen");
  }
  name();
  stage.append(full);
  full.onclick = async () => {
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await stage.requestFullscreen();
      else stage.classList.toggle("wide");
    } catch {
      stage.classList.toggle("wide");
    }
    name();
  };
  const esc = (e) => {
    if (e.key === "Escape") {
      stage.classList.remove("wide");
      name();
    }
  };
  document.addEventListener("keydown", esc);
  document.addEventListener("fullscreenchange", name);
  const observer = new IntersectionObserver(
    (items) =>
      items.forEach((x) => {
        if (x.isIntersecting) {
          x.target.classList.add("risen");
          observer.unobserve(x.target);
        }
      }),
    { threshold: 0.08 },
  );
  root
    .querySelectorAll(".ps-map,.ps-info,.roots,.ps-count")
    .forEach((el) => observer.observe(el));
  let intro, timer;
  const finish = () => {
    intro?.remove();
    root.classList.remove("opening");
    clearTimeout(timer);
  };
  if (!still()) {
    root.classList.add("opening");
    intro = document.createElement("div");
    intro.className = "pulse-intro";
    intro.dir = "ltr";
    intro.innerHTML = `<svg viewBox="-220 0 960 620" fill="none" stroke="#ddbf86" stroke-linejoin="round" stroke-width="4" aria-hidden="true"><path pathLength="1" d="M-220 298H-116q20 -29 38 0h34l26 38 36 -164 36 220 25 -94h65q27 -43 53 0H320"/><path pathLength="1" d="${shapes.outline}"/></svg><button>${t("تخطّي المقدّمة", "Skip intro")}</button>`;
    intro.onclick = finish;
    intro.onkeydown = (e) => {
      if (e.key === "Escape") finish();
    };
    stage.addEventListener("focusin", (e) => {
      if (!intro.contains(e.target)) finish();
    });
    stage.prepend(intro);
    timer = setTimeout(finish, 2750);
  }
  const motion = stage.querySelector("#ps-motion");
  const pause = () => {
    root.classList.toggle("paused", motion.textContent === "▶");
    if (intro) finish();
  };
  motion.addEventListener("click", pause);

  return () => {
    finish();
    observer.disconnect();
    document.removeEventListener("keydown", esc);
    document.removeEventListener("fullscreenchange", name);
  };
}
