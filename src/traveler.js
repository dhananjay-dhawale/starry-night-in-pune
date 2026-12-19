import * as T from "three";
import {
  canvasTexture,
  v,
  group,
  mesh,
  ball,
  rod,
  box,
  batch,
} from "./paint.js";
const skin = 0xb67451,
  hair = 0x201828,
  pants = 0x31466a,
  leather = 0x854526,
  gold = 0xe8aa5b;
export function traveler(scene) {
  const bike = group(scene),
    person = group(scene),
    torso = group(person);

  let loaded;
  const ready = new Promise((done) => (loaded = done));
  const linen = new T.TextureLoader().load(
    import.meta.env.BASE_URL + "art/jacket.webp",
    () => loaded(true),
    undefined,
    () => loaded(false),
  );
  linen.colorSpace = T.SRGBColorSpace;
  const shirt = new T.MeshLambertMaterial({
    map: linen,
    color: 0xffefd1,
    emissive: 0x351b0d,
  });
  const wheels = [];
  const metal = 0x373449;
  const crank = group(bike, 0, 0.32, 0);
  for (let s of [-1, 1]) {
    rod(crank, metal, [0, 0, 0], [s * 0.138, 0, 0], 0.024);
    rod(crank, gold, [s * 0.138, 0, 0], [s * 0.138, 0, 0.155 * s], 0.016);
    box(crank, metal, s * 0.143, 0, 0.155 * s, 0.115, 0.034, 0.082);
    rod(bike, metal, [s * 0.046, 0.35, 0.61], [s * 0.046, 0.32, 0], 0.014);
    rod(bike, metal, [s * 0.048, 0.35, -0.61], [s * 0.04, 0.82, -0.5], 0.016);
    rod(bike, leather, [s * 0.215, 1.07, -0.4], [s * 0.325, 1.07, -0.4], 0.027);
  }
  mesh(
    bike,
    new T.TorusGeometry(0.107, 0.014, 5, 26),
    metal,
    0.08,
    0.32,
    0,
  ).rotation.y = Math.PI / 2;
  rod(bike, metal, [0.08, 0.425, 0], [0.08, 0.4, 0.61], 0.009);
  rod(bike, metal, [0.08, 0.215, 0], [0.08, 0.31, 0.61], 0.009);
  box(bike, leather, 0, 0.786, 0.646, 0.232, 0.1, 0.305);
  box(bike, leather, 0, 0.749, 0.798, 0.221, 0.088, 0.028);
  box(
    bike,
    new T.MeshBasicMaterial({ color: 0xff4117 }),
    0,
    0.75,
    0.817,
    0.102,
    0.05,
    0.008,
  );
  for (let s of [-1, 1])
    rod(bike, metal, [s * 0.055, 0.35, 0.61], [s * 0.085, 0.76, 0.72], 0.011);

  for (let z of [-0.61, 0.61]) {
    let w = group(bike, 0, 0.35, z);
    wheels.push(w);
    mesh(
      w,
      new T.TorusGeometry(0.298, 0.008, 5, 40),
      0xfddb97,
      0,
      0,
      0,
    ).rotation.y = Math.PI / 2;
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

  for (let i = 0; i < 46; i++) {
    let a = i * 2.4,
      y = 0.025 + 0.073 * Math.sin(i * 1.6);
    const lock = ball(
      head,
      i % 3 ? 0x201c29 : 0x382733,
      Math.cos(a) * 0.142,
      y + 0.044,
      Math.sin(a) * 0.119 + 0.054,
      0.041,
      0.079,
      0.044,
    );
    lock.rotation.z = Math.cos(i) * 0.8;
  }
  for (let s of [-1, 1]) {
    ball(head, skin, s * 0.14, -0.01, 0, 0.027, 0.049, 0.034);
    ball(head, hair, s * 0.055, 0.012, -0.14, 0.014, 0.01, 0.01);
  }
  rod(torso, skin, [0, 0.53, 0], [0, 0.71, 0], 0.084);

  // Tailored shirt profile, loose hem, rolled collar and shoulder seams.
  const profile = [
    [0.165, 0.01],
    [0.209, 0.028],
    [0.211, 0.07],
    [0.183, 0.125],
    [0.202, 0.26],
    [0.231, 0.405],
    [0.239, 0.515],
    [0.214, 0.566],
    [0.09, 0.603],
  ];
  const shirtShape = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    28,
  );
  const pos = shirtShape.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    pos.setZ(
      i,
      z * 0.687 + 0.009 * Math.sin(41 * x + y * 12) * Math.cos(6 * y),
    );
  }
  shirtShape.computeVertexNormals();
  mesh(torso, shirtShape, shirt, 0, 0, 0);
  mesh(
    torso,
    new T.CylinderGeometry(0.102, 0.137, 0.067, 16),
    shirt,
    0,
    0.606,
    0,
  ).scale.z = 0.86;
  ball(torso, pants, 0, -0.012, 0, 0.197, 0.122, 0.141);
  const strap = new T.CatmullRomCurve3(
    [
      [-0.157, 0.565, -0.07],
      [-0.158, 0.585, 0.052],
      [-0.126, 0.527, 0.15],
      [0.05, 0.234, 0.157],
      [0.198, 0.102, 0.128],
    ].map((a) => v(...a)),
  );
  mesh(
    torso,
    new T.TubeGeometry(strap, 24, 0.026, 8, false),
    0x76351e,
    0,
    0,
    0,
  );
  const bag = group(torso, 0.172, 0.032, 0.158);
  bag.rotation.z = -0.11;
  box(bag, leather, 0, 0, 0, 0.316, 0.242, 0.107);
  box(bag, 0xc77d3a, 0, 0.049, 0.052, 0.325, 0.153, 0.034);
  box(bag, 0x6a351c, 0, -0.021, 0.072, 0.041, 0.138, 0.018);
  box(bag, gold, 0, -0.018, 0.084, 0.035, 0.031, 0.012);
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
    const cuff = mesh(
      person,
      new T.CylinderGeometry(0.082, 0.081, 0.064, 12),
      shirt,
      0,
      0,
      0,
    );
    const joint = ball(person, pants, 0, 0, 0, 0.076, 0.079, 0.076);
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
      let hip = v(s * 0.098, 0, 0),
        ankle = ride
          ? v(
              s * 0.14,
              -0.584 + 0.155 * Math.sin(a),
              -0.17 + 0.155 * Math.cos(a),
            )
          : v(
              s * 0.116,
              -0.807 +
                stride *
                  (0.14 * Math.max(0, Math.sin(a)) - 0.018 * Math.cos(2 * a)),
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
      joint.position.copy(knee);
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
      cuff.position.lerpVectors(shoulder, elbow, 0.88);
      cuff.quaternion.copy(parts[2].quaternion);
      link(3, elbow, wrist);
      hand.position.copy(wrist);
    };
  });
  const shadow = mesh(
    scene,
    new T.PlaneGeometry(1.05, 1.3),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.84,
      map: canvasTexture((c, n) => {
        let g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
        g.addColorStop(0, "#000000ff");
        g.addColorStop(0.4, "#000000ba");
        g.addColorStop(1, "#00000000");
        c.fillStyle = g;
        c.fillRect(0, 0, n, n);
      }, 64),
      color: 0x091124,
      depthWrite: false,
    }),
    0,
    0.055,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  const bikeShadow = shadow.clone();
  bikeShadow.scale.set(0.66, 1.88, 1);
  scene.add(bikeShadow);
  let phase = 0;
  return {
    bike,
    ready,
    person,
    animate(x, z, yaw, ride, dist, speed, lean) {
      phase += dist * (ride ? 2.95 : 4.6);
      crank.rotation.x = -phase;
      bike.rotation.order = "YXZ";
      bike.rotation.z = ride ? lean : 0;
      person.rotation.order = "YXZ";
      person.rotation.z = ride ? lean : 0;
      bikeShadow.position.set(
        ride ? x : bike.position.x,
        0.051,
        ride ? z : bike.position.z,
      );
      bikeShadow.rotation.order = "YXZ";
      bikeShadow.rotation.y = bike.rotation.y;
      const stride = Math.min(1, Math.abs(speed) / 2);
      if (ride) {
        bike.position.set(x, 0, z);
        bike.rotation.y = yaw;
        for (const w of wheels) w.rotation.x -= dist / 0.35;
      }
      person.position.set(
        x,
        ride ? 1.006 : 0.884 + stride * 0.018 * Math.cos(2 * phase),
        z,
      );
      person.rotation.y = yaw;
      if (ride) {
        person.translateZ(0.175);
        person.translateX(-Math.sin(lean));
      }
      torso.rotation.x = ride ? -0.32 : -0.05 * stride;
      torso.rotation.y = ride ? 0 : Math.sin(phase) * stride * 0.065;
      torso.rotation.z = ride ? 0 : Math.cos(phase) * stride * 0.035;
      shadow.position.set(x, 0.055, z);
      limbs.forEach((fn, i) => fn(phase + i * Math.PI, ride, stride));
    },
  };
}
