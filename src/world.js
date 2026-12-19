import * as T from "three";
import { landscape } from "./village.js";
import { traveler } from "./traveler.js";
const $ = (id) => document.getElementById(id);
export function create({ day, active, openPanel, message, reduced }) {
  const canvas = $("world"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
  const camera = new T.PerspectiveCamera(58, 1, 0.055, 200),
    scene = new T.Scene();
  scene.background = new T.Color(0x173964);
  const land = landscape(scene, day),
    { bike, animate } = traveler(scene);
  bike.position.set(1.48, 0, 21.8);
  bike.rotation.y = 0.36;
  // An open timber casement between the painted study and the lane.
  const casement = new T.Group();
  const oak = new T.MeshStandardMaterial({ color: 0x99512e });
  for (let side of [-1, 1]) {
    const jamb = new T.Mesh(new T.BoxGeometry(0.3, 3, 0.24), oak);
    jamb.position.set(side * 1.08, 0, 0);
    casement.add(jamb);
    const rail = new T.Mesh(new T.BoxGeometry(2.44, 0.15, 0.34), oak);
    rail.position.set(0, side * 1.09, 0);
    casement.add(rail);
  }
  casement.position.set(0, 7.12, 28.42);
  scene.add(casement);
  const stops = [
    [0, 24, "Study", "terminal"],
    [-10, 11, "Almond grove", "about"],
    [-9, -17, "Gallery", "projects"],
    [0, -16, "Chess Pavilion", "chess-analytics"],
    [6, 19, "Riverside café", "connect"],
  ];
  let budget = 1650000,
    slow = 0,
    x = 0,
    z = 24,
    yaw = 0,
    speed = 0,
    riding = false,
    clock = 0,
    last = 0,
    flight = 0,
    near,
    look = 0;
  const keys = new Set(),
    pad = $("pad"),
    stick = pad.firstElementChild;
  let joyX = 0,
    joyY = 0,
    drag = null,
    joystick = null;
  function resize() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(budget / (w * h))),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 70 : 58;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);
  function allowed(a, b) {
    if (Math.abs(a) > 21 || Math.abs(b) > 27.5) return false;
    if (Math.abs(b) < 8.3 && Math.abs(a) > 2.26) return false;
    if (b > 14 && b < 26 && ((a > 7.25 && a < 14.7) || (a < -6.1 && a > -13.5)))
      return false;
    if (b < -11.9 && b > -25 && Math.abs(a) > 12.15 && Math.abs(a) < 19.7)
      return false;
    if (Math.hypot(a, b + 20) < 1.45) return false;
    if (
      Math.abs(Math.abs(a) - 3.78) < 0.62 &&
      [-14.22, -18, -21.78].some((t) => Math.abs(b - t) < 0.65)
    )
      return false;
    if (
      a > 5 &&
      a < 6.9 &&
      (Math.abs(b - 17) < 1.63 || Math.abs(b - 22) < 1.63)
    )
      return false;
    if (Math.abs(a) > 14 && b > 8.5) return false;
    return ![
      [5.6, 13],
      [7, -12],
    ].some(([cx, cz]) => Math.hypot(Math.abs(a) - cx, b - cz) < 0.64);
  }
  function reset() {
    keys.clear();
    joyX = joyY = speed = 0;
    drag = joystick = null;
    stick.style.transform = "";
  }
  addEventListener("blur", reset);
  function displace(a, b, dir) {
    for (let d of [1, -1, 0, 2, 3, 4]) {
      let X = a + Math.cos(dir + (d * Math.PI) / 2) * 1.15,
        Z = b - Math.sin(dir + (d * Math.PI) / 2) * 1.15;
      if (allowed(X, Z)) return [X, Z];
    }
    return [a, b];
  }
  function toggle() {
    flight = 0;
    speed = 0;
    if (riding) {
      [x, z] = displace(x, z, yaw);
      riding = false;
    } else {
      if (Math.hypot(bike.position.x - x, bike.position.z - z) > 3.3) {
        let [a, b] = displace(x, z, yaw);
        bike.position.set(a, 0, b);
        bike.rotation.y = yaw;
        message("Your bicycle is beside you. Press Ride to mount.");
        return;
      }
      x = bike.position.x;
      z = bike.position.z;
      riding = true;
    }
    reset();
  }
  function enter() {
    if (near) {
      if (riding) toggle();
      openPanel(near[3]);
    }
  }
  $("ride").onclick = toggle;
  $("action").onclick = enter;
  addEventListener("keydown", (e) => {
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (
      ![
        "w",
        "a",
        "s",
        "d",
        "arrowleft",
        "arrowright",
        "arrowup",
        "arrowdown",
        "b",
        "e",
        " ",
      ].includes(k)
    )
      return;
    if (k === " " && document.activeElement.tagName === "BUTTON") return;
    e.preventDefault();
    flight = 0;
    keys.add(k);
    if (e.repeat) return;
    if (k === "b") toggle();
    if (k === "e") enter();
  });
  addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = e.clientX;
    flight = 0;
  };
  canvas.onpointermove = (e) => {
    if (drag !== null) {
      yaw -= (e.clientX - drag) * 0.005;
      drag = e.clientX;
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  pad.onpointerdown = (e) => {
    joystick = e.pointerId;
    pad.setPointerCapture(joystick);
    flight = 0;
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (e.pointerId !== joystick) return;
    let b = pad.getBoundingClientRect(),
      dx = e.clientX - b.left - b.width / 2,
      dy = e.clientY - b.top - b.height / 2;
    let l = Math.max(38, Math.hypot(dx, dy));
    joyX = dx / l;
    joyY = -dy / l;
    stick.style.transform =
      "translate(" + joyX * 34 + "px," + -joyY * 34 + "px)";
  };
  pad.onlostpointercapture = () => {
    joyX = joyY = 0;
    joystick = null;
    stick.style.transform = "";
  };
  const down = (a, b) => Number(keys.has(a) || keys.has(b));
  const close = () =>
    Math.hypot(bike.position.x - x, bike.position.z - z) < 3.3;
  let lastHint = "";
  function hud() {
    near = stops.find(
      ([a, b]) => Math.hypot(x - a, z - b) < (a === 0 && b === 24 ? 2 : 4.2),
    );
    const touch = matchMedia("(pointer:coarse),(max-width:850px)").matches;
    const text = riding ? "Dismount" : close() ? "Ride" : "Call bike",
      state = [
        text,
        near?.[2],
        !!flight,
        Math.abs(z) < 8,
        z > 8 && Math.abs(x) < 5,
        touch,
      ].join("|");
    if (state === lastHint) return;
    lastHint = state;
    $("stop").textContent = flight
      ? ""
      : near?.[2] ||
        (Math.abs(z) < 8
          ? "Mutha bridge"
          : z > 8 && Math.abs(x) < 5
            ? "Chess Pavilion ↑"
            : "");
    $("action").hidden = !near || !!flight;
    $("action").textContent = near
      ? (touch ? "" : "E · ") +
        {
          terminal: "Terminal",
          about: "About",
          projects: "Projects",
          "chess-analytics": "Chess Analytics",
          connect: "Contact",
        }[near[3]]
      : "";
    $("ride").lastChild.textContent = (touch ? " " : " B · ") + text;
    $("hint").textContent = riding
      ? "W S　Pedal / brake　 ·　 A D　Steer"
      : "W A S D　 Walk　 ·　 Drag to look";
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = (now - last) * 0.001,
      dt = Math.min(0.105, elapsed);
    last = now;
    if (!active()) return;
    if (elapsed > 0.043) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow > 18 && budget > 570000) {
      budget = Math.max(550000, budget * 0.64);
      slow = 0;
      resize();
    }
    clock += dt;
    flight = Math.max(0, flight - Math.min(0.24, elapsed) / 4.4);
    let turn = down("a", "arrowleft") - down("d", "arrowright") - joyX;
    let drive = down("w", "arrowup") - down("s", "arrowdown") + joyY;
    if (Math.abs(turn) < 0.08) turn = 0;
    yaw += turn * dt * (riding ? 1.28 : 2.12);
    let target = keys.has(" ")
      ? 0
      : drive * (riding ? (drive < 0 ? 2.4 : 7.6) : 3.05);
    speed = T.MathUtils.damp(
      speed,
      target,
      riding ? (speed * drive < 0 ? 5 : 2.9) : 12,
      dt,
    );
    let dist = speed * dt,
      dx = -Math.sin(yaw) * dist,
      dz = -Math.cos(yaw) * dist;
    let ax = x,
      az = z;
    if (allowed(x + dx, z)) x += dx;
    if (allowed(x, z + dz)) z += dz;
    let moved = Math.hypot(x - ax, z - az);
    if (moved < 0.0001 && Math.abs(dist) > 0.001) speed = 0;
    animate(x, z, yaw, riding, moved * Math.sign(speed), speed);
    let d = camera.aspect < 1 ? 4.6 : 3.8;
    for (let t = 0.2; t < d; t += 0.17) {
      let X = x + Math.sin(yaw) * t,
        Z = z + Math.cos(yaw) * t;
      if (!allowed(X, Z) && Math.abs(Z) > 8.3) {
        d = Math.max(1.12, t - 0.22);
        break;
      }
    }
    const k = flight * flight * (3 - 2 * flight);
    camera.position.set(
      x + Math.sin(yaw) * d + Math.sin(k * Math.PI) * 2,
      2.04 + Math.min(1, d / 3) * 0.44 + 4.8 * k,
      z + Math.cos(yaw) * (d + 1.85 * k),
    );
    camera.lookAt(
      x - Math.sin(yaw) * 3,
      1.46 + k * 1.7,
      z - Math.cos(yaw) * (3 + 12 * k),
    );
    casement.visible = k > 0.4;
    land.update(camera, reduced.matches ? 0 : clock);
    hud();
    renderer.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () =>
    location.assign(import.meta.env.BASE_URL + "portfolio/"),
  );
  requestAnimationFrame(frame);
  return {
    reset,
    theme: land.theme,
    go(i, intro) {
      reset();
      if (riding) toggle();
      const [a, b] = stops[i];
      x = a;
      z = b;
      yaw = [0, -Math.PI / 2, Math.PI / 2, 0, Math.PI / 2][i];
      flight = intro ? 1 : 0;
      if (i === 2) x = -8;
      if (i === 4) {
        x = 4;
        z = 19;
      }
    },
  };
}
