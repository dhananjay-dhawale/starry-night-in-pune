import * as T from "three";
import { v, group, mesh, ball, rod, box, batch } from "./paint.js";
const skin = 0xb67451,
  hair = 0x201828,
  shirt = 0xffefcf,
  pants = 0x31466a,
  leather = 0x854526,
  gold = 0xe8aa5b;
export function traveler(scene) {
  const bike = group(scene),
    person = group(scene),
    torso = group(person);
  const wheels = [];
  for (let z of [-0.61, 0.61]) {
    let w = group(bike, 0, 0.35, z);
    wheels.push(w);
    mesh(
      w,
      new T.TorusGeometry(0.326, 0.029, 8, 32),
      hair,
      0,
      0,
      0,
    ).rotation.y = Math.PI / 2;
    for (let i = 0; i < 10; i++)
      rod(
        w,
        gold,
        [0, 0, 0],
        [0, 0.31 * Math.cos(i * 0.628), 0.31 * Math.sin(i * 0.628)],
        0.006,
      );
    batch(w);
  }
  const A = [0, 0.35, 0.61],
    B = [0, 0.32, 0],
    C = [0, 0.86, 0.18],
    D = [0, 0.88, -0.48],
    E = [0, 0.35, -0.61],
    F = [0, 1.07, -0.4];
  for (let [a, b] of [
    [A, B],
    [B, C],
    [C, A],
    [C, D],
    [D, B],
    [E, F],
  ])
    rod(bike, gold, a, b, 0.025);
  rod(bike, hair, [-0.3, 1.07, -0.4], [0.3, 1.07, -0.4], 0.022);
  ball(bike, leather, 0, 0.91, 0.18, 0.12, 0.043, 0.165);
  ball(bike, 0xff4e22, 0, 0.53, 0.66, 0.055, 0.04, 0.03);
  const head = group(torso, 0, 0.795, 0);
  ball(head, skin, 0, 0, 0, 0.14, 0.185, 0.15);
  ball(head, skin, 0, -0.02, -0.144, 0.028, 0.031, 0.029);
  ball(head, hair, 0, 0.086, 0.034, 0.161, 0.14, 0.153);
  for (let i = 0; i < 14; i++)
    ball(
      head,
      hair,
      Math.cos(i * 2.4) * 0.119,
      0.11 + 0.032 * Math.cos(i),
      0.033 + Math.sin(i * 2.4) * 0.115,
      0.068,
      0.084,
      0.07,
    );
  for (let s of [-1, 1]) {
    ball(head, skin, s * 0.14, -0.01, 0, 0.027, 0.049, 0.034);
    ball(head, hair, s * 0.055, 0.012, -0.14, 0.014, 0.01, 0.01);
  }
  rod(torso, skin, [0, 0.53, 0], [0, 0.71, 0], 0.084);
  mesh(
    torso,
    new T.CylinderGeometry(0.233, 0.189, 0.54, 12),
    shirt,
    0,
    0.306,
    0,
  ).scale.z = 0.68;
  ball(torso, shirt, 0, 0.552, 0, 0.247, 0.081, 0.155);
  ball(torso, pants, 0, 0, 0, 0.196, 0.137, 0.14);
  rod(torso, leather, [-0.22, 0.59, 0.083], [0.22, 0.026, 0.17], 0.031);
  box(torso, leather, 0.168, 0.09, 0.17, 0.265, 0.212, 0.103);
  box(torso, gold, 0.168, 0.105, 0.226, 0.035, 0.055, 0.014);
  batch(torso);
  const limbs = [-1, 1].map((s) => {
    let parts = [pants, pants, shirt, skin].map((color, i) =>
      mesh(
        person,
        new T.CylinderGeometry(
          [0.094, 0.068, 0.08, 0.047][i],
          [0.072, 0.05, 0.066, 0.032][i],
          1,
          10,
        ),
        color,
        0,
        0,
        0,
      ),
    );
    let shoe = ball(person, leather, 0, 0, 0, 0.072, 0.065, 0.15),
      hand = ball(person, skin, 0, 0, 0, 0.05, 0.062, 0.055);
    const link = (i, a, b) => {
      let m = parts[i],
        d = b.clone().sub(a);
      m.position.lerpVectors(a, b, 0.5);
      m.scale.y = d.length() + 0.035;
      m.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize());
    };
    return (a, ride, stride) => {
      let hip = v(s * 0.108, 0, 0),
        ankle = ride
          ? v(
              s * 0.14,
              -0.56 + 0.155 * Math.sin(a),
              -0.17 + 0.155 * Math.cos(a),
            )
          : v(
              s * 0.116,
              -0.807 + stride * 0.16 * Math.max(0, Math.sin(a)),
              stride * 0.32 * Math.cos(a),
            );
      let d = ankle.clone().sub(hip),
        knee = hip
          .clone()
          .lerp(ankle, 0.5)
          .addScaledVector(
            v(0, -d.z, d.y).normalize(),
            Math.sqrt(Math.max(0.0005, 0.405 ** 2 - d.lengthSq() / 4)),
          );
      link(0, hip, knee);
      link(1, knee, ankle);
      shoe.position.copy(ankle);
      shoe.position.z -= 0.055;
      let shoulder = v(s * 0.217, 0.52, ride ? -0.17 : 0),
        wrist = ride
          ? v(s * 0.276, 0.07, -0.58)
          : v(
              s * 0.265,
              -0.052 + 0.042 * stride,
              -0.06 - stride * 0.23 * Math.cos(a),
            );
      let elbow = shoulder.clone().lerp(wrist, 0.51);
      elbow.z += 0.09;
      elbow.x += s * 0.045;
      link(2, shoulder, elbow);
      link(3, elbow, wrist);
      hand.position.copy(wrist);
    };
  });
  const shadow = mesh(
    scene,
    new T.CircleGeometry(0.52, 20),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.34,
      color: 0x091124,
      depthWrite: false,
    }),
    0,
    0.055,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  let phase = 0;
  return {
    bike,
    person,
    animate(x, z, yaw, ride, dist, speed) {
      phase += dist * (ride ? 4.7 : 4.6);
      const stride = Math.min(1, Math.abs(speed) / 2);
      if (ride) {
        bike.position.set(x, 0, z);
        bike.rotation.y = yaw;
        for (const w of wheels) w.rotation.x -= dist / 0.35;
      }
      person.position.set(
        x,
        ride ? 1.006 : 0.902 + stride * 0.025 * Math.cos(2 * phase),
        z,
      );
      person.rotation.y = yaw;
      if (ride) person.translateZ(0.175);
      torso.rotation.x = ride ? -0.32 : 0;
      shadow.position.set(x, 0.055, z);
      limbs.forEach((fn, i) => fn(phase + i * Math.PI, ride, stride));
    },
  };
}
