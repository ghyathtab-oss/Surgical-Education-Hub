import {
  $,
  db,
  u,
  save,
  day,
  esc,
  btn,
  link,
  lines,
  title,
  t,
  option,
  empty,
  uid,
  toast,
  bar,
  pic,
  rerender,
} from "./ui";
let timer;
export function stopStudy() {
  clearInterval(timer);
}
const render = (h) => ($("#study").innerHTML = h);
const answers = (q) => q.correct.split(",").map(Number).sort().join(",");
const filter = (q, x) =>
  ["category", "lecture", "difficulty"].every((k) => !x[k] || x[k] === q[k]);
export function study(k, id) {
  const list = db[k] || [];
  if (["questions", "wrong", "exams"].includes(k)) {
    const qs = db.questions.filter((q) =>
      k === "wrong" ? u.wrong[q.id] : !id || q.lecture === id,
    );
    const run = (exam = {}, flag = false) => {
      const pool = qs.filter(
        (q) => filter(q, exam) && (!flag || u.flags[q.id]),
      );
      if (!pool.length)
        return toast(t("لا توجد أسئلة مطابقة", "No matching questions"));
      quiz(pool, exam.minutes);
    };
    render(
      lines(
        t(
          "تدريب فقط. الإجابات موجودة في ملفات الموقع العامة.",
          "Practice only. Answers are public.",
        ),
      ) +
        (k === "exams"
          ? list
              .map(
                (x) =>
                  '<article class="box">' +
                  lines(x.description) +
                  btn(title(x), () => run(x), "primary") +
                  "</article>",
              )
              .join("")
          : "") +
        (qs.length
          ? `<div class="box row">${btn(t("ابدأ التدريب", "Practice") + " · " + qs.length, () => run(), "primary")}${btn(t("عشوائي", "Random"), () => quiz([...qs].sort(() => Math.random() - 0.5).slice(0, 10)))}${btn(t("المعلّمة", "Flagged"), () => run({}, true))}
 <select id="cat">${option("", t("كل الأقسام", "All modules"))}${db.categories.map((c) => option(c.id, title(c))).join("")}</select><input id="minutes" type="number" min="0" placeholder="${t("الدقائق", "Minutes")}">${btn(t("اختبار مخصص", "Custom quiz"), () => run({ category: $("#cat").value, minutes: +$("#minutes").value }))}</div>`
          : empty()) +
        u.attempts
          .map(
            (a) =>
              '<div class="box">' +
              esc(a.date) +
              " · " +
              Number(a.score) +
              " / " +
              Number(a.total) +
              "</div>",
          )
          .join(""),
    );
  } else if (k === "flashcards") cards(id);
  else if (k === "planner") planner();
  else
    render(
      list
        .filter((x) => !id || x.lecture === id)
        .map(
          (x) =>
            '<div class="box">' +
            pic(x.image) +
            btn(title(x), () => scenario(x, k), "primary") +
            "</div>",
        )
        .join("") || empty(),
    );
}
function countdown(minutes, done) {
  stopStudy();
  const end = Date.now() + minutes * 60000;
  function tick() {
    const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    if (!$("#clock")) return stopStudy();
    $("#clock").textContent =
      Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
    if (!n) {
      stopStudy();
      done();
    }
  }
  if (minutes > 0) {
    timer = setInterval(tick, 500);
    tick();
  }
}
function quiz(qs, minutes) {
  let n = 0,
    ans = {},
    start = Date.now();
  render('<h2 id="clock"></h2><div id="question"></div>');
  function draw() {
    const q = qs[n],
      many = q.correct.includes(",");
    $("#question").innerHTML =
      `<div class="box">${n + 1} / ${qs.length}${bar(((n + 1) * 100) / qs.length)}<h2>${title(q)}</h2>${pic(q.image)}
 ${q.options
   .split("\n")
   .map((o, i) =>
     btn(
       esc(o),
       () => {
         const a = new Set(ans[q.id] || []);
         if (a.has(i + 1)) a.delete(i + 1);
         else {
           if (!many) a.clear();
           a.add(i + 1);
         }
         ans[q.id] = [...a].sort();
         draw();
       },
       "answer " + (ans[q.id]?.includes(i + 1) ? "primary" : ""),
     ),
   )
   .join("")}
 <div class="row">${btn(
   "⚑",
   () => {
     u.flags[q.id] = !u.flags[q.id];
     save();
     draw();
   },
   u.flags[q.id] ? "primary" : "",
 )}
 ${
   n
     ? btn(t("السابق", "Previous"), () => {
         n--;
         draw();
       })
     : ""
 }${
   n < qs.length - 1
     ? btn(t("التالي", "Next"), () => {
         n++;
         draw();
       })
     : ""
 }
 ${btn(t("إنهاء", "Submit"), finish, "primary")}</div></div><div class="row">${qs
   .map((x, i) =>
     btn(
       i + 1,
       () => {
         n = i;
         draw();
       },
       ans[x.id]?.length ? "active" : "",
     ),
   )
   .join("")}</div>`;
  }
  function finish() {
    stopStudy();
    let score = 0,
      skip = 0,
      groups = {};
    const review = qs
      .map((q) => {
        const a = (ans[q.id] || []).join(","),
          ok = answers(q) === a;
        const g = (groups[q.category || "general"] ??= [0, 0]);
        g[1]++;
        if (ok) {
          score++;
          g[0]++;
        } else if (!a) skip++;
        if (a || !ok) u.wrong[q.id] = !ok;
        return (
          '<div class="box"><b>' +
          (ok ? "✓" : "×") +
          " " +
          title(q) +
          "</b>" +
          lines(
            q.options
              .split("\n")
              .map((x, i) => i + 1 + ". " + x)
              .join("\n"),
          ) +
          lines((a || "—") + " → " + q.correct) +
          lines(q.explanation) +
          lines(q.wrong) +
          lines(q.reference) +
          "</div>"
        );
      })
      .join("");
    const seconds = Math.floor((Date.now() - start) / 1000);
    u.attempts.unshift({ score, total: qs.length, date: day(), ans, seconds });
    save();
    render(
      "<h2>" +
        score +
        " / " +
        qs.length +
        " · " +
        Math.round((score * 100) / qs.length) +
        "% · " +
        seconds +
        "s</h2>" +
        lines(
          t("خطأ", "Wrong") +
            " " +
            (qs.length - score - skip) +
            " · " +
            t("متروك", "Skipped") +
            " " +
            skip,
        ) +
        Object.entries(groups)
          .map(([k, v]) =>
            lines(
              (db.categories.find((c) => c.id === k)?.titleEn || "General") +
                " " +
                v.join("/"),
            ),
          )
          .join("") +
        btn(t("إعادة الاختبار", "Retry"), () => quiz(qs, minutes), "primary") +
        review,
    );
  }
  draw();
  countdown(minutes, finish);
}
export function due(x) {
  return !(u.cards[x.id]?.next > Date.now());
}
function cards(id, mode = "due") {
  const all = [...db.flashcards, ...u.personal].filter(
    (x) => !id || x.lecture === id,
  );
  const modes = {
    due: [t("اليوم", "Due"), due],
    new: [t("جديدة", "New"), (x) => !u.cards[x.id]],
    hard: [t("صعبة", "Hard"), (x) => u.cards[x.id]?.grade <= 3],
    master: [t("متقنة", "Mastered"), (x) => u.cards[x.id]?.count >= 3],
  };
  const x = all.find(modes[mode][1]);
  function grade(g) {
    const s = (u.cards[x.id] ??= { ease: 2.5, count: 0, interval: 0 });
    s.grade = g;
    s.count = g < 3 ? 0 : s.count + 1;
    s.interval =
      s.count < 2 ? 1 : s.count === 2 ? 6 : Math.round(s.interval * s.ease);
    s.ease = Math.max(1.3, s.ease + 0.1 - (5 - g) * (0.08 + (5 - g) * 0.02));
    s.next = Date.now() + (g < 3 ? 600000 : s.interval * 86400000);
    save();
    cards(id);
  }
  render(
    '<div class="row">' +
      Object.entries(modes)
        .map(([k, [label, f]]) =>
          btn(
            label + " " + all.filter(f).length,
            () => cards(id, k),
            mode === k ? "primary" : "",
          ),
        )
        .join("") +
      btn(t("بطاقة شخصية", "New card"), () => {
        let front = prompt("Front"),
          back = front && prompt("Back");
        if (back) {
          u.personal.unshift({
            id: uid(),
            titleAr: front,
            titleEn: front,
            back,
            lecture: id,
          });
          save();
          cards(id);
        }
      }) +
      "</div>" +
      (x
        ? '<article class="box flash">' +
          pic(x.image) +
          "<h1>" +
          title(x) +
          "</h1>" +
          btn(t("إظهار الإجابة", "Reveal"), (b) => {
            b.hidden = true;
            $("#back").hidden = false;
          }) +
          '<div hidden id="back">' +
          lines(x.back) +
          lines(x.explanation) +
          ["Again", "Hard", "Good", "Easy"]
            .map((s, i) => btn(s, () => grade([1, 3, 4, 5][i])))
            .join("") +
          "</div></article>"
        : empty()),
  );
}
function scenario(x, k) {
  const osce = k === "osce",
    steps = (osce ? x.checklist : x.stages)?.split("\n") || [];
  render(
    '<div class="box"><h2>' +
      title(x) +
      "</h2>" +
      pic(x.image) +
      lines(x.scenario) +
      lines(x.instructions) +
      '<b id="clock"></b>' +
      steps
        .map((v, i) =>
          osce
            ? '<label><input type="checkbox">' + esc(v) + "</label>"
            : "<details><summary>" +
              t("مرحلة", "Stage") +
              " " +
              (i + 1) +
              "</summary>" +
              lines(v) +
              "</details>",
        )
        .join("") +
      (x.options || "")
        .split("\n")
        .filter(Boolean)
        .map(
          (v) =>
            '<label><input type="radio" name="caseChoice">' +
            esc(v) +
            "</label>",
        )
        .join("") +
      btn(t("التقييم", "Review"), result, "primary") +
      '<div id="review"></div></div>',
  );
  function result() {
    stopStudy();
    $("#review").innerHTML =
      (osce
        ? document.querySelectorAll("#study :checked").length +
          " / " +
          steps.length
        : "") +
      lines(x.answer) +
      lines(x.mistakes) +
      lines(x.points) +
      lines(x.explanation);
  }
  if (osce) countdown(x.minutes, result);
}
export function tasks(until = "9999") {
  return (
    u.plan
      .filter((p) => p.date <= until)
      .map(
        (p) =>
          '<div class="row box"><input type="checkbox" ' +
          (p.done ? "checked" : "") +
          ' data-task="' +
          esc(p.id) +
          '">' +
          esc(p.date) +
          " " +
          link(
            "lecture/" + p.lecture,
            title(db.lectures.find((l) => l.id === p.lecture)),
          ) +
          " " +
          Number(p.minutes) +
          " min " +
          btn("×", () => {
            u.plan = u.plan.filter((a) => a !== p);
            save();
            rerender();
          }) +
          "</div>",
      )
      .join("") || empty()
  );
}
document.addEventListener("change", (e) => {
  if (e.target.dataset.task) {
    u.plan.find((p) => p.id === e.target.dataset.task).done = e.target.checked;
    save();
  }
});
function planner() {
  let streak = 0;
  for (
    let i = 0;
    i < 3650 && u.sessions[day(new Date(Date.now() - i * 86400000))];
    i++
  )
    streak++;
  const count = u.plan.filter((p) => p.done).length;
  render(`<div class="box"><p>${t("أيام القراءة المتتالية", "Reading streak")} · ${streak} &nbsp; ${count} / ${u.plan.length}</p>${bar((count * 100) / (u.plan.length || 1))}<div class="row"><label>${t("موعد الامتحان", "Exam")}<input type="date" id="exam" value="${esc(u.exam)}" min="${day()}"></label><label>${t("ساعات يوميًا", "Hours per day")}<input type="number" id="hours" value="2" min=".25" step=".25"></label>
 ${u.exam ? Math.ceil((Date.parse(u.exam) - Date.parse(day())) / 86400000) + " " + t("يوم", "days") : ""}</div>
 <p>${t("أيام الراحة", "Rest days")}</p><div class="row">${Array.from({ length: 7 }, (_, i) => '<label><input type="checkbox" id="r' + i + '">' + new Date(2026, 0, 4 + i).toLocaleDateString(document.documentElement.lang, { weekday: "short" }) + "</label>").join("")}</div>
 <details open><summary>${t("اختر المحاضرات", "Select lectures")}</summary>${db.lectures.map((l) => '<label><input type="checkbox" id="s' + l.id + '">' + title(l) + "</label>").join("")}</details>
 ${btn(t("إعادة توزيع الخطة", "Reschedule"), schedule, "primary")}${btn("Pomodoro 25′", () => countdown(25, () => toast("✓")))} <b id="clock"></b></div><div class="row">${btn(t("اليوم", "Today"), () => ($("#agenda").innerHTML = tasks(day())))}${btn(t("الأسبوع", "Week"), () => ($("#agenda").innerHTML = tasks(day(new Date(Date.now() + 6 * 86400000)))))}${btn(t("الكل", "All"), () => ($("#agenda").innerHTML = tasks()))}</div><div id="agenda">${tasks()}</div>`);
  function schedule() {
    let exam = $("#exam").value,
      h = +$("#hours").value * 60,
      d = new Date(),
      out = [],
      remaining = 0;
    if (
      !exam ||
      exam <= day() ||
      h < 1 ||
      h > 1440 ||
      ![0, 1, 2, 3, 4, 5, 6].some((i) => !$("#r" + i).checked)
    )
      return toast(t("راجع التاريخ والوقت والأيام", "Check dates and hours"));
    for (const l of [...db.lectures].sort(
      (a, b) => Number(!!b.important) - Number(!!a.important),
    )) {
      if (!$("#s" + l.id).checked) continue;
      let m = l.duration || 30;
      while (m > 0) {
        if (!remaining) {
          while ($("#r" + d.getDay()).checked) d.setDate(d.getDate() + 1);
          remaining = h;
        }
        if (day(d) >= exam)
          return toast(t("الوقت غير كافٍ", "Insufficient time"));
        let n = Math.min(remaining, m);
        out.push({ id: uid(), date: day(d), lecture: l.id, minutes: n });
        m -= n;
        remaining -= n;
        if (!remaining) d.setDate(d.getDate() + 1);
      }
    }
    if (
      out.length &&
      (!u.plan.length || confirm(t("استبدال الخطة؟", "Replace plan?")))
    ) {
      u.plan = out;
      u.exam = exam;
      save();
      planner();
    }
  }
}
