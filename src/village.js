import { sculpture } from "./sculpture.js";
import { waterfront } from "./river.js";
import * as T from "three";
import {
  random as r,
  canvasTexture,
  group,
  box,
  ball,
  mesh,
  rod,
  spot,
  glow,
  batch,
} from "./paint.js";
const base = import.meta.env.BASE_URL + "art/";
export function landscape(scene, day) {
  const pending = [];
  const town = group(scene),
    loader = new T.TextureLoader(),
    textures = {};
  function image(name) {
    if (!textures[name]) {
      let done;
      pending.push(new Promise((resolve) => (done = resolve)));
      const t = loader.load(
        base + name + ".webp",
        () => done(true),
        undefined,
        () => done(false),
      );
      t.colorSpace = T.SRGBColorSpace;
      t.wrapS = T.MirroredRepeatWrapping;
      t.anisotropy = 4;
      textures[name] = t;
    }
    return textures[name];
  }
  const sky = mesh(
    scene,
    new T.CylinderGeometry(110, 110, 320, 128, 36, true),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false }),
    0,
    33,
    0,
  );
  const uv = sky.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const h = (uv.getY(i) - 0.5) * 320;
    // Extend the upper paint over tall displays without a rim at the zenith.
    const t = (h + 10) / 69;
    uv.setXY(
      i,
      uv.getX(i) * 2 + 0.21,
      t < 0.78 ? t : 0.78 + 0.219 * (1 - Math.exp(-4.56 * (t - 0.78))),
    );
  }
  const hemi = new T.HemisphereLight(0xc2d8ff, 0xde9c88, 1.8),
    sun = new T.DirectionalLight(0xffdda2, 2.1);
  sun.position.set(-15, 22, 14);
  scene.add(hemi, sun);
  const facades = [image("wall"), image("wada")].map(
    (map) => new T.MeshBasicMaterial({ map }),
  );
  const panels = Array.from({ length: 4 }, (_, index) => {
    const geo = new T.PlaneGeometry(),
      uv = geo.attributes.uv;
    if (index)
      for (let i = 0; i < uv.count; i++)
        uv.setX(i, (index - 1 + 0.01 + uv.getX(i) * 0.98) / 3);
    return geo;
  });
  const lamp = new T.MeshBasicMaterial({ color: 0xffe885 });
  const taper = new T.CylinderGeometry(0.24, 0.145, 0.51, 6),
    cap = new T.ConeGeometry(0.337, 0.25, 6),
    warmLights = [];
  const stone = 0x676d96,
    wood = 0xb65c2a,
    trim = 0x583129,
    roof = 0xd95f35,
    brass = 0xffb442;
  const river = waterfront(scene, town, image);
  function post(x, z) {
    rod(town, trim, [x, 0, z], [x, 2.54, z], 0.055);
    for (const [h, s] of [
      [0.18, 0.15],
      [0.39, 0.11],
      [1.96, 0.086],
      [2.26, 0.12],
      [2.4, 0.17],
      [2.93, 0.26],
      [3.19, 0.063],
    ]) {
      ball(
        town,
        h < 2 ? trim : brass,
        x,
        h,
        z,
        s,
        s * (h === 0.18 ? 2 : 0.51),
        s,
      );
    }
    mesh(town, taper, lamp, x, 2.67, z);
    mesh(town, cap, trim, x, 3.045, z);
    for (let i = 0; i < 6; i++) {
      let a = (Math.PI * i) / 3,
        X = Math.sin(a),
        Z = Math.cos(a);
      rod(
        town,
        trim,
        [x + 0.15 * X, 2.415, z + 0.15 * Z],
        [x + 0.245 * X, 2.94, z + 0.245 * Z],
        0.016,
      );
    }
    spot(scene, x, 2.72, z, 1.85);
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
  function house(x, z, a, w, h, style = Math.floor(r() * 4)) {
    let g = group(town, x, 0, z);
    g.rotation.y = a;
    box(g, 0xe5b981, 0, h / 2, -3, w, h, 6);
    mesh(g, panels[style], facades[+!!style], 0, h / 2, 0.026).scale.set(
      w,
      h,
      1,
    );
    for (let side of [-1, 1]) {
      const cheek = mesh(
        g,
        panels[(style + 1) % 4],
        facades[+(style !== 3)],
        side * (w * 0.5 + 0.012),
        h / 2,
        -3,
      );
      cheek.rotation.y = (side * Math.PI) / 2;
      cheek.scale.set(6, h, 1);
    }
    box(g, trim, 0, h * 0.48, 0.29, w, 0.12, 0.63);
    for (let i = 0; i < 13; i++) {
      let u = w * (i / 12 - 0.5);
      box(g, wood, u, h * 0.53, 0.56, 0.055, 0.105 * h, 0.055);
    }
    box(g, wood, 0, h * 0.58, 0.56, w + 0.13, 0.074, 0.084);
    for (let j of [-1, 1]) {
      const u = j * w * 0.385;
      rod(g, trim, [u, h * 0.47, 0.51], [u, h * 0.37, 0.51], 0.019);
      ball(g, lamp, u, h * 0.36, 0.51, 0.14, 0.23, 0.14);
      ball(g, trim, u, h * 0.39, 0.51, 0.18, 0.065, 0.18);
      if (Math.abs(x) < 15 && Math.abs(z) < 26)
        spot(g, u, h * 0.36, 0.57, 1.58);
    }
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
    for (let i = -3; i <= 3; i++) {
      const h = 2.9 + r() * 2.3;
      if (i !== 0 || s === 1) house(i * 7, 31 * s, s < 0 ? 0 : Math.PI, 6.8, h);
    }
    for (let j of [-1, 1])
      for (let i = 0; i < 3; i++)
        if (i !== 1)
          house(23 * j, s * (11 + i * 7), (-j * Math.PI) / 2, 6, 4 + r() * 3);
  }
  house(-6.8, 20, Math.PI / 2, 9, 7.8, 0);
  house(8, 20, -Math.PI / 2, 10, 7, 1);
  house(-13, -18, Math.PI / 2, 10, 7, 2);
  house(13, -19, -Math.PI / 2, 9, 6, 3);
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
  // Displace only the free edges of the foliage. Derive phase from each
  // plant's position to keep neighboring branches moving together.
  const breeze = { value: 0 };
  for (const mat of leaves)
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.breeze = breeze;
      shader.vertexShader =
        "uniform float breeze;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float phase = dot(instanceMatrix[3].xz,vec2(.7,.4));
      transformed.x+=uv.y*.025*sin(breeze*1.2+phase);
      transformed.z+=uv.y*.017*cos(breeze+phase);
    #endif
    `,
        );
    };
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
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4,
        X = Math.cos(a) * 1.35,
        Z = Math.sin(a) * 1.35,
        Y = 3 + r() * 1.7;
      rod(g, trim, [0.1, 1.6, 0], [X, Y, Z], 0.082);
      for (let j = 0; j < 3; j++) {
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
    for (let i = 0; i < 4; i++)
      tree(j * (9 + i * 3), -27, 0.7 + r() * 0.42, i % 3 === 0);
    tree(j * 5.6, 13, 1.05, j < 0);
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

    ball(pav, lamp, x, 3, 3.5, 0.198, 0.29, 0.198);
    for (let j = 0; j < 6; j++) {
      const a = (Math.PI * j) / 3,
        dx = Math.cos(a) * 0.212,
        dz = Math.sin(a) * 0.212;
      rod(pav, trim, [x, 3.3, 3.5], [x + dx, 3, 3.5 + dz], 0.016);
      rod(pav, trim, [x + dx, 3, 3.5 + dz], [x, 2.7, 3.5], 0.016);
    }
    for (const y of [2.74, 3.26])
      ball(pav, brass, x, y, 3.5, 0.153, 0.074, 0.153);
    spot(scene, x, 3, -14.5, 1.8);
  }
  sculpture(pav);
  for (let [x, z] of [
    [0, -17],
    [-5, 19],
    [5, 18],
  ]) {
    let light = new T.PointLight(0xffcf80, 38, 10);
    light.position.set(x, 3, z);
    scene.add(light);
    warmLights.push(light);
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
      const a = new T.PointLight(0xffc47a, 6, 5);
      a.position.set(j * 2.4, 1.85, z);
      scene.add(a);
      warmLights.push(a);
    }
  }
  for (let x of [-3.8, 3.8]) {
    shadow(x, -18, 3, 8);
    for (let j = -8; j <= 8; j++)
      box(pav, brass, j * 0.51, 4.05, x, 0.13, 0.28, 0.16);
  }

  // Face the quays and the bridge sides with stone. Top-down UVs stretch
  // into vertical stripes on surfaces perpendicular to the road.
  const masonry = image("cobbles");
  const face = new T.MeshBasicMaterial({ map: masonry, color: 0x8784ae });
  for (let s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const m = mesh(town, quad, face, (j - 5.5) * 6, -0.35, s * 6.98);
      m.rotation.y = s > 0 ? Math.PI : 0;
      m.scale.set(6, 1, 1);
    }
    for (let j = 0; j < 4; j++) {
      const sidewall = mesh(town, quad, face, s * 3.022, 0.08, (j - 1.5) * 3.5);
      sidewall.rotation.y = (s * Math.PI) / 2;
      sidewall.scale.set(3.5, 1.36, 1);
    }
  }
  // Tall cypresses group the low houses into a layered skyline.
  const deep = [0x102957, 0x12384b, 0x175149, 0x2f664b, 0x41724a];
  for (let i = 0; i < 54; i++) {
    const side = i % 2 ? 1 : -1;
    const px = side * (i < 14 ? 4 + r() * 16 : 23 + r() * 6),
      pz = i < 14 ? -28 - r() * 2 : (i % 4 < 2 ? 1 : -1) * (10 + r() * 20);
    let height = 4 + r() * 8;
    for (let j = 0; j < 8; j++) {
      const h = height * (0.5 + r() * 0.5);
      let foliage = ball(
        town,
        deep[j % 5],
        px + r() * 1.16 - 0.58,
        h * 0.5,
        pz + r() * 1.1,
        h * 0.067,
        h * 0.55,
        h * 0.067,
      );
      foliage.rotation.z = (r() - 0.5) * 0.19;
    }
  }
  // A gold cornice, hand cut brackets and scalloped arches around the pavilion.
  for (let i = 0; i < 4; i++) {
    const edge = group(pav);
    edge.rotation.y = (i * Math.PI) / 2;
    for (let j = -14; j <= 14; j++) {
      let X = j * 0.288;
      box(edge, brass, X, 3.985, 4.16, 0.13, 0.165, 0.17);
      rod(edge, 0xe48736, [X, 4.46, 4.53], [X * 0.1, 6.86, 0.43], 0.048);
    }
    for (let side of [-1, 1]) {
      for (let j = 0; j < 11; j++) {
        const a = ((j / 10) * Math.PI) / 2;
        const x = side * (2.25 + 1.55 * Math.cos(a)),
          y = 2.58 + 1.43 * Math.sin(a);
        let piece = box(edge, wood, x, y, 3.82, 0.27, 0.38, 0.25);
        piece.rotation.z = side * 0.75;
        ball(edge, brass, x, y - 0.14, 3.98, 0.1, 0.13, 0.085);
      }
    }
  }
  const arch = new T.TorusGeometry(1.58, 0.19, 5, 18, Math.PI);
  // Riverside planting and cypress silhouettes. Vary plant heights and
  // direction across the bank so approaching either end reveals new layers.
  const blade = new T.ConeGeometry(0.052, 1, 4);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 420; i++) {
      const t = r() * 6.28,
        R = Math.sqrt(r()) * 1.95;
      const garden = i < 310;
      const x = s * (garden ? 5.6 + R * Math.cos(t) : 3.25 + r() * 17);
      const z = garden
        ? 13 + R * Math.sin(t)
        : (i % 2 ? 1 : -1) * (7.54 + r() * 0.72);
      const h = 0.18 + r() * 0.43;
      let m = mesh(
        town,
        blade,
        [0xc9a434, 0x8b9b32, 0x25624b, 0x397957][i % 4],
        x,
        h * 0.38,
        z,
      );
      m.scale.y = h;
      m.rotation.z = Math.cos(t) * 0.69;
      if (i % 7 === 0) {
        const col = [0xffd336, 0xe25057, 0xffddad][i % 3];
        for (let p = 0; p < 5; p++) {
          const a = p * 1.257;
          ball(
            town,
            col,
            x + 0.064 * Math.cos(a),
            h + 0.03 + 0.064 * Math.sin(a),
            z,
            0.046,
            0.048,
            0.047,
          );
        }
        ball(town, wood, x, h + 0.03, z + 0.019, 0.06, 0.06, 0.05);
      }
    }
    // Houses and low stone arcades carry the eye beyond the river bend.
    for (let i = -3; i <= 3; i++) {
      let g = group(town, 38 * s, 0, i * 3.4);
      g.rotation.y = Math.PI / 2;
      const stoneArch = arch;
      mesh(g, stoneArch, stone, 0, -0.65, 0);
      box(g, stone, 0, 1.15, 0, 3.41, 0.4, 1.06);
      if (i % 2 === 0) {
        ball(g, lamp, 0, 1.71, 0, 0.086, 0.16, 0.086);
        spot(g, 0, 1.71, 0, 1);
      }
    }
    for (let j = 0; j < 13; j++)
      house(47 * s, (j - 6) * 4.92, (-s * Math.PI) / 2, 5, 2.33 + r() * 4);
    // Balconies, strands of flowers, lantern brackets and hanging pots.
    for (let j = 0; j < 11; j++) {
      const z = 15.95 + j * 0.8,
        y = 4.12 - 0.48 * Math.sin((j / 10) * Math.PI);
      const x = s < 0 ? -6.02 : 7.21;
      let m = mesh(town, quad, leaves[j % 3 ? 0 : 1], x, y, z);
      m.scale.set(1.27, 0.92, 1);
      m.rotation.y = Math.PI * 0.5 + 0.21 * Math.sin(j);
      if (j % 3 === 0) {
        rod(town, trim, [x, y, z], [x - s * 0.26, y - 1.16, z], 0.023);
        ball(town, lamp, x - s * 0.26, y - 1.22, z, 0.105, 0.16, 0.105);
        spot(scene, x - s * 0.26, y - 1.22, z, 1.12);
      }
    }
  }
  // Small glowing seeds drifting over the gardens.
  const motes = new T.BufferGeometry();
  const p = new Float32Array(3 * 130);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = r() * 34 - 17;
    p[i + 1] = 0.22 + r() * 4.6;
    p[i + 2] = r() * 49 - 24;
  }
  motes.setAttribute("position", new T.BufferAttribute(p, 3));
  const pollen = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffda6a,
      map: glow,
      size: 0.142,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(pollen);
  batch(town);
  function theme(light) {
    sky.material.map = image(light ? "day" : "valley");
    sky.material.needsUpdate = true;
    hemi.intensity = light ? 2.62 : 1.58;
    warmLights.forEach(
      (l, i) => (l.intensity = light ? 0.35 : i === 0 ? 12 : i < 3 ? 36 : 4),
    );
    lamp.color.set(light ? 0xf2c577 : 0xffdf84);
    for (const o of scene.children)
      if (o.isSprite) o.material.opacity = light ? 0.09 : 0.54;
    sun.intensity = light ? 2.3 : 1.1;
    scene.fog = new T.FogExp2(
      light ? 0xbadcf0 : 0x183e87,
      light ? 0.012 : 0.014,
    );
    river.theme(light);
    sky.position.y = light ? -5 : 0;
  }
  theme(day);
  return {
    theme,
    ready: Promise.all(pending),
    update(camera, t) {
      sky.position.x = camera.position.x;
      sky.position.z = camera.position.z;
      river.update(t);
      breeze.value = t;
      pollen.position.set(
        0.45 * Math.sin(0.45 * t),
        0.18 * Math.cos(0.59 * t),
        0.46 * Math.cos(0.37 * t),
      );
      pollen.material.opacity = 0.77 + 0.16 * Math.cos(t);
      sky.rotation.y = 0.003 * Math.sin(t * 0.12);
    },
  };
}
