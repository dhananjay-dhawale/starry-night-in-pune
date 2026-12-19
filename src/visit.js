const $ = (s) => document.querySelector(s),
  body = document.body,
  base = import.meta.env.BASE_URL;
const dialog = $("dialog"),
  song = $("#piano"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
let scene,
  loading,
  auto,
  prior,
  day = false,
  notice,
  volume = 0.55,
  music = false,
  fade;
function message(t) {
  clearTimeout(notice);
  $("#message").textContent = t;
  notice = setTimeout(() => ($("#message").textContent = ""), 3000);
}
function audio() {
  clearInterval(fade);
  const active = music && !document.hidden;
  $("#sound").setAttribute("aria-pressed", String(music));
  $("#sound").ariaLabel = music ? "Mute piano" : "Enable piano";
  if (!active) {
    song.pause();
    return;
  }
  if (song.paused) {
    song.volume = 0;
    song.play().catch(() => {
      music = false;
      audio();
      message("Piano unavailable. Continue in silence.");
    });
  }
  let target = volume * (dialog.open ? 0.34 : 1);
  fade = setInterval(() => {
    song.volume += (target - song.volume) * 0.13;
    if (Math.abs(target - song.volume) < 0.005) {
      song.volume = target;
      clearInterval(fade);
    }
  }, 45);
}
$("#sound").onclick = () => {
  music = !music;
  audio();
};
$("#volume").oninput = (e) => {
  volume = Number(e.target.value);
  music = volume > 0;
  audio();
};
document.addEventListener("visibilitychange", () => {
  audio();
  scene?.reset();
});
function openPanel(id, push = true) {
  clearTimeout(auto);
  if (body.dataset.state === "room") $("#skip").textContent = "Enter village →";
  const panel = document.getElementById(id)?.closest("section");
  if (!panel) return;
  if (!dialog.open) prior = document.activeElement;
  dialog
    .querySelectorAll("section")
    .forEach((s) => s.classList.toggle("active", s === panel));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop =
    id === panel.id || id === "chess-analytics"
      ? 0
      : document.getElementById(id).offsetTop - 60;
  $("#close").focus({ preventScroll: true });
  scene?.reset();
  audio();
  if (push)
    history[location.hash ? "replaceState" : "pushState"](
      { panel: true },
      "",
      "#" + id,
    );
}
function closePanel() {
  if (dialog.open) dialog.close();
}
dialog.onclose = () => {
  if (dialog.open) return;
  if (location.hash) {
    if (history.state?.panel) history.back();
    else history.replaceState(null, "", location.pathname);
  }
  prior?.focus();
  audio();
};
$("#close").onclick = closePanel;
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX !== 0) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      closePanel();
  }
};
document.querySelectorAll("[data-open]").forEach(
  (el) =>
    (el.onclick = (e) => {
      e.preventDefault();
      openPanel(el.dataset.open);
    }),
);
window.onpopstate = () =>
  location.hash ? openPanel(location.hash.slice(1), false) : closePanel();
if (location.hash) openPanel(location.hash.slice(1), false);
window.addEventListener("pageshow", audio);
const portrait = matchMedia("(max-aspect-ratio: 9/10)");
portrait.addEventListener("change", setDay);
function setDay() {
  body.classList.toggle("day", day);
  $("#theme").textContent = day ? "Switch to night" : "Switch to day";
  if (body.dataset.state === "room")
    $("#desk").style.backgroundImage =
      "url(" +
      base +
      "art/" +
      (day ? "sunroom" : "study") +
      (portrait.matches ? "tall" : "") +
      ".webp)";
  scene?.theme(day);
}
$("#day").onclick = $("#theme").onclick = () => {
  day = !day;
  setDay();
};
function prepare() {
  return (loading ??= import("./world.js")
    .then(
      ({ create }) =>
        (scene = create({
          openPanel,
          day,
          message,
          reduced,
          active: () =>
            body.dataset.state === "play" && !dialog.open && !document.hidden,
        })),
    )
    .catch((err) => {
      console.error(err);
      return null;
    }));
}
function study(intro = false) {
  clearTimeout(auto);
  body.dataset.state = "room";
  setDay();
  $("#roomtext").textContent = intro
    ? "The study"
    : "The study · Explore the desk";
  $("#skip").textContent = intro ? "Skip intro →" : "Enter village →";
  $("#skip").focus();
  if (intro && !reduced.matches) auto = setTimeout(() => start(0, true), 4700);
  prepare();
}
$("#cup").onclick = (e) => {
  clearTimeout(auto);
  $("#skip").textContent = "Enter village →";
  e.target.classList.add("steam");
  message("A quiet coffee by the river.");
  setTimeout(() => $("#cup").classList.remove("steam"), 2100);
};
let entering = false;
async function start(i, flight = false) {
  if (entering) return;
  entering = true;
  clearTimeout(auto);
  $("#skip").textContent = "Opening…";
  const world = await prepare();
  if (world) await world.ready;
  entering = false;
  if (!world) {
    location.href = base + "portfolio/";
    return;
  }
  if (dialog.open) {
    $("#skip").textContent = "Enter village →";
    return;
  }
  world.go(i, flight && !reduced.matches);
  body.classList.toggle("arrival", flight && !reduced.matches);
  body.dataset.state = "play";
  $("#world").focus({ preventScroll: true });
}
$("#enter").onclick = () => study(true);
$("#skip").onclick = () => start(0);
document.querySelectorAll("[data-go]").forEach(
  (btn) =>
    (btn.onclick = () => {
      closePanel();
      const i = +btn.dataset.go;
      i ? start(i) : study();
    }),
);
window.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  if (e.key === "Escape") {
    if (body.dataset.state === "room") start(0);
    else openPanel("directory");
  }
});
