import { easel } from "./pigment.js";
import * as T from "three";
import { landscape } from "./village.js";
import { traveler } from "./traveler.js";
const $ = (id) => document.getElementById(id);
export function create({ day, active, openPanel, message, reduced }) {
  const canvas = $("world"),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
  const camera = new T.PerspectiveCamera(58, 1, 0.055, 200),
    scene = new T.Scene();
  scene.background = new T.Color(0x173964);
  const paint = easel(renderer),
    land = landscape(scene, day),
    { bike, animate, ready: riderReady } = traveler(scene);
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
    viewYaw = 0,
    boom = 4.55,
    lean = 0;

  let quiet = false,
    tap = 0;
  function setQuiet(next) {
    quiet = next;
    document.body.classList.toggle("quiet", quiet);
    $("quiet").setAttribute("aria-pressed", String(quiet));
    $("quiet").ariaLabel = quiet ? "Show controls" : "Hide controls";
    message(quiet ? "Press H or double-tap to show controls" : "");
  }
  $("quiet").onclick = () => setQuiet(!quiet);
  canvas.addEventListener("pointerdown", (e) => {
    const t = performance.now();
    if (t - tap < 310 && tap > 0) {
      setQuiet(!quiet);
      tap = 0;
    } else tap = t;
  });
  const keys = new Set(),
    pad = $("pad"),
    stick = pad.firstElementChild;
  let pitch = 0,
    dragY = 0;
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

  // Scenery solids block the lens. Low curbs and the river only block the rider.
  function solid(a, b, margin = 0.38) {
    const A = Math.abs(a),
      B = Math.abs(b);
    if (A > 23 - margin || B > 30 - margin) return true;
    if (b > 0) {
      if (
        b > 15.5 - margin &&
        b < 24.5 + margin &&
        a < -6.67 + margin &&
        a > -12.8 - margin
      )
        return true;
      if (
        b > 15 - margin &&
        b < 25 + margin &&
        a > 7.84 - margin &&
        a < 14 + margin
      )
        return true;
      if (Math.hypot(A - 5.6, b - 13) < 0.23 + margin) return true;
    } else {
      if (
        A > 12.83 - margin &&
        A < 19 + margin &&
        b < -12.9 + margin &&
        b > -24 - margin
      )
        return true;
      if (
        Math.hypot(A - 7, b + 12) < 0.25 + margin ||
        Math.hypot(a, b + 20) < 1.02 + margin
      )
        return true;
      if (
        Math.abs(A - 3.78) < 0.26 + margin &&
        [-14.22, -18, -21.78].some((t) => Math.abs(b - t) < 0.26 + margin)
      )
        return true;
    }
    if (
      Math.abs(A - 2.88) < margin + 0.1 &&
      [-6, 0, 6].some((t) => Math.abs(b - t) < margin + 0.1)
    )
      return true;
    return false;
  }
  function allowed(a, b) {
    const A = Math.abs(a),
      B = Math.abs(b);
    if (A > 21 || B > 27.4 || solid(a, b)) return false;
    if (B < 8.34 && A > 2.23) return false;
    if ((b > 8 && a > 13.8) || (b > 8 && a < -14)) return false;
    if (b < -8 && A > 18.7) return false;
    if (
      a > 4.95 &&
      a < 6.85 &&
      (Math.abs(b - 17) < 1.67 || Math.abs(b - 22) < 1.67)
    )
      return false;
    if (
      (Math.abs(a + 6.12) < 0.78 || Math.abs(a - 7.32) < 0.75) &&
      [16, 21, 24].some((t) => Math.abs(t - b) < 0.72)
    )
      return false;
    return true;
  }
  function reset() {
    keys.clear();
    joyX = joyY = speed = 0;
    drag = joystick = null;
    stick.style.transform = "";
  }
  addEventListener("blur", reset);
  function displace(a, b, dir) {
    for (let d of [1, -1, 0, 2, 0.5, -0.5, 1.5, -1.5]) {
      let X = a + Math.cos(dir + (d * Math.PI) / 2) * 1.15,
        Z = b - Math.sin(dir + (d * Math.PI) / 2) * 1.15;
      if (allowed(X, Z) && allowed((X + a) * 0.5, (Z + b) * 0.5)) return [X, Z];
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
    if (near && !flight) {
      if (riding) toggle();
      openPanel(near[3]);
    }
  }
  $("ride").onclick = toggle;
  $("action").onclick = enter;
  addEventListener("keydown", (e) => {
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === "h" && !e.repeat) {
      setQuiet(!quiet);
      return;
    }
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
    if (
      k === " " &&
      document.activeElement.tagName === "BUTTON" &&
      document.activeElement.matches(":focus-visible")
    )
      return;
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
    dragY = e.clientY;
    flight = 0;
  };
  canvas.onpointermove = (e) => {
    if (drag !== null) {
      yaw -= (e.clientX - drag) * 0.005;
      pitch = T.MathUtils.clamp(
        pitch + (e.clientY - dragY) * 0.002,
        -0.38,
        0.26,
      );
      dragY = e.clientY;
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
        Math.cos(yaw) > 0.65,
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
          : z > 8 && Math.abs(x) < 5 && Math.cos(yaw) > 0.65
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
    $("ride").querySelector("span").textContent = (touch ? "" : "B · ") + text;
    $("ride").classList.toggle("mounted", riding);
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
    yaw +=
      turn *
      dt *
      (riding ? 1.14 + Math.min(1, Math.abs(speed) / 5) * 0.46 : 2.12);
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
    const steps = Math.max(1, Math.ceil(Math.abs(dist) / 0.1));
    for (let i = 0; i < steps; i++) {
      if (allowed(x + dx / steps, z)) x += dx / steps;
      if (allowed(x, z + dz / steps)) z += dz / steps;
    }
    let moved = Math.hypot(x - ax, z - az);
    if (moved < 0.0001 && Math.abs(dist) > 0.001) speed = 0;
    lean = T.MathUtils.damp(lean, riding ? turn * speed * 0.028 : 0, 7, dt);
    animate(
      x,
      z,
      yaw,
      riding,
      moved * Math.sign(speed),
      moved / Math.max(0.001, dt),
      lean,
    );

    viewYaw +=
      Math.atan2(Math.sin(yaw - viewYaw), Math.cos(yaw - viewYaw)) *
      (1 - Math.exp(-dt * (reduced.matches ? 50 : 11)));
    const sn = Math.sin(viewYaw),
      cs = Math.cos(viewYaw),
      portrait = camera.aspect < 1;
    let desired = portrait ? 4.45 : riding ? 5.05 : 4.2;
    const offset = portrait ? 0 : 0.54;
    for (let t = 0.05; t < desired; t += 0.095) {
      const ox = sn * t + (cs * offset * t) / desired,
        oz = cs * t - (sn * offset * t) / desired;
      if (
        solid(x + ox, z + oz, 0.28) ||
        (Math.abs(Math.abs(x + ox) - 5.6) < 0.82 &&
          Math.abs(z + oz - 13) < 1.44)
      ) {
        desired = Math.max(0.19, t - 0.17);
        break;
      }
    }
    boom = Math.min(desired, T.MathUtils.damp(boom, desired, 5, dt));
    if (Math.abs(speed) > 0.1 && drag === null)
      pitch = T.MathUtils.damp(pitch, 0, 1.6, dt);
    const k = flight * flight * (3 - 2 * flight),
      side = offset * Math.min(boom / 4, 1);
    const lift = 1.88 * Math.max(0, 1 - boom / 2.6);
    camera.position.set(
      x + sn * boom + cs * side + Math.sin(k * Math.PI) * 1.8,
      1.87 + lift + 5.4 * k,
      z + cs * (boom + 1.38 * k) - sn * side,
    );
    camera.lookAt(
      x - sn * (2.4 + 10 * k) + cs * side * 0.73,
      1.67 + 1.5 * k - lift * 1.1,
      z - cs * (2.4 + 10 * k) - sn * side * 0.73,
    );
    camera.rotateX(pitch);
    casement.visible = k > 0.4;
    land.update(camera, reduced.matches ? 0 : clock);
    hud();
    paint(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () =>
    location.assign(import.meta.env.BASE_URL + "portfolio/"),
  );
  requestAnimationFrame(frame);
  return {
    ready: Promise.all([land.ready, riderReady]),
    reset,
    theme: land.theme,
    go(i, intro) {
      setQuiet(false);
      reset();
      if (riding) toggle();
      const [a, b] = stops[i];
      x = a;
      z = b;
      yaw = [0, 1.9, Math.PI / 2, 0, -Math.PI / 2][i];
      viewYaw = yaw;
      pitch = 0;
      boom = 4.2;
      flight = intro ? 1 : 0;
      if (i === 1) {
        x = -9;
        z = 10.3;
      }
      if (i === 2) x = -8;
      if (i === 3) {
        x = -1.5;
        z = -12.6;
      }
      if (i === 4) {
        x = 2.2;
        z = 19;
      }
    },
  };
}
