import { create, solve, choices } from "./world.js";
const $ = (id) => document.getElementById(id);
const base = document.querySelector("main").dataset.base,
  gh = "https://github.com/dhananjay-dhawale/";
const chapters = [
  [
    "home",
    "Pune, India　 /　 Software engineer",
    "The Knight’s <em>Tour</em>",
    "I’m Dhananjay, a software engineer at BNY. I’ve solved 4,000+ problems and competed in 325+ live contests in two years.",
    "Choose the knight for my contest record or the book for my essays. Drag to rotate.",
  ],
  [
    "chess",
    "03　 /　 The rook",
    "Chess <em>Analytics</em>",
    "I wanted a GitHub contribution graph for my chess games. I play on Chess.com and Lichess, so I built one calendar for both.",
    "Spring Boot handles imports in the background. React shows the games by day. The clock shows sample activity across 32 weeks.",
    "chess-analytics",
  ],
  [
    "wear",
    "04　 /　 The shirt",
    "Wear<em>folio</em>",
    "I wanted to decide what to wear without digging through my entire closet. So I digitized it.",
    "The app removes photo backgrounds on the phone and saves everything offline with SQLite. The jackets here are an imagined collection.",
  ],
  [
    "writing",
    "02　 /　 Writing on Medium",
    "The writing <em>desk</em>",
    "About 400 people follow me on Medium. These are three stories from my contest days and my first steps into software engineering.",
    "Select a book for a preview. The arrows open the essays on Medium.",
  ],
  [
    "tour",
    "01　 /　 Competitive programming",
    "64 <em>squares</em>",
    "Visit every square exactly once. The numbers show how many moves each destination leaves open. The knight tries the lowest count first.",
    "LeetCode Guardian　·　CodeChef 5 stars　·　Codeforces Expert",
    "CP-templates",
  ],
  [
    "ride",
    "05　 /　 Cyclists of VNIT",
    "Dragon <em>Palace</em>",
    "I was president of Cyclists of VNIT. One ride I still remember took us to Dragon Palace in Nagpur and back. We rode 50 km and played games together.",
    "A brass-trimmed road bike inspired by the ride. Try the drivetrain close-up.",
  ],
  null,
  [
    "compete",
    "01　 /　 Competitive programming",
    "Contest <em>record</em>",
    "I started practicing on LeetCode because I wanted the Knight badge. I made it to Guardian.",
    "4,000+ problems solved · 325+ live contests in two years. I also ranked first at my institute on GeeksforGeeks and 18th on HackerRank.",
  ],
];
const collections = {
  7: [
    [
      "CodeChef",
      "5★ · 2098",
      "I placed in the global top 50 three times in CodeChef Starters.",
      "https://www.codechef.com/users/piudpie",
    ],
    [
      "LeetCode",
      "Guardian · 2293",
      "Top 0.7% worldwide. I kept a 404-day streak and placed in India’s top 100 in 10+ contests.",
      "https://leetcode.com/u/piudpie/",
    ],
    [
      "Codeforces",
      "Expert · 1617",
      "I placed 394th worldwide in Codeforces Round 855. I wrote about the six months it took me to reach Expert.",
      "https://codeforces.com/profile/djay24",
    ],
  ],
  3: [
    [
      "I　 From Newbie to Expert",
      "Codeforces",
      "I spent 18 months at Newbie. Here’s what changed when I started going back to the problems I couldn’t solve during contests.",
      "https://medium.com/@dhananjaydhawale9/how-did-i-become-an-expert-on-codeforces-in-just-six-months-oct-2022-apr-2023-after-being-54f52039aa44",
    ],
    [
      "II　 404 Days",
      "LeetCode",
      "My mentor had a Knight badge. I wanted one too. That small goal turned into a 404-day LeetCode streak.",
      "https://medium.com/@dhananjaydhawale9/reflecting-on-my-dsa-journey-how-leetcode-enhanced-my-problem-solving-skills-and-helped-me-in-e19c0b4be98",
    ],
    [
      "III　 The Offer",
      "BNY Mellon",
      "I missed the fourth problem in the assessment. I solved it afterwards, and it came up again in my interview.",
      "https://medium.com/@dhananjaydhawale9/how-did-i-crack-a-sde-offer-from-b0741b35c174",
    ],
  ],
};
let chosen, tracking;
function inspect(index) {
  chosen = index;
  if (mode === 3) {
    const link = $("links").firstElementChild;
    link.href = collections[3][index][3];
    link.textContent = "Read essay ↗";
  }
  $("detail").textContent = collections[mode][index][2];
  $("collection")
    .querySelectorAll("button")
    .forEach((el, i) => el.setAttribute("aria-pressed", i === index));
  zoom = 0.71;
  yaw = 0;
  finish();
  zoomLabel();
}
function populate() {
  chosen = undefined;
  tracking = mode === 7 ? 1 : 0;
  const list = $("collection");
  list.replaceChildren();
  collections[mode]?.forEach(([name, score, , href], i) => {
    const row = document.createElement("div"),
      button = document.createElement("button"),
      value = document.createElement("span"),
      link = document.createElement("a");
    value.textContent = score;
    button.append(name, value);
    button.onclick = () => inspect(i);
    button.setAttribute("aria-pressed", "false");
    link.textContent = "↗";
    link.href = href;
    link.setAttribute(
      "aria-label",
      "Open " + name + (mode === 7 ? " profile" : " on Medium"),
    );
    row.append(button, link);
    list.append(row);
  });
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
let elapsed = 0,
  manual = 0,
  fromStep = 0,
  filmTime = 0,
  opening = false;
const notation = (n) => "abcdefgh"[n % 8] + (8 - (n >> 3));
let teamView = false,
  secondary = false,
  detailBlend = 0;
let w,
  mode = 0,
  step = 0,
  yaw = 0,
  zoom = 1,
  playing = false,
  t = 0,
  intro = 0,
  last = 0,
  dirty = true;
let paused = reduced;
const canvas = $("board");
function fallback() {
  w = null;
  canvas.hidden = true;
  $("tools").hidden = true;
  $("poster").hidden = false;
  $("poster").src =
    window.tourPosters?.[mode] ?? base + "tour/" + mode + ".png";
  $("poster").alt = $("title").textContent;
  $("steps").hidden = true;
}
try {
  w = create(canvas);
} catch {
  fallback();
}
canvas.addEventListener("webglcontextlost", fallback);
const path = w ? w.tour : solve();
function resize() {
  if (!w) return;
  w.resize(
    canvas.clientWidth,
    canvas.clientHeight,
    Math.min(devicePixelRatio, 1.65),
  );
  dirty = true;
}
new ResizeObserver(resize).observe(canvas);
resize();
function finish() {
  opening = false;
  intro = 1;
  $("skip").hidden = true;
  dirty = true;
}
function go(i) {
  if (i === mode) {
    enter(i, false);
    return;
  }
  location.hash = chapters[i][0];
}
function action(name, fn) {
  let a = document.createElement(typeof fn === "string" ? "a" : "button");
  a.textContent = name;
  if (typeof fn === "string") a.href = fn;
  else a.onclick = fn;
  $("links").append(a);
}
function enter(i, start) {
  mode = i;
  elapsed = manual = filmTime = fromStep = 0;
  teamView = false;
  secondary = false;
  detailBlend = 0;
  step = 0;
  t = 0;
  yaw = 0;
  zoom = 1;
  playing = false;
  dirty = true;
  intro = start && !paused && !mode ? 0 : 1;
  $("skip").hidden = intro === 1;
  const [, label, title, story, detail, repo] = chapters[i];
  $("eyebrow").textContent = label;
  $("title").innerHTML = title;
  $("story").textContent = story;
  $("detail").textContent = detail;
  if (!w) {
    fallback();
    if (!mode)
      $("detail").textContent = "Static view · Choose a chapter below.";
  }
  populate();
  $("links").replaceChildren();
  if (!mode) {
    action("Contest record　→", () => go(7));
    action("Writing", () => go(3));
    action(
      "Film · 67s",
      location.protocol === "file:"
        ? "KnightsTour.mp4"
        : base + "tour/knights-tour.mp4",
    );
  } else {
    if (i === 7) {
      action(w ? "Play the knight’s tour" : "The knight’s tour", () => go(4));
      action("Writing →", () => go(3));
    }
    if (i === 3) {
      action("Read on Medium ↗", "https://medium.com/@dhananjaydhawale9");
      action("Chess Analytics →", () => go(1));
    }
    if (i === 4) action("Contest record", () => go(7));
    if (w && i === 1) {
      const labels = ["Calendar", "Clock faces"];
      action(labels[1], () => {
        secondary = !secondary;
        zoom = 0.71;
        yaw = 0;
        finish();
        zoomLabel();
        $("links").firstElementChild.textContent = labels[secondary ? 0 : 1];
      });
    }
    if (repo)
      action(i === 4 ? "Contest templates　↗" : "View code　↗", gh + repo);
    if (i === 2) action("Project details　↗", base + "portfolio/#wearfolio");
    if (i === 5) {
      if (w)
        action("Team ride", () => {
          teamView = !teamView;
          t = 0;
          yaw = 0;
          dirty = true;
          resetLens();
          $("links").firstElementChild.textContent = teamView
            ? "Road bike"
            : "Team ride";
          $("detail").textContent = teamView
            ? "Our route in miniature. Wait for the game break or open the souvenir."
            : "A brass-trimmed road bike inspired by the ride. Try the drivetrain close-up.";
        });
      action("Open souvenir　✧", () => $("memory").showModal());
    }
    if (![3, 4, 7].includes(i)) action("← Board", () => go(0));
  }
  $("steps").hidden = i !== 4 || !w;
  opening = i === 4 && !!w && !paused && !reduced;
  if (opening) playing = true;
  updateStep(0);
  $("motion").hidden = i === 4;
  $("motion").textContent = paused ? "Resume" : "Pause";
  resetLens();
  document
    .querySelectorAll("[data-id]")
    .forEach((el) =>
      el.setAttribute("aria-pressed", +el.dataset.id === (i === 4 ? 7 : i)),
    );
}
function selected() {
  if (location.hash === "#voice") return 3;
  return Math.max(
    0,
    chapters.findIndex((c) => c && location.hash === "#" + c[0]),
  );
}
onhashchange = () => {
  enter(selected(), false);
  if (matchMedia("(max-width: 850px)").matches) window.scrollTo(0, 0);
};
document
  .querySelectorAll("[data-id]")
  .forEach((el) => (el.onclick = () => go(+el.dataset.id)));

function updateStep(k) {
  step = Math.min(63, Math.max(0, k));
  if (step === 63) playing = false;
  const current = notation(path[step]);
  $("count").textContent = step + 1 + " / 64　" + current;
  $("scrub").value = step + 1;
  $("scrub").setAttribute(
    "aria-valuetext",
    "Square " + (step + 1) + " of 64, " + current,
  );
  $("auto").textContent = playing ? "Pause" : step === 63 ? "Replay" : "Play";
  $("prev").disabled = step === 0;
  $("next").disabled = step === 63;
  const ranked = choices(path.slice(0, step + 1));
  const chosen = ranked.find((c) => c.dest === path[step + 1]);
  $("decision").textContent = chosen
    ? "Next　" +
      current +
      " → " +
      notation(chosen.dest) +
      "　·　" +
      chosen.exits +
      " onward " +
      (chosen.exits === 1 ? "move" : "moves")
    : "Tour complete　·　64 unique squares";
  $("options").textContent = chosen
    ? ranked.length === 1
      ? "Only legal move"
      : ranked[1].exits === chosen.exits
        ? "Tied minimum · first in board order"
        : "Fewest exits among " + ranked.length + " legal moves"
    : "63 legal jumps from a8 to " + current;
  dirty = true;
}
function stepBy(d) {
  opening = false;
  playing = false;
  elapsed = 0;
  fromStep = step;
  manual = reduced ? 0 : 1;
  updateStep(step + d);
}
$("prev").onclick = () => stepBy(-1);
$("next").onclick = () => stepBy(1);
$("auto").onclick = () => {
  if (step === 63) opening = false;
  manual = 0;
  if (step === 63) {
    elapsed = 0;
    filmTime = 0;
    step = 0;
  }
  playing = !playing;
  updateStep(step);
};
$("scrub").oninput = (e) => {
  opening = false;
  playing = false;
  elapsed = manual = 0;
  updateStep(Number(e.target.value) - 1);
};
$("pace").onchange = () => {
  dirty = true;
};
$("skip").onclick = finish;
$("motion").onclick = () => {
  paused = !paused;
  finish();
  playing = false;
  updateStep(step);
  $("motion").textContent = paused ? "Resume" : "Pause";
};
$("left").onclick = () => {
  yaw -= 0.4;
  finish();
};
$("right").onclick = () => {
  yaw += 0.4;
  finish();
};
$("zoom").onclick = () => {
  opening = false;
  zoom = zoom === 1 ? 0.71 : 1;
  if (mode === 1) {
    if (zoom === 1) {
      secondary = false;
      $("links").firstElementChild.textContent = "Clock faces";
    }
    yaw = 0;
  }
  zoomLabel();
  finish();
};
let drag;
let lensMix = 0;
enter(selected(), true);
function zoomLabel() {
  const name =
    mode === 4
      ? "Follow"
      : mode === 1
        ? "Calendar"
        : mode === 3
          ? "Spines"
          : mode === 7
            ? "Trophy"
            : mode === 0
              ? "Close-up"
              : mode === 2
                ? "Lapels"
                : mode === 5 && !teamView
                  ? "Drivetrain"
                  : "";
  $("zoom").textContent = zoom === 1 ? name || "＋" : name ? "Wide" : "−";
  $("zoom").setAttribute(
    "aria-label",
    zoom === 1 ? (name ? name + " view" : "Zoom in") : "Return to wide view",
  );
}
function resetLens() {
  secondary = false;
  detailBlend = 0;
  if (w && mode === 1) $("links").firstElementChild.textContent = "Clock faces";
  lensMix = 0;
  zoom = 1;
  zoomLabel();
}

canvas.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, yaw];
  canvas.setPointerCapture(e.pointerId);
  finish();
};
canvas.onpointermove = (e) => {
  if (drag) {
    yaw = drag[2] - (e.clientX - drag[0]) * 0.009;
    dirty = true;
  }
};
canvas.onpointercancel = () => (drag = null);
canvas.onpointerup = (e) => {
  if (
    drag &&
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6 &&
    (!mode || collections[mode]) &&
    w
  ) {
    let rect = canvas.getBoundingClientRect(),
      target = w.pick(
        ((e.clientX - rect.x) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.y) / rect.height) * 2,
      );
    if (target != null) mode ? inspect(target) : go(target);
  }
  drag = null;
};
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    zoom !== 1 &&
    !document.querySelector("dialog[open]")
  ) {
    resetLens();
    finish();
    return;
  }
  if (e.key === "Escape" && !document.querySelector("dialog[open]")) go(0);
});

function animate(now) {
  requestAnimationFrame(animate);
  if (now - last < 32) return;
  let dt = Math.min(0.09, (now - last) / 1000);
  last = now;

  const touring = mode === 4;
  if (touring && playing) {
    filmTime += dt;
    if (!opening || filmTime > 0.68)
      elapsed += (dt * Number($("pace").value)) / 0.84;
    if (filmTime >= 3.6) opening = false;
    if (elapsed >= 1) {
      elapsed -= 1;
      updateStep(step + 1);
    }
    dirty = true;
  }
  if (manual > 0 && touring) {
    manual = Math.max(0, manual - dt / 0.49);
    filmTime += dt;
    dirty = true;
  }
  if (!w || ((touring ? !playing && !manual : paused) && !dirty)) return;
  if (!paused && !touring) {
    t += dt;
    intro = Math.min(1, intro + dt / 6);
    if (intro === 1) $("skip").hidden = true;
  }
  const bicycle = mode === 5 && !teamView,
    display = mode === 2 || bicycle || mode === 1;
  const close =
    (mode === 0 || display || touring || collections[mode]) && zoom < 1;
  const follow = paused || (touring && !playing) ? 1 : 1 - Math.exp(-dt * 5);
  lensMix += ((close ? 1 : 0) - lensMix) * follow;
  if (opening) {
    let a = Math.max(0, Math.min(1, (filmTime - 1.04) / 2.56));
    lensMix = 1 - a * a * (3 - 2 * a);
  }
  const r = Math.min(1, Math.max(0, (intro - 0.34) / 0.66));
  const pull = r * r * (3 - 2 * r) * (1 - lensMix);
  const angle = yaw + 0.33 + Math.sin(t * 0.55) * 0.08;
  const mix = (near, far) => near + (far - near) * pull;
  const d = 21.2 * Math.max(1, canvas.clientHeight / canvas.clientWidth);
  const pan = yaw + 0.24 * Math.cos(t * 0.59);
  let focus =
    mode === 0 && pull < 0.999
      ? [
          mix(-0.5 + 8.4 * Math.sin(pan), d * Math.sin(angle) * Math.cos(0.42)),
          mix(2.15 + 0.28 * Math.sin(0.63 * t), d * Math.sin(0.42)),
          mix(-0.5 + 8.4 * Math.cos(pan), d * Math.cos(angle) * Math.cos(0.42)),
          mix(-0.5, 0),
          mix(1.59, 0.56),
          mix(-0.5, 0),
          33,
          15 * (1 - pull),
        ]
      : null;
  if (display) {
    const u = lensMix,
      ratio = canvas.clientWidth / canvas.clientHeight;
    const az =
      yaw +
      (bicycle ? 0.22 : 0.03) +
      0.19 * Math.sin((paused && t === 0 ? 2 : t) * 0.43);
    const r = (bicycle ? 11.55 : 12.9) * Math.max(1, 1.24 / ratio);
    const x = bicycle ? -0.64 : 0,
      y = bicycle ? 1.15 : 2.66;
    const near = bicycle ? 3.49 : 3.15;
    focus = [
      mix(x + Math.sin(az) * near, Math.sin(az) * r),
      mix(y + 0.37, bicycle ? 2.85 : 2.59),
      mix(Math.cos(az) * near, Math.cos(az) * r),
      u * x,
      mix(y, bicycle ? 1.69 : 1.92),
      0,
      33,
      5 + u * 11,
    ];
  }
  if (mode === 1) {
    detailBlend += ((secondary ? 1 : 0) - detailBlend) * follow;
    const v = detailBlend,
      u = lensMix;
    const wide =
      11.64 * Math.max(1, (1.22 * canvas.clientHeight) / canvas.clientWidth);
    const [x, y, z, r] = [1.24, 0.83 + 1.36 * v, 0.21, 7.93];
    const a = yaw + 0.09 + 0.124 * Math.sin(0.64 * t);
    const dist = mix(r, wide);
    focus = [
      x * u + Math.sin(a) * dist,
      mix(y + 0.48, 2.88),
      z * u + Math.cos(a) * dist,
      x * u,
      mix(y, 1.76),
      z * u,
      32,
      8 + u * 6,
    ];
  }
  if (collections[mode]) {
    const hall = mode === 7,
      u = lensMix;
    tracking += ((chosen ?? 1) - tracking) * follow;
    const x = u * (hall ? (tracking - 1) * 2.68 : 1.517 + 0.869 * tracking);
    const z = u * (hall ? 0.83 - 1.48 * Math.abs(tracking - 1) : 1.1);
    const a = yaw + 0.14 * Math.sin(0.49 * t);
    const radius = mix(
      hall ? 7.45 : 6.6,
      11.85 * Math.max(1, (1.28 * canvas.clientHeight) / canvas.clientWidth),
    );
    focus = [
      x + radius * Math.sin(a),
      mix(2.3, hall ? 2.8 : 3.68),
      z + radius * Math.cos(a),
      x,
      1.74,
      z,
      33,
      7 + u * 3,
      false,
      chosen,
    ];
  }
  w.draw(
    bicycle ? 6 : mode,
    touring ? filmTime : paused && t === 0 ? 2 : t,
    yaw,
    touring ? 1 - lensMix : zoom,
    touring
      ? manual
        ? step + (fromStep - step) * manual
        : Math.min(63, step + (reduced ? 0 : elapsed))
      : step,
    1,
    focus,
  );
  dirty = false;
}
requestAnimationFrame(animate);
let audio,
  timers = [];
function note(n) {
  audio ??= new AudioContext();
  audio.resume();
  let osc = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime;
  osc.frequency.value = 261.63 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][n] / 12);
  osc.type = "triangle";
  osc.connect(gain);
  gain.connect(audio.destination);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
  osc.start();
  osc.stop(now + 0.8);
  let k = $("keys").children[n];
  k.classList.add("hit");
  setTimeout(() => k.classList.remove("hit"), 170);
}
for (let [n, key] of [..."CDEFGABC"].entries()) {
  let b = document.createElement("button");
  b.textContent = key;
  b.onclick = () => note(n);
  $("keys").append(b);
}
$("music").onclick = () => $("secret").showModal();
document
  .querySelectorAll(".close")
  .forEach((b) => (b.onclick = () => b.parentElement.close()));
function stop() {
  timers.forEach(clearTimeout);
  timers = [];
  $("melody").textContent = "Play Ode to Joy";
}
$("secret").onclose = stop;
$("melody").onclick = () => {
  if (timers.length) return stop();
  $("melody").textContent = "Stop";
  note(2);
  [2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1].forEach((n, i) =>
    timers.push(setTimeout(() => note(n), 310 * (i + 1))),
  );
  timers.push(setTimeout(stop, 4800));
};
