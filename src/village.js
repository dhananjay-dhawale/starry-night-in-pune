import * as T from "three";
import {
  v,
  random as r,
  canvasTexture,
  group,
  box,
  ball,
  mesh,
  rod,
  spot,
  paving,
  oil,
  batch,
} from "./paint.js";
const base = import.meta.env.BASE_URL + "art/";
export function landscape(scene, day) {
  const town = group(scene),
    loader = new T.TextureLoader(),
    textures = {};
  function image(name) {
    if (!textures[name]) {
      const t = loader.load(base + name + ".webp");
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = T.MirroredRepeatWrapping;
      t.anisotropy = 4;
      textures[name] = t;
    }
    return textures[name];
  }
  const sky = mesh(
    scene,
    new T.CylinderGeometry(110, 110, 159, 96, 1, true),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false }),
    0,
    38,
    0,
  );
  const uv = sky.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 2 + 0.5);
  const hemi = new T.HemisphereLight(0xc2d8ff, 0xde9c88, 1.8),
    sun = new T.DirectionalLight(0xffdda2, 2.1);
  sun.position.set(-15, 22, 14);
  scene.add(hemi, sun);
  const facade = new T.MeshBasicMaterial({ map: image("wall") });
  const lamp = new T.MeshBasicMaterial({ color: 0xffdf86 });
  const stone = 0x8e95af,
    wood = 0x9c5531,
    trim = 0x583129,
    roof = 0xd95f35,
    brass = 0xffb442;
  function road(x, z, w, h) {
    let t = paving.clone();
    t.repeat.set(w / 6, h / 6);
    t.needsUpdate = true;
    box(town, new T.MeshLambertMaterial({ map: t }), x, -0.44, z, w, 0.88, h);
  }
  for (const side of [-1, 1]) road(0, side * 20, 74, 26);
  road(0, 0, 6, 14);
  const ripple = canvasTexture((c, n) => {
    c.fillStyle = "#115295";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 9500; i++) {
      let x = r() * n,
        y = r() * n;
      c.fillStyle =
        Math.cos(x / 41) > 0.95 && r() < 0.46
          ? "#ffd56c"
          : ["#608fc9", "#194c95", "#368fbc", "#253970", "#123e84"][i % 5];
      c.fillRect(x, y, r() * 24, 1 + r() * 3);
    }
  });
  ripple.repeat.set(12, 2);
  const river = mesh(
    scene,
    new T.PlaneGeometry(260, 22),
    new T.MeshBasicMaterial({ map: ripple }),
    0,
    -0.64,
    0,
  );
  river.rotation.x = -Math.PI / 2;
  function post(x, z) {
    rod(town, trim, [x, 0, z], [x, 2.54, z], 0.055);
    box(town, brass, x, 2.45, z, 0.39, 0.09, 0.39);
    box(town, lamp, x, 2.7, z, 0.27, 0.44, 0.27);
    mesh(town, new T.ConeGeometry(0.37, 0.32, 4), trim, x, 3.06, z);
    spot(scene, x, 2.72, z, 1.7);
  }
  for (let s of [-1, 1]) {
    box(town, stone, s * 2.9, 0.32, 0, 0.28, 0.65, 14);
    box(town, brass, s * 2.9, 0.67, 0, 0.32, 0.035, 14);
    for (let z = -6; z <= 6; z += 6) post(s * 2.88, z);
    for (let side of [-1, 1]) {
      box(town, stone, s * 15, 0.22, side * 7.1, 24, 0.44, 0.32);
      for (let i = 4; i <= 26; i += 5) post(i * s, 7.25 * side);
    }
  }
  function house(x, z, a, w, h) {
    let g = group(town, x, 0, z);
    g.rotation.y = a;
    box(g, 0xe5b981, 0, h / 2, -3, w, h, 6);
    mesh(g, new T.PlaneGeometry(w, h), facade, 0, h / 2, 0.016);
    box(g, trim, 0, h * 0.46, 0.13, w, 0.18, 0.46);
    for (let j of [-1, 1]) {
      box(
        g,
        roof,
        0,
        h + 0.54,
        -3 + j * 1.72,
        w + 0.42,
        0.25,
        3.88,
      ).rotation.x = j * 0.38;
      box(g, wood, j * (w / 2 - 0.1), h / 2, 0.06, 0.21, h, 0.2);
    }
    for (let i = 0; i < 26; i++)
      box(
        g,
        wood,
        (i / 25 - 0.5) * w,
        h + 0.6,
        -1.32,
        0.046,
        0.13,
        3.92,
      ).rotation.x = 0.38;
    box(g, trim, 0, h - 0.1, 0.44, w + 0.46, 0.25, 0.22);
  }
  for (let s of [-1, 1]) {
    for (let i = -4; i <= 4; i++)
      house(i * 7, 30 * s, s < 0 ? 0 : Math.PI, 7, 5 + r() * 5);
    for (let j of [-1, 1])
      for (let i = 0; i < 3; i++)
        house(23 * j, s * (11 + i * 7), (-j * Math.PI) / 2, 7, 5 + r() * 4);
  }
  house(-6.8, 20, Math.PI / 2, 9, 7.8);
  house(8, 20, -Math.PI / 2, 10, 7);
  house(-13, -18, Math.PI / 2, 10, 7);
  house(13, -19, -Math.PI / 2, 9, 6);

  const leaf = canvasTexture((c, n) => {
    for (let i = 0; i < 2200; i++) {
      const a = r() * 6.28,
        b = Math.sqrt(r()) * 0.45 * n;
      c.save();
      c.translate(n * 0.5 + b * Math.cos(a), n * 0.5 + b * Math.sin(a));
      c.rotate(a + 0.6 * r());
      c.fillStyle = [
        "#0b4e56",
        "#196950",
        "#629632",
        "#137369",
        "#95af49",
        "#166a52",
        "#15554c",
      ][i % 7];
      c.beginPath();
      c.ellipse(0, 0, 15 + r() * 20, 4 + r() * 8, 0, 0, 6.29);
      c.fill();
      c.strokeStyle = "#b8da6850";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-16, 0);
      c.lineTo(14, 2);
      c.stroke();
      c.restore();
    }
  });
  const leaves = [leaf, image("blossom")].map(
    (map) =>
      new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.35 }),
  );
  const quad = new T.PlaneGeometry();
  const shade = new T.MeshBasicMaterial({
    map: canvasTexture((c, n) => {
      let g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      g.addColorStop(0, "#061337ba");
      g.addColorStop(1, "#00123400");
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
    }, 64),
    transparent: true,
    depthWrite: false,
  });
  function shadow(x, z, w, h) {
    let m = mesh(town, quad, shade, x, 0.018, z);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, h, 1);
  }
  function tree(x, z, scale, pink) {
    shadow(x, z, 6, 5);
    let g = group(town, x, 0, z);
    g.scale.setScalar(scale);
    rod(g, trim, [0, 0, 0], [0.18, 3, 0], 0.19);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4,
        X = Math.cos(a) * 1.35,
        Z = Math.sin(a) * 1.35,
        Y = 3 + r() * 1.7;
      rod(g, trim, [0.1, 1.6, 0], [X, Y, Z], 0.082);
      for (let j = 0; j < 5; j++) {
        const m = mesh(
          g,
          quad,
          leaves[Number(pink && j % 3 === 0)],
          X + r() - 0.5,
          Y + r() - 0.5,
          Z + r() - 0.5,
        );
        m.scale.set(2.45, 2.18, 1);
        m.rotation.set(r() * 0.96 - 0.5, a + j * 1.21, r() * 0.8 - 0.4);
      }
    }
  }
  for (let j of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      tree(j * (15 + r() * 5), 10 + i * 2.4, 0.8 + r() * 0.55, j < 0);
    for (let i = 0; i < 6; i++)
      tree(j * (3 + i * 3), -27, 0.8 + r(), i % 3 === 0);
    tree(j * 5.6, 13, 1.22, j < 0);
    tree(j * 7, -12, 1.4, false);
    for (let i = 0; i < 23; i++) {
      let x = j * (3.4 + r() * 17),
        z = (i % 2 ? 1 : -1) * (7.7 + r() * 0.36);
      for (let q = 0; q < 2; q++) {
        let m = mesh(town, quad, leaves[1], x, 0.31, z);
        m.scale.set(1.1, 0.85, 1);
        m.rotation.y = q * 0.95;
      }
      for (let f = 0; f < 9; f++)
        ball(
          town,
          [0xffc933, 0xff4364, 0xfffcdf][i % 3],
          x + r() - 0.5,
          0.46 + r() * 0.3,
          z + r() * 0.3,
          0.082,
          0.09,
          0.08,
        );
    }
  }
  // Open pavilion with tiled floor and carved column profiles
  const pav = group(town, 0, 0, -18);
  for (let i = -4; i < 4; i++)
    for (let j = -4; j < 4; j++)
      box(
        pav,
        (i + j) % 2 ? 0x30314a : 0xffe4ac,
        i + 0.5,
        0.02,
        j + 0.5,
        1,
        0.04,
        1,
      );
  for (let x of [-3.78, 3.78])
    for (let z of [-3.78, 0, 3.78]) {
      rod(pav, wood, [x, 0, z], [x, 4.5, z], 0.17);
      for (let y of [0.14, 0.4, 0.61, 3.45, 3.75, 4.08])
        box(
          pav,
          y === 0.61 || y === 3.45 ? brass : wood,
          x,
          y,
          z,
          0.55,
          0.18,
          0.55,
        );
      for (let d of [-1, 1]) rod(pav, wood, [x, 3, z], [x + d, 4.26, z], 0.1);
    }
  box(pav, wood, 0, 4.23, 0, 8.7, 0.45, 8.7);
  box(pav, brass, 0, 4.37, 0, 9, 0.08, 9);
  mesh(pav, new T.ConeGeometry(6.85, 2.62, 4), roof, 0, 5.75, 0).rotation.y =
    Math.PI / 4;
  ball(pav, brass, 0, 7.19, 0, 0.24, 0.46, 0.24);
  for (let x of [-2.6, 2.6]) {
    rod(pav, trim, [x, 4, 3.5], [x, 3.15, 3.5], 0.025);
    ball(pav, lamp, x, 3, 3.5, 0.22, 0.33, 0.22);
    spot(scene, x, 3, -14.5, 1.8);
  }
  let knight = group(pav, 0, 0, -2);
  for (let [y, radius] of [
    [0.25, 0.9],
    [0.52, 0.75],
    [0.68, 0.84],
  ])
    mesh(
      knight,
      new T.CylinderGeometry(radius, radius, 0.26, 28),
      brass,
      0,
      y,
      0,
    );
  const outline = new T.Shape();
  [
    [-0.68, 0.75],
    [-0.64, 1.63],
    [-0.46, 2.2],
    [-0.1, 2.6],
    [0.02, 2.96],
    [0.23, 2.65],
    [0.86, 2.08],
    [0.7, 1.82],
    [0.19, 1.96],
    [0.15, 1.74],
    [0.63, 0.75],
  ].forEach(([x, y], i) => (i ? outline.lineTo(x, y) : outline.moveTo(x, y)));
  mesh(
    knight,
    new T.ExtrudeGeometry(outline, {
      depth: 0.42,
      bevelThickness: 0.09,
      bevelSize: 0.07,
    }),
    brass,
    0,
    0,
    -0.21,
  );
  ball(knight, trim, 0.21, 2.39, 0.31, 0.06, 0.06, 0.04);
  for (let [x, z] of [
    [0, -17],
    [-5, 19],
    [5, 18],
  ]) {
    let light = new T.PointLight(0xffb343, 24, 9);
    light.position.set(x, 3, z);
    scene.add(light);
  }

  for (const s of [-1, 1]) {
    for (let z of [16, 21, 24]) {
      const x = s < 0 ? -6.12 : 7.32;
      shadow(x, z, 3.5, 4);
      let pot = mesh(
        town,
        new T.CylinderGeometry(0.4, 0.29, 0.61, 9),
        roof,
        x,
        0.3,
        z,
      );
      for (let j = 0; j < 3; j++) {
        let m = mesh(town, quad, leaves[1], x, 0.92, z);
        m.rotation.y = j;
        m.scale.set(1.26, 1, 1);
      }
    }
    for (let i = 0; i < 90; i++) {
      let a = r() * 6.28,
        d = r() * 2.28;
      ball(
        town,
        i % 2 ? 0xffc28e : 0xdd616e,
        s * 5.6 + d * Math.cos(a),
        0.021,
        13 + d * Math.sin(a),
        0.06,
        0.009,
        0.034,
      );
    }
  }
  for (let z of [17, 22]) {
    shadow(5.9, z, 3, 3);
    mesh(
      town,
      new T.CylinderGeometry(0.62, 0.62, 0.08, 24),
      wood,
      5.9,
      0.87,
      z,
    );
    rod(town, trim, [5.9, 0, z], [5.9, 0.86, z], 0.07);
    ball(town, lamp, 5.9, 1.04, z, 0.073, 0.15, 0.073);
    spot(scene, 5.9, 1.04, z, 0.82);
    for (let s of [-1, 1]) {
      box(town, wood, 5.9, 0.47, z + s, 0.52, 0.08, 0.54);
      box(town, wood, 5.9, 0.84, z + s * 1.22, 0.52, 0.23, 0.06);
      for (let d of [-1, 1])
        for (let side of [-1, 1])
          rod(
            town,
            trim,
            [5.9 + 0.21 * d, 0, z + s + 0.21 * side],
            [5.9 + 0.21 * d, s === side ? 0.96 : 0.46, z + s + 0.21 * side],
            0.034,
          );
    }
  }
  for (let i = -5; i <= 5; i++)
    box(
      town,
      i % 2 ? 0xffc767 : 0xb84521,
      6.83,
      3.12,
      19.5 + i * 0.67,
      2.55,
      0.095,
      0.67,
    ).rotation.z = 0.24;
  for (let z of [-19, -16]) {
    box(town, brass, -12.87, 1.92, z, 0.15, 2.12, 2.62);
    const art = mesh(
      town,
      new T.PlaneGeometry(2.39, 1.92),
      new T.MeshBasicMaterial({ map: image(z === -19 ? "cover" : "study") }),
      -12.766,
      1.92,
      z,
    );
    art.rotation.y = Math.PI / 2;
  }
  for (let j of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      const z = i * 0.98;
      box(town, stone, j * 2.86, 0.45, z, 0.42, 0.94, 0.4);
      box(town, brass, j * 2.86, 0.92, z, 0.48, 0.09, 0.48);
    }
    for (let z of [-6, 0, 6]) {
      const a = new T.PointLight(0xffbd58, 10, 6);
      a.position.set(j * 2.4, 1.85, z);
      scene.add(a);
    }
  }
  for (let x of [-3.8, 3.8]) {
    shadow(x, -18, 3, 8);
    for (let j = -8; j <= 8; j++)
      box(pav, brass, j * 0.51, 4.05, x, 0.13, 0.28, 0.16);
  }
  batch(town);
  function theme(light) {
    sky.material.map = image(light ? "day" : "sky");
    sky.material.needsUpdate = true;
    hemi.intensity = light ? 2.56 : 1.68;
    sun.intensity = light ? 2.3 : 1.1;
    scene.fog = new T.FogExp2(
      light ? 0xbadcf0 : 0x345899,
      light ? 0.012 : 0.014,
    );
    river.material.color.set(light ? 0xffffff : 0xadc0ff);
  }
  theme(day);
  return {
    theme,
    update(camera, t) {
      sky.position.x = camera.position.x;
      sky.position.z = camera.position.z;
      ripple.offset.x = 0.008 * Math.sin(t * 0.6);
      ripple.offset.y = t * 0.009;
    },
  };
}
