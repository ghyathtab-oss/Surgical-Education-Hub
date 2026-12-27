import { stories as cityStories } from "./cityStories";
import { cinema, ending } from "./cinema";
import { still } from "./motion";
import houseKey from "./key.webp";
import grove from "./grove.webp";
import coast from "./coast.webp";
import baseline from "./gaza.json";
import shelter from "./shelter.webp";
import notebook from "./notebook.webp";
import { $, t, en, esc, link } from "./ui";
import shapes from "./map-shapes.json";

// Approximate city centres, followed by separate label anchors in the illustrated map.
const places = [
  [
    "القدس",
    "Jerusalem",
    31.778,
    35.232,
    417,
    287,
    "البلدة القديمة",
    "Old City",
    "تجمع أزقة القدس القديمة بين قبة الصخرة وكنيسة القيامة وأسواق البلدة المسقوفة.",
    "The lanes of the Old City connect the Dome of the Rock, the Church of the Holy Sepulchre and covered markets.",
  ],
  [
    "عكّا",
    "Acre",
    32.923,
    35.07,
    184,
    53,
    "الميناء والأسوار",
    "Harbour and walls",
    "تلتف أسوار عكّا القديمة حول أحياء حجرية تطلّ على ميناء البحر المتوسط.",
    "The walls of Old Acre enclose stone neighbourhoods overlooking the Mediterranean harbour.",
  ],
  [
    "حيفا",
    "Haifa",
    32.819,
    34.995,
    147,
    104,
    "جبل الكرمل",
    "Mount Carmel",
    "تصعد أحياء حيفا من ساحل الخليج إلى سفوح جبل الكرمل، حيث تتدرج الحدائق نحو البحر.",
    "Haifa rises from the bay to the slopes of Mount Carmel, where terraced gardens face the sea.",
  ],
  [
    "الناصرة",
    "Nazareth",
    32.702,
    35.298,
    416,
    92,
    "كنيسة البشارة",
    "Basilica of the Annunciation",
    "تقع الناصرة بين تلال الجليل، وتجاور كنيسة البشارة أزقة السوق القديم.",
    "In the hills of Galilee, the Basilica of the Annunciation stands near the lanes of Nazareth’s old market.",
  ],
  [
    "جنين",
    "Jenin",
    32.461,
    35.3,
    419,
    141,
    "سهل مرج ابن عامر",
    "Marj Ibn Amer",
    "تطلّ جنين على سهل مرج ابن عامر، وإلى الغرب منها تقع كنيسة برقين التاريخية.",
    "Jenin overlooks the Marj Ibn Amer plain. The historic church of Burqin lies to its west.",
  ],
  [
    "نابلس",
    "Nablus",
    32.221,
    35.26,
    419,
    190,
    "الصابون النابلسي",
    "Olive oil soap",
    "بين جبلي عيبال وجرزيم، اشتهرت مصابن البلدة القديمة بصنع الصابون من زيت الزيتون.",
    "Between Mount Ebal and Mount Gerizim, the old city’s workshops became known for their olive oil soap.",
  ],
  [
    "يافا",
    "Jaffa",
    32.054,
    34.751,
    115,
    178,
    "ميناء يافا",
    "Jaffa Port",
    "على تلّة قبالة المتوسط تتدرّج بيوت يافا القديمة وصولًا إلى مرفئها التاريخي.",
    "Old Jaffa’s houses descend a hillside towards its historic Mediterranean port.",
  ],
  [
    "رام الله",
    "Ramallah",
    31.904,
    35.204,
    147,
    229,
    "متحف محمود درويش",
    "Mahmoud Darwish Museum",
    "يضم متحف محمود درويش في رام الله مخطوطات ومقتنيات تروي جانبًا من حياة الشاعر الفلسطيني.",
    "The Mahmoud Darwish Museum holds manuscripts and personal objects from the Palestinian poet’s life.",
  ],
  [
    "أريحا",
    "Jericho",
    31.857,
    35.46,
    420,
    238,
    "تلّ السلطان",
    "Tell es-Sultan",
    "يحفظ تلّ السلطان قرب أريحا طبقات أثرية من تاريخ الاستيطان البشري في واحة وادي الأردن.",
    "Tell es-Sultan near Jericho preserves layers of early human settlement in a Jordan Valley oasis.",
  ],
  [
    "بيت لحم",
    "Bethlehem",
    31.704,
    35.207,
    409,
    336,
    "كنيسة المهد",
    "Church of the Nativity",
    "يقود طريق الحجاج عبر أحياء بيت لحم القديمة إلى ساحة المهد وكنيسة المهد.",
    "The pilgrimage route leads through Bethlehem’s old quarters to Manger Square and the Church of the Nativity.",
  ],
  [
    "الخليل",
    "Hebron",
    31.532,
    35.1,
    376,
    385,
    "حرفة نفخ الزجاج",
    "Glassblowing",
    "توارثت عائلات في الخليل حرفة نفخ الزجاج، ومن منتجاتها الأواني والمصابيح الملوّنة.",
    "Families in Hebron have passed down the craft of glassblowing, making colourful vessels and lamps.",
  ],
  [
    "غزّة",
    "Gaza",
    31.503,
    34.466,
    87,
    281,
    "الجامع العمري الكبير",
    "Great Omari Mosque",
    "في قلب غزّة القديمة، ارتبط الجامع العمري الكبير بتاريخ المدينة وأسواقها، ومنها سوق القيسارية.",
    "The Great Omari Mosque is part of the history of Gaza’s old city and its markets, including the Qaysariyya.",
  ],
  [
    "خان يونس",
    "Khan Yunis",
    31.346,
    34.304,
    83,
    333,
    "خان الأمير يونس",
    "The caravanserai",
    "يرتبط اسم المدينة بخانٍ مملوكي أُقيم لاستراحة القوافل على طريق مصر وبلاد الشام.",
    "The city takes its name from a Mamluk caravanserai on the trade route between Egypt and the Levant.",
  ],
  [
    "بئر السبع",
    "Beersheba",
    31.247,
    34.791,
    119,
    388,
    "شمال النقب",
    "Northern Negev",
    "تقع بئر السبع في شمال النقب، وارتبط تاريخها بآبار المياه وطرق القوافل في المنطقة.",
    "In the northern Negev, Beersheba’s history is tied to water wells and regional caravan routes.",
  ],
];
let mapSequence = 0;
function mini() {
  const id = "ps-emblem-" + ++mapSequence;
  return `<svg class="ps-emblem" viewBox="148 22 214 582" aria-hidden="true">
    <defs><clipPath id="${id}"><path d="${shapes.outline}"/></clipPath></defs>
    <g clip-path="url(#${id})">
      <path fill="#111514" d="M145 20H365V610H145Z"/>
      <path fill="#fff" d="M140 240L370 165V610H140Z"/>
      <path fill="#00834b" d="M140 370L370 295V610H140Z"/>
      <path fill="#df2338" d="M145 65L284 257 145 443Z"/>
    </g>
    <path fill="none" stroke="#ab904e" stroke-width="11" stroke-linejoin="round" d="${shapes.outline}"/>
  </svg>`;
}
export const flagLink = (active, full = false) =>
  link(
    "palestine",
    mini() + "<span>" + t("فلسطين", "Palestine") + "</span>",
    "ps-link " + (active ? "is-here " : "") + (full ? "full" : ""),
  );
let stop = () => {};
export function stopFlag() {
  stop();
  stop = () => {};
}
function fly() {
  const svg = $("#ps-flag"),
    button = $("#ps-motion");
  const paths = svg.querySelectorAll("path");
  let start = 0,
    elapsed = 0,
    frame = 0,
    playing = !still(),
    previous = -100;
  function draw(time) {
    // Shared cloth surface. Amplitude grows from the fixed hoist towards the free edge.
    const rows = [[], [], [], []],
      red = [],
      shade = svg.querySelector("linearGradient");
    for (let i = 0; i <= 60; i++) {
      const u = i / 60,
        w = u * 7.8 - time;
      const y = 26 + u * (14 * Math.sin(w) + 4 * Math.sin(2 * w + 0.5)) - 5 * u;
      const x = 18 + 320 * u + 3 * u * Math.cos(w);
      const point = (v) =>
        x.toFixed(2) +
        "," +
        (y + 160 * v * (1 + 0.025 * u * Math.sin(w))).toFixed(2);
      rows.forEach((r, j) => r.push(point(j / 3)));
      if (i <= 20) red.push(point(i / 40));
    }
    function shape(j, p) {
      paths[j].setAttribute("d", "M" + p.join(" ") + "Z");
    }
    for (let j = 0; j < 3; j++)
      shape(j, [...rows[j], ...rows[j + 1].slice().reverse()]);
    shape(3, [
      ...red,
      ...red
        .slice(0, -1)
        .reverse()
        .map((p, j) => {
          const i = 19 - j;
          return (
            p.split(",")[0] +
            "," +
            (
              +rows[0][i].split(",")[1] +
              +rows[3][i].split(",")[1] -
              p.split(",")[1]
            ).toFixed(2)
          );
        }),
    ]);
    shape(4, [...rows[0], ...rows[3].slice().reverse()]);
    shade.setAttribute(
      "gradientTransform",
      "translate(" + ((time % (2 * Math.PI)) * 320) / 7.8 + ",0)",
    );
  }
  function animate(now) {
    if (!playing || !svg.isConnected) return;

    if (now - previous > 33) {
      draw(elapsed + (now - start) * 0.00155);
      previous = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function toggle() {
    button.setAttribute(
      "aria-label",
      playing
        ? t("إيقاف حركة العلم", "Pause flag")
        : t("تحريك العلم", "Animate flag"),
    );
    button.title = button.getAttribute("aria-label");
    button.innerHTML = playing ? "Ⅱ" : "▶";
    if (playing) {
      start = performance.now();
      animate(start);
    } else cancelAnimationFrame(frame);
  }
  button.onclick = () => {
    if (playing) elapsed += (performance.now() - start) * 0.00155;
    playing = !playing;
    toggle();
  };
  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) cancelAnimationFrame(frame);
    else if (playing) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(animate);
    }
  });
  visibility.observe(svg);
  draw(0);
  toggle();
  stop = () => {
    visibility.disconnect();
    playing = false;
    cancelAnimationFrame(frame);
  };
}
const flag = `<svg id="ps-flag" viewBox="0 0 360 218" role="img" aria-label="${t("علم فلسطين", "Flag of Palestine")}"><defs><linearGradient id="fold" gradientUnits="userSpaceOnUse" x1="18" x2="275.77" spreadMethod="repeat"><stop stop-color="#fff" stop-opacity=".08"/><stop offset=".26" stop-color="#06151a" stop-opacity=".34"/><stop offset=".58" stop-color="#fff" stop-opacity=".05"/><stop offset=".75" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient></defs><path fill="#06090a"/><path fill="#fff"/><path fill="#008345"/><path fill="#ed1936"/><path fill="url(#fold)"/></svg>`;
function pins() {
  return places
    .map(([ar, eng, lat, lon, lx, ly], i) => {
      const x = 250 + (lon - 34.9) * 125,
        y = 34 + (33.3 - lat) * 146;
      const label = t(ar, eng),
        width = en ? Math.max(86, label.length * 9.3 + 22) : 108;
      return `<g data-city="${i}" role="button" aria-label="${label}" tabindex="0">
 <path d="M${x} ${y} L${lx} ${ly}" stroke-width="1.35" fill="none"/>
 <circle class="halo" cx="${x}" cy="${y}" r="12"/><circle class="pin" cx="${x}" cy="${y}" r="5.5"/><circle fill="transparent" cx="${x}" cy="${y}" r="9"/>
 <rect x="${lx - width / 2}" y="${ly - 19}" width="${width}" height="38" rx="18"/>
 <text x="${lx}" y="${ly + 6.4}" text-anchor="middle">${label}</text></g>`;
    })
    .join("");
}
const olive = `<g stroke="#9dbba6" stroke-width="2" fill="none"><path d="M3 103Q66 87 111 5"/><g stroke="none" fill="#689b81">
<path d="M20 97Q8 73 19 54Q36 84 20 97M35 90Q37 66 50 47Q56 79 35 90M62 66Q55 49 68 22Q80 55 62 66M84 44Q77 27 87 9Q98 26 84 44M100 24Q106 2 128 0Q120 22 100 24M31 92Q53 82 78 98Q46 108 31 92M62 69Q94 54 110 68Q76 83 62 69M83 45Q111 28 134 39Q112 55 83 45"/></g>
<g fill="#d1ac69" stroke="none"><ellipse cx="50" cy="76" rx="5" ry="7"/><ellipse cx="70" cy="55" rx="5" ry="7"/><ellipse cx="93" cy="28" rx="4" ry="6"/></g></g>`;
function mapArt() {
  return `<svg id="atlas" viewBox="0 0 510 615" aria-label="${t("خريطة تفاعلية لمدن فلسطين التاريخية", "Interactive map of historic Palestine")}" role="group">
<defs>
 <pattern id="gridps" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="#386363" fill="none" opacity=".12"/><circle r="1.8" fill="#629588" opacity=".35"/></pattern>
 <pattern id="wavesps" width="36" height="13" patternUnits="userSpaceOnUse"><path d="M0 7Q9 0 18 7T36 7" fill="none" stroke="#4c9c96" stroke-width=".8" opacity=".3"/></pattern>
 <linearGradient id="landps" x1="0" x2=".25" y2="1"><stop stop-color="#26796e"/><stop offset=".57" stop-color="#104f50"/><stop offset="1" stop-color="#0b3439"/></linearGradient>
 <pattern id="terrain" width="92" height="104" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => '<path d="M0 ' + n * 13 + 'q20 -11 46 0t46 0" stroke="#b2dcc4" stroke-width=".75" opacity=".22" fill="none"/>').join("")}</pattern>
</defs>
<rect width="510" height="615" fill="#f4f2e7"/>
<defs><path id="sea" d="M0 0H279L268 48 276 83 254 105 245 163 231 216 198 285 162 324 0 419Z" /></defs><use href="#sea" fill="#d3e8df"/>
<use href="#sea" fill="url(#wavesps)" style="fill:url(#wavesps)"/>
<rect width="510" height="615" fill="url(#gridps)"/>
<text class="sea-title" x="86" y="148" text-anchor="middle" transform="rotate(-21 86 148)">${t("البحر المتوسّط", "Mediterranean Sea")}</text>
<path d="${shapes.outline}" transform="translate(1 5)" fill="#042f3233" stroke="#042f3212" stroke-width="5"/>
<path d="${shapes.outline}" fill="url(#landps)" stroke="#0b3836" stroke-width="1.6"/>
<path d="${shapes.outline}" fill="url(#terrain)"/>

<path d="M321 94Q332 94 340 102L334 123Q326 127 321 115L316 103Z M322 251Q334 241 339 249L329 281 324 303 314 319 316 295 319 275Z" fill="#bcdcd9" stroke="#79aba6"/>
<g transform="translate(59 48)" stroke="#51776d" fill="none"><circle r="17"/><path d="M0-23V23M-22 0H22"/><path d="M0-21L6 8 0 3-6 8Z" fill="#174c4b"/><text x="0" y="-28" text-anchor="middle" stroke="none" fill="#174c4b" font-size="13">N</text></g>
<g transform="translate(335 466)" opacity=".85">${olive}</g>
<g id="ps-pins">${pins()}</g>
</svg>`;
}
export function palestine(v) {
  const stories = [
    [
      shelter,
      t("نعمة السّقف", "A roof overhead"),
      [
        t(
          "نغفو على صوت المطر خلف النافذة.",
          "We fall asleep to the sound of rain against the window.",
        ),
        t(
          "وفي خيمةٍ في غزّة، تسهر طفلةٌ تنقل وسادة أخيها من موضعٍ إلى آخر، كلّما دلّها المطر على ثقبٍ جديد.",
          "In a tent in Gaza, a girl stays awake, moving her brother’s pillow each time the rain finds another hole.",
        ),
      ],
      t(
        "طفلة تحتضن أخاها عند مدخل الخيمة",
        "A girl holds her brother at the entrance to their tent",
      ),
    ],
    [
      notebook,
      t("صباح المدرسة", "A school morning"),
      [
        t(
          "نُعِدّ حقائب أطفالنا في المساء، ونعرف متى يبدأ الدرس غدًا.",
          "We pack our children’s schoolbags at night. We know what time class starts tomorrow.",
        ),
        t(
          "وفي الخيمة، يرسم طفلٌ بيتَه في دفتر المدرسة، ولا يدري متى يعود إلى أيٍّ منهما.",
          "In the tent, a boy draws his home in his schoolbook. He doesn’t know when he’ll return to his home or his school.",
        ),
      ],
      t("طفل يرسم بيتًا في دفتره", "A child drawing a house in his notebook"),
    ],
    [
      houseKey,
      t("مفتاح الدار", "The house key"),
      [
        t(
          "نعود آخر النهار، نُدير المفتاح في الباب، ثم نعلّقه وننساه.",
          "At the end of the day, we turn the key, hang it up and forget about it.",
        ),
        t(
          "وتتحسّس أمٌّ فلسطينية مفتاحها كلّ مساء. ما زال في جيبها، أمّا الباب فبقي تحت الرّكام.",
          "Every evening, a Palestinian mother feels for her key. It’s still in her pocket. The door lies beneath the rubble.",
        ),
      ],
      t("مفتاح قديم فوق نسيج مطرّز", "An old key on embroidered cloth"),
    ],
    [
      coast,
      t("على شاطئ غزّة", "On Gaza’s shore"),
      [
        t(
          "حين يبرد الهواء على الشاطئ، نجمع أشياءنا ونعود إلى البيت.",
          "When the air turns cold at the beach, we gather our things and go home.",
        ),
        t(
          "وعلى شاطئ غزّة، يجمع أبٌ أطفاله في الخيمة، ويُحكم ربط الحبال قبل أن تشتدّ الريح.",
          "On Gaza’s shore, a father gathers his children inside the tent and tightens the ropes before the wind picks up.",
        ),
      ],
      t("آثار أقدام على الرمل عند الغروب", "Footprints in the sand at sunset"),
    ],
    [
      grove,
      t("حول مائدةٍ واحدة", "Around one table"),
      [
        t(
          "نمدّ أيدينا إلى الخبز والزيت، ونتبادل أخبار الصباح.",
          "We reach for bread and olive oil and share the morning’s news.",
        ),
        t(
          "وفي خيامٍ متباعدة، تفطر أسرةٌ فلسطينية على الخبز والزيت أيضًا. ينقصها أن تجلس معًا، كما كانت تفعل في ظلّ الزيتونة.",
          "In tents far apart, a Palestinian family shares the same breakfast. What they miss is sitting together beneath the olive tree.",
        ),
      ],
      t("زيتونة تطلّ على بيوت القرية", "An olive tree overlooking a village"),
    ],
  ];

  v.innerHTML = `<div class="ps-page">
 <section class="ps-count">
 <div><strong dir="ltr" id="ps-total"></strong><b>${t("شهيدًا في قطاع غزة", "Palestinians killed in the Gaza Strip")}</b>
 <span>${t("منذ ٧ أكتوبر ٢٠٢٣", "Since 7 October 2023")}</span></div>
 <div><span>${t("وزارة الصحة الفلسطينية · قطاع غزة", "Palestinian Ministry of Health · Gaza Strip")}</span>
 <a target="_blank" rel="noopener noreferrer" id="ps-report"></a></div></section>
 <section class="ps-hero" aria-label="${t("حكايات الخيام", "Stories from the tents")}">
 <img class="ps-frame" alt="">
 <div class="ps-copy">
 <div class="ps-emblem">${flag}<button id="ps-motion"></button></div>
 <div class="ps-heading"><h1>${t("فلسطين  ·  حكايات الخيام", "Palestine  ·  Stories from the tents")}</h1></div>
 <div aria-live="polite" aria-atomic="true" id="ps-verse"><h2></h2><p></p><p></p></div>
 <div class="ps-turn"><button id="ps-prev" aria-label="${t("الحكاية السابقة", "Previous story")}">${en ? "←" : "→"}</button><span dir="ltr" id="ps-index"></span><button id="ps-next" aria-label="${t("الحكاية التالية", "Next story")}">${en ? "→" : "←"}</button></div>
 </div>
 <div class="ps-film">${stories.map(([src, title]) => `<button aria-label="${title}"><img src="${src}" alt=""></button>`).join("")}</div>
 <div class="ps-credit"><span>${t("مشاهد تخيّلية من حياة النزوح", "Imagined scenes of displacement")}</span><button id="ps-explore">${t("مدن فلسطين", "Explore Palestine")} ↓</button></div>
 </section>
 <section class="ps-map">
 <div class="ps-toolbar"><strong>${t("خريطة فلسطين التاريخية", "Historic Palestine")}</strong>
 <div dir="ltr"><button id="out" aria-label="${t("تصغير", "Zoom out")}">−</button><button id="reset" aria-label="${t("إعادة ضبط الخريطة", "Reset map")}">100%</button><button id="in" aria-label="${t("تكبير", "Zoom in")}">+</button></div></div>
 <div class="ps-paper">${mapArt()}</div>

 </section>
 <section class="ps-info">
 <div class="ps-tags"><span>${t("حكايات الإيمان في فلسطين", "FAITH IN PALESTINE")}</span><span id="ps-number" dir="ltr"></span></div>
 <div aria-live="polite" id="ps-details"></div>
 <div class="ps-pick"><button id="prevCity" aria-label="${t("المدينة السابقة", "Previous city")}">${en ? "←" : "→"}</button>
 <select id="chooseCity" aria-label="${t("اختر مدينة", "Choose a city")}">${places.map((p, i) => '<option value="' + i + '">' + t(p[0], p[1]) + "</option>").join("")}</select>
 <button id="nextCity" aria-label="${t("المدينة التالية", "Next city")}">${en ? "→" : "←"}</button></div>
 </section>
 <details class="ps-notes"><summary>${t("عن الخريطة ومصادرها", "Map notes and sources")}</summary>
 <p>${t("خريطة ثقافية تقريبية لمدن مختارة في فلسطين التاريخية غرب نهر الأردن. لا تعبّر عن الحدود السياسية الراهنة. مواقع المدن تقريبية والخطوط تصل الأسماء بالمواقع ولا تمثّل طرقًا.", "An approximate cultural map of selected cities in historic Palestine west of the Jordan River. It does not show present political boundaries. Lines join labels to locations, not roads.")}</p>
 <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a> · <a href="https://www.travelpalestine.ps/" target="_blank" rel="noopener noreferrer">Travel Palestine</a> · <a href="https://whc.unesco.org/en/list/" target="_blank" rel="noopener noreferrer">UNESCO</a></details>${ending()}
 </div>`;
  const total = $("#ps-total"),
    report = $("#ps-report");
  function displayReport(data) {
    const date = new Date(data.date + "T00:00:00Z");
    if (
      !Number.isSafeInteger(data.post) ||
      data.post < baseline.post ||
      !Number.isSafeInteger(data.count) ||
      data.count < 70000 ||
      data.count > 500000 ||
      !(date.getTime() > 0) ||
      data.date < baseline.date
    )
      return;
    const locale = en ? "en-GB" : "ar-EG";
    total.textContent = data.count.toLocaleString(locale);
    report.href = "https://t.me/MOHMediaGaza/" + data.post;
    report.textContent =
      t("تقرير ", "Report · ") +
      date.toLocaleDateString(locale, { dateStyle: "long", timeZone: "UTC" }) +
      " ↗";
  }
  displayReport(baseline);
  if (!window.HubPack && location.protocol.startsWith("http"))
    fetch("./gaza.json", { cache: "no-cache" })
      .then((r) => r.json())
      .then(displayReport)
      .catch(() => {});
  const stage = $(".ps-hero"),
    strip = [...stage.querySelectorAll(".ps-film button")],
    frame = $(".ps-frame");
  let scene = 0,
    start;
  function selectStory(n) {
    scene = (n + stories.length) % stories.length;
    const [src, title, body, alt] = stories[scene];
    const motion = !still() && !stage.closest(".paused");
    if (frame.hasAttribute("src") && motion) {
      const old = frame.cloneNode();
      old.alt = "";
      old.classList.add("fading");
      frame.after(old);
      old.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 650,
        easing: "ease-out",
      }).onfinish = () => old.remove();
    }
    frame.src = src;
    frame.alt = alt;
    $("#ps-verse h2").textContent = title;
    stage
      .querySelectorAll("#ps-verse p")
      .forEach((p, i) => (p.textContent = body[i]));
    $("#ps-index").textContent = "0" + (scene + 1) + "  /  05";
    strip.forEach((b, k) =>
      b.setAttribute("aria-pressed", String(k === scene)),
    );
    if (motion)
      stage.querySelectorAll("#ps-verse>*").forEach((el, i) => {
        el.getAnimations().forEach((a) => a.cancel());
        el.animate(
          [
            { opacity: 0, translate: "0 6px" },
            { opacity: 1, translate: "0 0" },
          ],
          { duration: 550, delay: 130 * i, fill: "backwards" },
        );
      });
  }
  strip.forEach((b, i) => (b.onclick = () => selectStory(i)));
  $("#ps-next").onclick = () => selectStory(scene + 1);
  $("#ps-prev").onclick = () => selectStory(scene - 1);
  stage.onkeydown = (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    selectStory(scene + ((e.key === "ArrowLeft") !== en ? 1 : -1));
    if (strip.includes(e.target)) strip[scene].focus();
  };
  stage.ontouchstart = (e) => (start = e.touches[0]);
  stage.ontouchend = (e) => {
    if (!start) return;
    const x = e.changedTouches[0].clientX - start.clientX,
      y = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(x) > Math.max(50, Math.abs(y) * 1.4))
      selectStory(scene + Math.sign(x) * (en ? -1 : 1));
    start = null;
  };
  selectStory(0);
  fly();
  const halt = stop,
    cleanup = cinema(v.querySelector(".ps-page"));
  stop = () => {
    halt();
    cleanup();
  };
  $("#ps-explore").onclick = async () => {
    if (document.fullscreenElement === stage) await document.exitFullscreen();
    if (stage.classList.contains("wide"))
      stage.querySelector(".cinema-full").click();
    $("#reset").focus({ preventScroll: true });
    $(".ps-map").scrollIntoView({
      behavior: still() || !!stage.closest(".paused") ? "instant" : "smooth",
    });
  };
  const atlas = $("#atlas"),
    pins = [...atlas.querySelectorAll("[data-city]")];
  let current = 0,
    scale = 1,
    cx = 255,
    cy = 307.5,
    drag;
  function show(i, focus = false) {
    current = (i + places.length) % places.length;
    const [ar, eng, lat, lon, , , ha, he, ba, be] = places[current];
    pins.forEach((g, k) =>
      g.setAttribute("aria-pressed", String(k === current)),
    );
    const [ta,te,sa,se,ra,re,ca,ce,path] = cityStories[eng];
    const href = path.startsWith("https://") ? path : "https://bible.usccb.org/bible/" + path;
    $("#ps-details").innerHTML = `
      <div class="ps-name"><h2>${t(ar,eng)}</h2><span>${t(eng,ar)}</span></div>
      <h3>${t(ta,te)}</h3>
      <p>${t(sa,se)}</p>
      <a class="city-source" href="${href}" target="_blank" rel="noopener noreferrer">${t(ca,ce)} <span aria-hidden="true">↗</span></a>
      <div class="city-reflection"><small>${t("تأمّل أدبي","A reflection")}</small><p>${t(ra,re)}</p></div>
      <details class="city-history"><summary>${t("عن المدينة","About the city")} · ${t(ha,he)}</summary>
        <p>${t(ba,be)}</p><div class="ps-coords" dir="ltr">${lat.toFixed(3)}° N · ${lon.toFixed(3)}° E</div>
      </details>`;
    $("#ps-number").textContent =
      String(current + 1).padStart(2, "0") + " / " + places.length;
    $("#chooseCity").value = current;
    if (focus && !still() && !stage.closest(".paused"))
      $("#ps-details").animate(
        [
          { opacity: 0.1, translate: "0 7px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 390 },
      );
    if (focus && scale > 1) zoom(scale);
    if (focus && matchMedia("(max-width: 800px)").matches)
      $("#ps-details").scrollIntoView({
        block: "start",
        behavior: still() || !!stage.closest(".paused") ? "auto" : "smooth",
      });
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function place() {
    const w = 510 / scale,
      h = 615 / scale;
    cx = clamp(cx, w / 2, 510 - w / 2);
    cy = clamp(cy, h / 2, 615 - h / 2);
    atlas.setAttribute("viewBox", [cx - w / 2, cy - h / 2, w, h].join(" "));
    atlas.classList.toggle("pannable", scale > 1);
    $("#reset").textContent = Math.round(scale * 100) + "%";
    $("#out").disabled = scale === 1;
    $("#in").disabled = scale >= 3;
  }
  function zoom(factor) {
    scale = clamp(factor, 1, 3);
    const [, , lat, lon] = places[current];
    cx = 250 + (lon - 34.9) * 125;
    cy = 34 + (33.3 - lat) * 146;
    place();
  }
  pins.forEach((g, i) => {
    g.onclick = () => {
      if (!drag?.moved) show(i, true);
    };
    g.onkeydown = (e) => {
      if (["Enter", " "].includes(e.key)) {
        e.preventDefault();
        show(i, true);
      }
    };
  });
  $("#chooseCity").onchange = (e) => show(+e.target.value, true);
  $("#prevCity").onclick = () => show(current - 1, true);
  $("#nextCity").onclick = () => show(current + 1, true);
  $("#in").onclick = () => zoom(scale + 0.5);
  $("#out").onclick = () => zoom(scale - 0.5);
  $("#reset").onclick = () => zoom(1);

  atlas.onpointerdown = (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx, cy };
  };
  atlas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId || !e.buttons || scale === 1) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    atlas.setPointerCapture(e.pointerId);
    const ratio = 510 / (scale * atlas.getBoundingClientRect().width);
    cx = drag.cx - dx * ratio;
    cy = drag.cy - dy * ratio;
    place();
  };
  atlas.onpointerup = atlas.onpointercancel = () => {
    const prev = drag;
    setTimeout(() => {
      if (prev === drag) drag = null;
    }, 120);
  };
  show(places.findIndex(p => p[1] === "Bethlehem"));
  place();
}
