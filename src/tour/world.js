import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  V = T.Vector3;
// Warnsdorff ordering with a stable square-index tie break. The same
// ranking drives the solver, the move inspector and the marks on the board.
export function choices(path) {
  const used = new Set(path);
  const moves = (k) =>
    Array.from({ length: 64 }, (_, i) => i).filter(
      (i) =>
        !used.has(i) &&
        ((i % 8) - (k % 8)) ** 2 + ((i >> 3) - (k >> 3)) ** 2 === 5,
    );
  return moves(path.at(-1))
    .map((dest) => ({ dest, exits: moves(dest).length }))
    .sort((a, b) => a.exits - b.exits || a.dest - b.dest);
}
export function solve() {
  const path = [0];
  function walk() {
    if (path.length === 64) return true;
    for (const { dest: n } of choices(path)) {
      path.push(n);
      if (walk()) return true;
      path.pop();
    }
  }
  if (!walk()) throw Error("Missing tour");
  return path;
}
export function create(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(33, 1, 0.05, 110);
  // Tall strip lights and two overhead scrims reflected in the brass.
  const env = new T.Scene(),
    pm = new T.PMREMGenerator(renderer);
  env.background = new T.Color(0.012, 0.009, 0.009);
  for (const [x, y, z, w, h, power, blue] of [
    [-5, 3, 2, 1.8, 8, 7, 0.55],
    [4, 2, -3, 0.65, 9, 13, 0.4],
    [1, 6, 0, 6, 2, 3, 0.83],
    [1, 0, 6, 0.45, 6, 2.4, 0.74],
    [-2, 1, -6, 3, 5, 4, 0.34],
    [5, -1, 1, 1, 6, 1.5, 1.2],
    [-1, -5, 2, 6, 2, 0.75, 0.32],
  ]) {
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(power, power * (0.7 + blue * 0.25), power * blue),
      }),
    );
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    env.add(panel);
  }
  scene.environment = pm.fromScene(env, 0, 0.1, 30, { size: 256 }).texture;
  scene.environmentIntensity = 0.43;
  pm.dispose();
  for (let o of env.children) {
    o.geometry.dispose();
    o.material.dispose();
  }
  function light(c, x, y, z, n) {
    const l = new T.DirectionalLight(c, n);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xffe6bf, -5, 8, 3, 0.91);
  light(0xffbf6a, 1, 2, -5, 1.54);
  light(0x9db9fb, 5, 2, 1, 0.46);
  const spot = new T.SpotLight(0xffc880, 103, 15, 0.57, 0.95);
  spot.position.set(-2.2, 5, -2.8);
  scene.add(spot);
  function group(parent = scene) {
    let g = new T.Group();
    parent.add(g);
    return g;
  }
  function material(color, metalness = 0.1, roughness = 0.54) {
    return new T.MeshStandardMaterial({ color, metalness, roughness });
  }
  const gold = material(0xe5a44f, 0.97, 0.233),
    bright = material(0xffd68c, 0.94, 0.17),
    ink = material(0x121217, 0.44, 0.28),
    ivory = material(0xd3b98e, 0.16, 0.29),
    teal = material(0x11504c),
    red = material(0x83331b),
    edge = material(0x1b1411);
  const glow = new T.MeshBasicMaterial({ color: 0xffc356 });
  function mesh(p, g, m, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  function box(p, m, w, h, d, x = 0, y = 0, z = 0, r = 0) {
    return mesh(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  }
  function ball(p, m, r, ...pos) {
    return mesh(p, new T.SphereGeometry(r, 16, 12), m, ...pos);
  }
  function hoop(p, m, r, t, ...pos) {
    return mesh(p, new T.TorusGeometry(r, t, 8, 48), m, ...pos);
  }
  function cyl(p, m, r, h, x, y, z) {
    return mesh(p, new T.CylinderGeometry(r, r, h, 40), m, x, y, z);
  }
  function rod(p, m, r, a, b) {
    let v = new V(...a),
      d = new V(...b).sub(v),
      o = cyl(p, m, r, d.length(), ...v.addScaledVector(d, 0.5).toArray());
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
    return o;
  }
  function solid(p, m, points, d, b = 0.02) {
    let s = new T.Shape(points.map((pt) => new T.Vector2(...pt)));
    let geo = new T.ExtrudeGeometry(s, {
      depth: d,
      bevelSegments: 3,
      bevelThickness: b,
      bevelSize: b,
    });
    return mesh(p, geo, m, 0, 0, -d / 2);
  }
  function batch(g) {
    let by = new Map();
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert();
    g.traverse((o) => {
      if (o.isMesh) {
        let a = by.get(o.material) || [],
          geom = o.geometry.index
            ? o.geometry.toNonIndexed()
            : o.geometry.clone();
        a.push(geom.applyMatrix4(inv.clone().multiply(o.matrixWorld)));
        by.set(o.material, a);
      }
    });
    g.clear();
    by.forEach((a, m) => mesh(g, mergeGeometries(a), m));
  }
  const board = group();
  function wood(c) {
    let el = document.createElement("canvas");
    el.width = el.height = 256;
    let ctx = el.getContext("2d");
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 380; i++) {
      ctx.strokeStyle =
        "rgba(48,12,2," + (0.03 + (0.1 * (sin(i * 79) + 1)) / 2) + ")";
      ctx.beginPath();
      for (let j = 0; j <= 256; j += 4)
        ctx.lineTo(
          j,
          i * 0.75 +
            sin(j * 0.025 + i * 0.02) * 4 +
            sin(i * 171 + j * 0.15) * 0.6,
        );
      ctx.stroke();
    }
    let t = new T.CanvasTexture(el);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    let m = material(0xffffff, 0.28, 0.285);
    m.map = t;
    m.bumpMap = t;
    m.bumpScale = 0.033;
    return m;
  }
  const dark = wood("#0d0b0c"),
    pale = wood("#684937");
  box(board, edge, 8.75, 0.48, 8.75, 0, -0.39, 0, 0.13);
  box(board, gold, 8.77, 0.06, 8.77, 0, -0.43, 0, 0.025);
  box(board, dark, 8.66, 0.25, 8.66, 0, -0.2, 0, 0.05);
  box(board, gold, 8.14, 0.06, 8.14, 0, -0.072, 0);
  box(board, ink, 8.06, 0.08, 8.06, 0, -0.06, 0);
  for (let x of [-4.18, 4.18])
    for (let z of [-4.18, 4.18]) {
      cyl(board, bright, 0.061, 0.03, x, -0.064, z);
      cyl(board, gold, 0.12, 0.17, x, -0.66, z);
    }
  batch(board);
  const pos = (i) => [(i % 8) - 3.5, (i >> 3) - 3.5],
    tileGeo = new T.BoxGeometry(0.993, 0.17, 0.993);
  const tiles = Array.from({ length: 64 }, (_, i) => {
    let [x, z] = pos(i);
    return mesh(scene, tileGeo, (i + (i >> 3)) % 2 ? dark : pale, x, -0.075, z);
  });
  const knight = group();
  // Cast metalwork. Each cross-section follows the tangent of the spine.
  function loft(p, m, points, n = 48) {
    const curve = new T.CatmullRomCurve3(
      points.map(([x, y]) => new V(x, y, 0)),
    );
    const radii = new T.CatmullRomCurve3(
      points.map(([, , r, d]) => new V(r, d, 0)),
      false,
      "catmullrom",
    );
    const vertices = [],
      indices = [],
      cols = 36;
    for (let i = 0; i <= n; i++) {
      const c = curve.getPoint(i / n),
        v = curve.getTangent(i / n),
        r = radii.getPoint(i / n);
      for (let j = 0; j < cols; j++) {
        const a = (j * 2 * pi) / cols,
          dx = cos(a) * r.x;
        vertices.push(c.x - v.y * dx, c.y + v.x * dx, sin(a) * r.y);
        if (i) {
          let a = (i - 1) * cols + j,
            b = (i - 1) * cols + ((j + 1) % cols);
          indices.push(a, b, a + cols, b, b + cols, a + cols);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "uv",
      new T.BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2),
    );
    geo.setIndex(indices);
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    return mesh(p, geo, m);
  }
  function line(p, m, pts, r) {
    let curve = new T.CatmullRomCurve3(pts.map((pt) => new V(...pt)));
    return mesh(
      p,
      new T.TubeGeometry(curve, Math.max(14, pts.length * 5), r, 10, false),
      m,
    );
  }
  function turned(p, m, pts) {
    return mesh(
      p,
      new T.LatheGeometry(
        pts.map((pt) => new T.Vector2(...pt)),
        88,
      ),
      m,
    );
  }
  const enamel = material(0x100e0d, 0.58, 0.21),
    steel = material(0x544235, 0.91, 0.29);
  function foot(g) {
    turned(g, enamel, [
      [0, 0],
      [0.76, 0],
      [0.79, 0.04],
      [0.79, 0.115],
      [0.765, 0.16],
      [0.73, 0.19],
      [0.71, 0.245],
      [0.65, 0.28],
      [0.62, 0.31],
      [0.59, 0.38],
      [0.53, 0.45],
      [0.53, 0.54],
      [0, 0.54],
    ]);
    for (let [r, y, t] of [
      [0.785, 0.054, 0.016],
      [0.777, 0.146, 0.021],
      [0.724, 0.218, 0.019],
      [0.654, 0.304, 0.029],
      [0.548, 0.466, 0.016],
      [0.54, 0.52, 0.025],
    ])
      hoop(g, bright, r, t, 0, y, 0).rotation.x = pi / 2;
    turned(g, gold, [
      [0.75, 0.17],
      [0.735, 0.204],
      [0.72, 0.24],
      [0.655, 0.289],
    ]);
    for (let j = 0; j < 60; j++) {
      let a = (j * pi) / 30;
      box(
        g,
        gold,
        0.024,
        0.062,
        0.015,
        0.792 * sin(a),
        0.101,
        0.792 * cos(a),
      ).rotation.y = a;
    }
  }
  foot(knight);
  const gears = [];
  function cog(parent, x, y, z, r, teeth, rate, metal = gold) {
    const g = group(parent);
    g.position.set(x, y, z);
    hoop(g, metal, r * 0.8, r * 0.117);
    hoop(g, bright, r * 0.67, r * 0.025, 0, 0, r * 0.073);
    const hub = cyl(g, steel, r * 0.31, r * 0.36, 0, 0, 0);
    hub.rotation.x = pi / 2;
    for (let s of [-1, 1])
      hoop(g, bright, r * 0.214, 0.016, 0, 0, s * r * 0.188);
    for (let j = 0; j < teeth; j++) {
      let a = (j * 2 * pi) / teeth;
      box(
        g,
        metal,
        (3 * r) / teeth,
        0.18 * r,
        0.16 * r,
        0.919 * r * cos(a),
        0.919 * r * sin(a),
        0,
        0.005,
      ).rotation.z = a - pi / 2;
    }
    for (let i = 0; i < 6; i++)
      box(g, metal, r * 1.52, r * 0.09, r * 0.098, 0, 0, 0, 0.005).rotation.z =
        (i * pi) / 6;
    batch(g);
    gears.push([g, rate]);
    return g;
  }
  // Bicycle wheel, curved fork and articulated chain along the crest.
  const hubX = 0.18,
    hubY = 2.04;
  for (let [r, m, w] of [
    [0.705, gold, 0.055],
    [0.647, bright, 0.014],
    [0.77, enamel, 0.026],
  ])
    hoop(knight, m, r, w, hubX, hubY, 0);
  for (let i = 0; i < 24; i++) {
    let a = (i * pi) / 12;
    rod(
      knight,
      i % 2 ? gold : bright,
      0.009,
      [
        hubX + 0.09 * cos(a + 0.62),
        hubY + 0.09 * sin(a + 0.62),
        i % 2 ? 0.055 : -0.055,
      ],
      [hubX + 0.69 * cos(a), hubY + 0.69 * sin(a), 0],
    );
  }
  cog(knight, hubX, hubY, 0, 0.19, 16, 0.22);
  cog(knight, 0.05, 0.937, 0, 0.45, 30, 0.19);
  cog(knight, 0.603, 0.676, 0, 0.201, 14, -0.407);
  const arch = new T.CatmullRomCurve3(
    [
      [0.45, 0.49],
      [0.09, 0.61],
      [-0.278, 0.925],
      [0.19, 1.269],
      [0.712, 1.515],
      [0.98, 2.073],
      [0.804, 2.568],
      [0.37, 2.84],
      [-0.18, 2.828],
      [-0.41, 2.72],
    ].map(([x, y]) => new V(x, y, 0)),
  );
  for (let j = 0; j < 30; j++) {
    let v = arch.getPointAt(j / 30),
      u = arch.getPointAt((j + 1) / 30);
    for (let s of [-1, 1]) {
      const zz = s * (j % 2 ? 0.144 : 0.119);
      rod(knight, gold, 0.041, [v.x, v.y, zz], [u.x, u.y, zz]);
      ball(knight, bright, 0.065, v.x, v.y, zz).scale.z = 0.54;
      ball(knight, enamel, 0.032, v.x, v.y, s * 0.172).scale.z = 0.55;
      ball(knight, gold, 0.016, v.x, v.y, s * 0.188);
    }
    cyl(knight, steel, 0.047, 0.259, v.x, v.y, 0).rotation.x = pi / 2;
  }
  loft(knight, gold, [
    [0.32, 0.42, 0.015, 0.07],
    [-0.21, 0.57, 0.17, 0.22],
    [-0.42, 0.97, 0.135, 0.17],
    [-0.19, 1.41, 0.077, 0.115],
    [0.12, 1.86, 0.043, 0.09],
    [0.2, 2.04, 0.002, 0.01],
  ]);
  loft(knight, gold, [
    [-1.137, 1.939, 0.008, 0.01],
    [-1.046, 1.974, 0.149, 0.169],
    [-0.87, 2.09, 0.139, 0.158],
    [-0.607, 2.3, 0.185, 0.213],
    [-0.407, 2.49, 0.292, 0.249],
    [-0.14, 2.57, 0.267, 0.23],
    [0.138, 2.645, 0.155, 0.145],
    [0.445, 2.665, 0.005, 0.01],
  ]);
  for (let s of [-1, 1]) {
    let ear = loft(
      knight,
      gold,
      [
        [-0.28, 2.59, 0.1, 0.047],
        [-0.2, 2.815, 0.094, 0.065],
        [-0.213, 3.051, 0.004, 0.004],
      ],
      18,
    );
    ear.position.z = 0.122 * s;
    ball(knight, gold, 0.198, -0.352, 2.4, s * 0.135).scale.set(
      0.94,
      0.99,
      0.67,
    );
    ball(knight, enamel, 0.066, -0.635, 2.428, s * 0.171).scale.set(
      1,
      0.72,
      0.74,
    );
    ball(knight, bright, 0.029, -0.65, 2.432, s * 0.216);
    ball(knight, ink, 0.037, -1.052, 2.015, s * 0.162).scale.set(1, 0.67, 0.5);
    line(
      knight,
      bright,
      [
        [-0.745, 2.46, 0.136 * s],
        [-0.622, 2.515, 0.206 * s],
        [-0.51, 2.512, 0.244 * s],
      ],
      0.025,
    );
    line(
      knight,
      enamel,
      [
        [-1.145, 1.922, 0.09 * s],
        [-1.02, 1.916, 0.167 * s],
        [-0.9, 1.983, 0.136 * s],
      ],
      0.013,
    );
    line(
      knight,
      bright,
      [
        [-0.982, 2.19, 0.056 * s],
        [-0.934, 2.126, 0.165 * s],
        [-0.814, 1.975, 0.121 * s],
      ],
      0.021,
    );
    line(
      knight,
      bright,
      [
        [-0.85, 2.031, 0.127 * s],
        [-0.455, 2.296, 0.25 * s],
        [-0.16, 2.794, 0.127 * s],
      ],
      0.018,
    );
    line(
      knight,
      gold,
      [
        [-0.45, 2.342, 0.227 * s],
        [0.166, 2.043, 0.08 * s],
        [-0.196, 1.452, 0.097 * s],
        [-0.424, 0.86, 0.135 * s],
        [-0.3, 0.527, 0.212 * s],
      ],
      0.027,
    );
    line(
      knight,
      bright,
      [
        [0.375, 0.52, 0.159 * s],
        [-0.201, 0.612, 0.202 * s],
        [-0.48, 0.978, 0.171 * s],
        [-0.17, 1.464, 0.113 * s],
      ],
      0.013,
    );
    ball(knight, bright, 0.045, -0.456, 2.303, 0.259 * s);
  }
  for (const [g] of gears) knight.remove(g);
  batch(knight);
  for (const [g] of gears) knight.add(g);
  const outfits = group(),
    colors = [red, teal, material(0x854659), ivory, gold];
  const rail = group(outfits),
    jackets = [];
  const walnut = wood("#4a2011");
  const pearl = material(0xefe6cb, 0.22, 0.28);
  // A repeating twill with two directions of weave and a faint chalk stripe.
  function wool(c, stripe) {
    const a = document.createElement("canvas");
    a.width = a.height = 256;
    const ctx = a.getContext("2d"),
      data = ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const k = (x + y * 256) * 4,
          twist = sin(((x + (x % 64 < 32 ? y : -y)) * pi) / 4);
        let v = 185 + 32 * twist + 15 * cos((y * pi) / 2) + 18 * sin(k * 37.4);
        if (stripe && x % 32 < 2) v += 73;
        data.data.set([v, v, v, 255], k);
      }
    ctx.putImageData(data, 0, 0);
    const tex = new T.CanvasTexture(a);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(5, 3);
    tex.anisotropy = 8;
    return new T.MeshPhysicalMaterial({
      color: c,
      map: tex,
      bumpMap: tex,
      bumpScale: 0.008,
      side: T.DoubleSide,
      roughness: 0.91,
      sheen: 0.53,
      sheenColor: 0xb9a689,
      sheenRoughness: 0.61,
    });
  }
  const linen = wool(0xfff1d5),
    silk = new T.MeshPhysicalMaterial({
      color: 0x151414,
      roughness: 0.44,
      side: T.DoubleSide,
      sheen: 0.65,
      sheenColor: 0x918270,
    });
  const tailoring = [wool(0x985232), wool(0x15202d, true), wool(0x23473d)];
  function fabric(p, m, nu, nv, fn) {
    let geo = new T.PlaneGeometry(1, 1, nu, nv),
      attr = geo.attributes.position;
    for (let i = 0; i <= nv; i++)
      for (let j = 0; j <= nu; j++)
        attr.setXYZ(i * (nu + 1) + j, ...fn(j / nu, i / nv));
    geo.computeVertexNormals();
    return mesh(p, geo, m);
  }
  function panel(p, m, corners, bulge = 0.02) {
    const [a, b, c, d] = corners.map((x) => new V(...x));
    fabric(p, m, 14, 18, (u, v) => {
      let l = a.clone().lerp(d, v),
        r = b.clone().lerp(c, v);
      let q = l.lerp(r, u);
      q.z += bulge * sin(pi * u) * sin(pi * v);
      return q.toArray();
    });
  }
  for (let side of [-1, 1]) {
    let x = side * 3.82;
    cyl(rail, enamel, 0.29, 0.11, x, 0.095, 0);
    cyl(rail, gold, 0.305, 0.046, x, 0.151, 0);
    cyl(rail, gold, 0.057, 2.37, x, 2.49, 0);
    cyl(rail, steel, 0.093, 1.45, x, 0.82, 0);
    for (let y of [0.2, 0.32, 1.47, 1.55, 3.58, 3.71])
      cyl(rail, bright, 0.106, 0.047, x, y, 0);
    ball(rail, gold, 0.117, x, 3.78, 0);
    ball(rail, bright, 0.083, x, 3.95, 0);
  }
  rod(rail, gold, 0.044, [-3.97, 3.78, 0], [3.97, 3.78, 0]);
  batch(rail);
  for (let j = 0; j < 3; j++) {
    let holder = group(outfits),
      p = group(holder),
      m = tailoring[j],
      lapel = j === 1 ? silk : m;
    holder.position.set((j - 1) * 2.36, 3.78, 0);
    p.position.y = -3.78;
    jackets.push(holder);
    line(
      p,
      bright,
      [
        [0.103, 3.762, 0],
        [0.09, 3.85, 0],
        [0, 3.89, 0],
        [-0.106, 3.824, 0],
        [-0.087, 3.716, 0],
        [0, 3.625, 0],
        [0, 3.404, 0],
      ],
      0.021,
    );
    cyl(p, gold, 0.052, 0.1, 0, 3.472, 0);
    line(
      p,
      walnut,
      [
        [-0.723, 2.97, 0],
        [-0.49, 3.092, 0],
        [0, 3.31, 0],
        [0.49, 3.092, 0],
        [0.723, 2.97, 0],
      ],
      0.072,
    );
    // Taper from the padded shoulders to the waist. Form the lapel opening on both fronts.
    let body = (u, v) => {
      let cut =
        0.013 + 0.42 * Math.max(0, 1 - 1.84 * v) + 0.16 * Math.pow(v, 12);
      let a = cut + (2 * pi - 2 * cut) * u,
        q = sin(a),
        h = cos(a);
      let fold =
        (sin(13 * a + v * 2) +
          0.62 * cos(22 * a - v * 4) +
          0.36 * sin(33 * a + v * 5)) *
        (0.004 + 0.013 * v * v);
      let x = (0.722 - 0.081 * sin(v * pi) + fold) * q;
      let z =
        (0.234 + 0.075 * sin(pi * v) + fold) * h +
        0.012 * sin(26 * v + q * 5) * sin(pi * v) ** 4;
      return [
        x,
        3.355 -
          2.78 * v -
          0.226 * Math.abs(q) ** 1.6 * (1 - v) ** 6 +
          0.044 * cos(a * 2) * v ** 12 +
          0.012 * sin(a * 6) * v ** 8,
        z,
      ];
    };
    fabric(p, m, 112, 58, body);
    fabric(p, m, 112, 12, (u, v) => {
      let [x, y, z] = body(u, 0);
      return [x * (1 - v), y + (0.075 + 0.142 * Math.abs(x)) * v, z * (1 - v)];
    });
    line(
      p,
      m,
      Array.from({ length: 55 }, (_, i) => body(i / 54, 1)),
      0.014,
    );
    // Shirt and four-in-hand tie.
    panel(
      p,
      linen,
      [
        [-0.21, 3.39, 0.23],
        [0.21, 3.39, 0.23],
        [0.11, 1.88, 0.306],
        [-0.11, 1.88, 0.306],
      ],
      0.037,
    );
    panel(p, j === 1 ? red : silk, [
      [-0.046, 3.154, 0.302],
      [0.046, 3.154, 0.302],
      [0.049, 1.88, 0.34],
      [-0.049, 1.88, 0.34],
    ]);
    panel(p, j === 1 ? red : silk, [
      [-0.1, 3.219, 0.325],
      [0.1, 3.219, 0.325],
      [0.04, 3.056, 0.368],
      [-0.04, 3.056, 0.368],
    ]);
    for (let side of [-1, 1]) {
      let s = side;
      const sleeve = (u, v) => {
        let a = u * 2 * pi,
          radius =
            0.162 +
            0.035 * (1 - v) +
            0.006 * sin(7 * a + 4 * v) +
            0.012 * cos(36 * v + sin(a) * 3) * sin(v * pi) ** 4;
        return [
          s * (0.638 + 0.265 * v + 0.057 * sin(pi * v)) + radius * sin(a),
          3.055 - 2.29 * v + 0.064 * cos(a) * v - 0.051 * s * sin(a),
          radius * 1.07 * cos(a) + 0.096 * v - 0.082 * sin(pi * v),
        ];
      };
      fabric(p, m, 44, 72, sleeve);
      fabric(p, m, 44, 14, (u, v) => {
        let [x, y, z] = sleeve(u, 0);
        return [
          x * (1 - v) + s * 0.503 * v,
          y + 0.155 * sin((v * pi) / 2),
          z * (1 - v),
        ];
      });
      line(
        p,
        m,
        Array.from({ length: 33 }, (_, i) => sleeve(i / 32, 1)),
        0.018,
      );
      cyl(p, linen, 0.145, 0.107, s * 0.91, 0.719, 0.096);
      cyl(p, ink, 0.119, 0.008, s * 0.91, 0.664, 0.096);
      for (let k = 0; k < 4; k++)
        ball(
          p,
          gold,
          0.025,
          s * (0.958 - 0.008 * k),
          0.87 + k * 0.067,
          0.257,
        ).scale.z = 0.5;
      const mirror = (pts) => pts.map(([x, y, z]) => [s * x, y, z]);
      panel(
        p,
        linen,
        mirror([
          [0.023, 3.217, 0.347],
          [0.218, 3.414, 0.239],
          [0.257, 3.251, 0.31],
          [0.162, 2.991, 0.37],
        ]),
      );
      panel(
        p,
        lapel,
        mirror([
          [0.18, 3.394, 0.288],
          [0.335, 3.28, 0.256],
          [0.48, 2.94, 0.256],
          [0.286, 2.997, 0.348],
        ]),
        0.045,
      );
      panel(
        p,
        lapel,
        mirror([
          [0.261, 3.091, 0.328],
          [0.55, 2.904, 0.24],
          [0.054, 1.785, 0.34],
          [0.005, 1.817, 0.367],
        ]),
        0.058,
      );
      line(
        p,
        lapel,
        mirror([
          [0.184, 3.394, 0.29],
          [0.262, 3.092, 0.332],
          [0.189, 2.62, 0.363],
          [0.005, 1.817, 0.37],
        ]),
        0.012,
      );
      panel(
        p,
        m,
        mirror([
          [0.24, 1.394, 0.284],
          [0.61, 1.471, 0.128],
          [0.61, 1.32, 0.133],
          [0.24, 1.24, 0.28],
        ]),
        0.023,
      );
      line(
        p,
        m,
        mirror([
          [0.24, 1.39, 0.29],
          [0.48, 1.44, 0.226],
          [0.61, 1.474, 0.132],
        ]),
        0.016,
      );
    }
    for (let k = 0; k < 2; k++) {
      let y = 1.81 - k * 0.37;
      cyl(p, gold, 0.054, 0.034, 0, y, 0.342).rotation.x = pi / 2;
      hoop(p, bright, 0.041, 0.006, 0, y, 0.361);
      for (let x of [-0.014, 0.014]) ball(p, steel, 0.007, x, y, 0.361);
    }
    panel(p, linen, [
      [0.379, 2.45, 0.26],
      [0.552, 2.56, 0.195],
      [0.538, 2.394, 0.211],
      [0.356, 2.337, 0.26],
    ]);
    line(
      p,
      m,
      [
        [0.332, 2.342, 0.286],
        [0.493, 2.395, 0.24],
        [0.611, 2.436, 0.16],
      ],
      0.029,
    );
    hoop(p, bright, 0.043, 0.009, 0.344, 2.831, 0.371);
    ball(p, gold, 0.029, 0.344, 2.831, 0.37).scale.z = 0.45;
    line(
      p,
      bright,
      [
        [0.34, 2.832, 0.36],
        [0.39, 2.693, 0.323],
      ],
      0.005,
    );
    batch(p);
  }
  // Lugged road frame. Units are proportional to a 700c wheel.
  const bike = group(),
    chassis = group(bike),
    wheels = [],
    crank = group(bike);
  const tire = material(0x151311, 0.02, 0.75),
    leather = wood("#793b20"),
    paint = new T.MeshPhysicalMaterial({
      color: 0x123931,
      metalness: 0.62,
      roughness: 0.28,
      clearcoat: 0.92,
      clearcoatRoughness: 0.16,
    });
  const chrome = material(0xc4b9a4, 0.96, 0.22),
    sidewall = material(0xbc8748, 0.13, 0.56);
  const rear = [-1.92, 1.31, 0],
    front = [1.92, 1.31, 0],
    bb = [-0.38, 1.055, 0],
    seat = [-0.943, 2.925, 0],
    head = [1.137, 2.92, 0],
    fork = [1.367, 2.2, 0];
  function axle(p, m, x, y, z, r, d) {
    let a = cyl(p, m, r, d, x, y, z);
    a.rotation.x = pi / 2;
    return a;
  }
  for (let [x, y] of [rear, front]) {
    const rim = group(bike);
    rim.position.set(x, y, 0);
    wheels.push(rim);
    hoop(rim, tire, 1.23, 0.073);
    hoop(rim, sidewall, 1.199, 0.061);
    hoop(rim, ink, 1.135, 0.075);
    hoop(rim, bright, 1.155, 0.013, 0, 0, 0.074);
    hoop(rim, chrome, 1.09, 0.018, 0, 0, 0.057);
    hoop(rim, chrome, 1.09, 0.018, 0, 0, -0.057);
    axle(rim, gold, 0, 0, 0, 0.092, 0.376);
    for (let s of [-1, 1]) {
      axle(rim, chrome, 0, 0, s * 0.14, 0.164, 0.032);
      axle(rim, steel, 0, 0, s * 0.211, 0.068, 0.11);
      for (let j = 0; j < 16; j++) {
        const a = ((j * 2 + (s + 1) / 2) * pi) / 16,
          b = a + (j % 2 ? 0.72 : -0.72);
        rod(
          rim,
          chrome,
          0.0085,
          [0.133 * cos(b), 0.133 * sin(b), 0.143 * s],
          [1.1 * cos(a), 1.1 * sin(a), 0],
        );
        rod(
          rim,
          bright,
          0.017,
          [1.014 * cos(a), 1.014 * sin(a), 0],
          [1.083 * cos(a), 1.083 * sin(a), 0],
        );
      }
    }
    rod(rim, bright, 0.017, [0, 1.076, 0], [0, 0.938, 0]);
    batch(rim);
  }
  function lug(a, b, r, mat = paint) {
    rod(chassis, mat, r, a, b);
    for (let [p, q] of [
      [a, b],
      [b, a],
    ]) {
      const delta = new V(...q).sub(new V(...p)).normalize();
      for (let [start, end, rad, coat] of [
        [0, 0.139, 1.16, gold],
        [0.132, 0.156, 1.2, bright],
        [0.195, 0.221, 1.04, bright],
        [0.235, 0.244, 1.04, bright],
      ])
        rod(
          chassis,
          coat,
          rad * r,
          new V(...p).addScaledVector(delta, start).toArray(),
          new V(...p).addScaledVector(delta, end).toArray(),
        );
    }
  }
  lug(bb, seat, 0.088);
  lug(bb, fork, 0.119);
  lug(seat, head, 0.079);
  lug(head, fork, 0.113);
  rod(chassis, chrome, 0.054, seat, [-1.087, 3.405, 0]);
  for (let s of [-1, 1]) {
    lug([rear[0], rear[1], s * 0.192], [bb[0], bb[1], s * 0.124], 0.042);
    lug([rear[0], rear[1], s * 0.192], seat, 0.035);
    line(
      chassis,
      paint,
      [
        fork,
        [1.47, 2.074, 0.159 * s],
        [1.716, 1.49, s * 0.175],
        [1.92, 1.31, s * 0.18],
      ],
      0.052,
    );
    ball(chassis, bright, 0.075, 1.92, 1.31, s * 0.19);
    line(
      chassis,
      chrome,
      [
        [1.322, 3.345, 0],
        [1.34, 3.343, s * 0.41],
        [1.6, 3.404, s * 0.588],
        [1.796, 3.307, s * 0.61],
        [1.73, 3.03, s * 0.62],
        [1.457, 2.956, s * 0.63],
      ],
      0.045,
    );
    const drop = [
      [1.34, 3.343, s * 0.41],
      [1.6, 3.404, s * 0.588],
      [1.796, 3.307, s * 0.61],
      [1.73, 3.03, s * 0.62],
      [1.457, 2.956, s * 0.63],
    ];
    line(chassis, leather, drop, 0.067);
    let wrap = new T.CatmullRomCurve3(drop.map((p) => new V(...p)));
    for (let j = 0; j < 18; j++) {
      let u = j / 19,
        t = wrap.getTangentAt(u),
        v = wrap.getPointAt(u);
      hoop(
        chassis,
        j % 17 ? edge : gold,
        0.067,
        0.006,
        ...v.toArray(),
      ).quaternion.setFromUnitVectors(new V(0, 0, 1), t);
    }
    line(
      chassis,
      enamel,
      [
        [1.672, 3.38, s * 0.599],
        [1.757, 3.465, s * 0.598],
        [1.813, 3.505, s * 0.597],
      ],
      0.075,
    );
    line(
      chassis,
      bright,
      [
        [1.798, 3.469, s * 0.59],
        [1.882, 3.295, s * 0.601],
        [1.851, 3.097, s * 0.605],
      ],
      0.018,
    );
    line(
      chassis,
      edge,
      [
        [1.77, 3.418, s * 0.581],
        [1.94, 3.12, s * 0.34],
        [1.64, 2.62, s * 0.205],
        [1.348, 2.44, 0.123 * s],
      ],
      0.013,
    );
    line(
      chassis,
      chrome,
      [
        [-1.397, 3.506, s * 0.134],
        [-1.224, 3.389, s * 0.062],
        [-0.95, 3.39, s * 0.062],
        [-0.735, 3.496, s * 0.073],
      ],
      0.021,
    );
  }
  rod(chassis, chrome, 0.068, head, [1.01, 3.352, 0]);
  lug([1.01, 3.352, 0], [1.34, 3.343, 0], 0.065, enamel);
  line(
    chassis,
    ink,
    [
      [-1.887, 1.253, 0.172],
      [-1.42, 1.616, 0.153],
      [-1.12, 2.326, 0.106],
      [-0.944, 2.802, 0.085],
      [0.894, 2.814, 0.095],
      [1.233, 2.963, 0.127],
    ],
    0.012,
  );
  loft(chassis, leather, [
    [-1.56, 3.56, 0.018, 0.048],
    [-1.457, 3.54, 0.099, 0.263],
    [-1.194, 3.5, 0.079, 0.244],
    [-0.953, 3.51, 0.06, 0.13],
    [-0.609, 3.51, 0.054, 0.069],
    [-0.574, 3.493, 0.016, 0.021],
  ]);
  for (let x of [-1.44, -1.35, -1.26])
    ball(chassis, bright, 0.021, x, 3.54, 0.254);
  for (let [x, y] of [
    [-0.39, 1.065],
    [-1.92, 1.31],
    [1.92, 1.31],
  ])
    axle(chassis, gold, x, y, 0, 0.088, 0.44);
  // Head badge and water bottle cage.
  for (let i = 0; i < 3; i++)
    hoop(
      chassis,
      bright,
      0.037,
      0.009,
      0.615 + i * 0.085,
      1.794 + i * 0.055,
      0.111,
    );
  line(
    chassis,
    chrome,
    [
      [-0.207, 1.283, 0.055],
      [-0.21, 1.513, 0.117],
      [0.033, 1.733, 0.117],
      [0.271, 1.774, 0.065],
      [0.32, 1.634, 0],
    ],
    0.014,
  );
  crank.position.set(bb[0], bb[1], 0.264);
  const pedals = [];
  function sprocket(g, r, n) {
    hoop(g, bright, r - 0.021, 0.027);
    for (let i = 0; i < n; i++) {
      let a = (2 * pi * i) / n;
      box(g, gold, 0.033, 0.037, 0.042, r * cos(a), r * sin(a), 0).rotation.z =
        a;
    }
    for (let i = 0; i < 5; i++) {
      let a = (i * 2 * pi) / 5;
      rod(g, gold, r * 0.048, [0, 0, 0], [r * cos(a), r * sin(a), 0]);
      ball(g, chrome, 0.027, 0.755 * r * cos(a), 0.755 * r * sin(a), 0.012);
    }
    hoop(g, chrome, 0.75 * r, 0.017);
  }
  sprocket(crank, 0.384, 40);
  axle(crank, steel, 0, 0, 0, 0.112, 0.098);
  const cassette = group(bike);
  cassette.position.set(rear[0], rear[1], 0.264);
  sprocket(cassette, 0.192, 20);
  for (let i = 0; i < 4; i++)
    hoop(cassette, steel, 0.205 + i * 0.022, 0.014, 0, 0, -0.032 * (i + 1));
  for (let s of [-1, 1]) {
    rod(
      crank,
      chrome,
      0.046,
      [0, 0, s === 1 ? 0.061 : -0.591],
      [s * 0.599, 0, s === 1 ? 0.08 : -0.586],
    );
    let pedal = group(bike);
    box(pedal, ink, 0.272, 0.069, 0.292, 0, 0, 0, 0.025);
    box(pedal, gold, 0.223, 0.023, 0.304);
    pedals.push(pedal);
  }
  // A continuous chain follows both pitch circles and their common tangents.
  const chainPoints = [],
    angle = Math.atan2(1.31 - bb[1], rear[0] - bb[0]),
    theta = Math.acos((0.384 - 0.192) / Math.hypot(1.54, 0.255));
  for (let i = 0; i <= 30; i++) {
    let a = angle + theta + ((2 * pi - 2 * theta) * i) / 30;
    chainPoints.push(
      new V(bb[0] + 0.384 * cos(a), bb[1] + 0.384 * sin(a), 0.264),
    );
  }
  for (let i = 0; i <= 20; i++) {
    let a = angle - theta + (2 * theta * i) / 20;
    chainPoints.push(
      new V(rear[0] + 0.192 * cos(a), rear[1] + 0.192 * sin(a), 0.264),
    );
  }
  const chainPath = new T.CurvePath();
  chainPoints.forEach((v, i) =>
    chainPath.add(
      new T.LineCurve3(v, chainPoints[(i + 1) % chainPoints.length]),
    ),
  );
  const links = Math.round(chainPath.getLength() / ((2 * pi * 0.384) / 40));
  const chain = new T.InstancedMesh(
    new T.BoxGeometry(0.061, 0.035, 0.039),
    gold,
    links,
  );
  chain.frustumCulled = false;
  bike.add(chain);
  const pins = new T.InstancedMesh(
    new T.SphereGeometry(0.019, 8, 6),
    bright,
    links,
  );
  pins.frustumCulled = false;
  bike.add(pins);
  batch(chassis);
  batch(crank);
  batch(cassette);
  function cycle(t) {
    const a = -t * 1.89;
    crank.rotation.z = a;
    for (let g of [...wheels, cassette]) g.rotation.z = a * 2;
    pedals.forEach((g, i) => {
      let s = i === 0 ? -1 : 1;
      g.position.set(
        bb[0] + s * 0.599 * cos(a),
        bb[1] + s * 0.599 * sin(a),
        s * 0.432,
      );
    });
    const o = new T.Object3D();
    for (let i = 0; i < links; i++) {
      let u = (((i / links + (a * 0.384) / chainPath.getLength()) % 1) + 1) % 1;
      o.position.copy(chainPath.getPoint(u));
      let d = chainPath.getPoint((u + 0.003) % 1).sub(o.position);
      o.rotation.z = Math.atan2(d.y, d.x);
      o.updateMatrix();
      chain.setMatrixAt(i, o.matrix);
      o.position.z += 0.018;
      o.updateMatrix();
      pins.setMatrixAt(i, o.matrix);
    }
    pins.instanceMatrix.needsUpdate = true;
    chain.instanceMatrix.needsUpdate = true;
  }
  const heat = [0x12201f, 0x184538, 0x49785a, 0x98b17a, 0xbda361].map((c) =>
    material(c),
  );
  const tour = solve(),
    track = group(),
    marks = [];
  for (let i = 1; i < 64; i++) {
    let [x, z] = pos(tour[i - 1]),
      [a, b] = pos(tour[i]);
    marks.push(rod(track, glow, 0.023, [x, 0.037, z], [a, 0.04, b]));
  }
  // Brass instrument cases share machined details and printed enamel markings.
  const face = material(0x161412, 0.23, 0.55),
    matrix = material(0x080b0a, 0.03, 0.69);
  const brass = material(0xb88548, 0.83, 0.32),
    ebony = material(0x100e0e, 0.24, 0.33);
  const meterGreen = new T.MeshBasicMaterial({ color: 0x82efbf });
  const ruby = new T.MeshStandardMaterial({
    color: 0x9d130a,
    emissive: 0xff2308,
    emissiveIntensity: 1.3,
  });
  const amber = new T.MeshStandardMaterial({
    color: 0xf7bd60,
    emissive: 0xf79e36,
    emissiveIntensity: 1.4,
  });
  function printFace(p, w, h, x, y, z, paint) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.max(80, Math.floor((c.width * h) / w));
    const ctx = c.getContext("2d");
    ctx.scale(c.width / w, c.height / h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    paint(ctx, w, h);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return mesh(
      p,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      x,
      y,
      z,
    );
  }
  function lettering(p, words, x, y, z, w, h, tint = "#ecc27d") {
    return printFace(p, w, h, x, y, z, (c, w, h) => {
      c.fillStyle = tint;
      c.font = "500 " + h * 0.78 + "px Georgia";
      c.fillText(words, w / 2, h * 0.56, w);
    });
  }
  function screw(p, x, y, z, n) {
    axle(p, bright, x, y, z, 0.041, 0.023);
    box(p, ink, 0.057, 0.008, 0.006, x, y, z + 0.012).rotation.z = n * 1.37;
  }
  function dialKnob(p, x, y, z, r) {
    axle(p, enamel, x, y, z, r, 0.12);
    for (let j = 0; j < 36; j++) {
      let a = (j * pi) / 18;
      box(
        p,
        brass,
        r * 0.055,
        r * 0.1,
        0.095,
        x + r * 0.975 * sin(a),
        y + r * 0.975 * cos(a),
        z,
      ).rotation.z = -a;
    }
    axle(p, gold, x, y, z + 0.07, r * 0.93, 0.036);
    hoop(p, bright, r * 0.84, 0.009, x, y, z + 0.095);
    axle(p, steel, x, y, z + 0.089, r * 0.68, 0.009);
    box(p, ivory, 0.012, r * 0.36, 0.008, x, y + r * 0.616, z + 0.098);
  }

  const analytics = group(),
    clock = group(analytics),
    casework = group(clock);
  clock.position.set(1.29, 0.022, -0.49);
  clock.rotation.y = -0.11;
  box(casework, walnut, 4.86, 3.12, 1.07, 0, 1.65, 0, 0.16);
  box(casework, brass, 4.76, 3.018, 0.162, 0, 1.65, 0.5, 0.073);
  box(casework, face, 4.664, 2.94, 0.12, 0, 1.65, 0.58);
  box(casework, ebony, 4.98, 0.18, 1.28, 0, 0.135, 0, 0.067);
  box(casework, bright, 4.91, 0.043, 1.25, 0, 0.199, 0, 0.016);
  const dials = [],
    pushers = [];
  for (let side of [-1, 1]) {
    let x = 1.098 * side;
    for (let y of [0.323, 2.966])
      screw(casework, 2.177 * side, y, 0.65, side * y);
    cyl(casework, steel, 0.243, 0.077, x, 3.22, 0);
    const button = group(clock);
    button.position.x = x;
    cyl(button, bright, 0.102, 0.32, 0, 3.374, 0);
    cyl(button, gold, 0.322, 0.084, 0, 3.541, 0);
    cyl(button, enamel, 0.312, 0.039, 0, 3.592, 0);
    pushers.push(button);
    axle(casework, brass, x, 2.238, 0.676, 0.787, 0.147);
    axle(casework, ink, x, 2.238, 0.752, 0.735, 0.032);
    hoop(casework, bright, 0.763, 0.023, x, 2.238, 0.746);
    hoop(casework, bright, 0.696, 0.012, x, 2.238, 0.782);
    printFace(clock, 1.38, 1.38, x, 2.238, 0.786, (c) => {
      c.translate(0.69, 0.69);
      c.fillStyle = side < 0 ? "#f2d7a6" : "#191714";
      c.beginPath();
      c.arc(0, 0, 0.69, 0, 2 * pi);
      c.fill();
      c.fillStyle = side < 0 ? "#291b0d" : "#f9d690";
      for (let j = 0; j < 60; j++) {
        c.fillRect(
          -0.006,
          -0.658,
          j % 5 ? 0.009 : 0.021,
          j % 5 ? 0.032 : 0.068,
        );
        c.rotate(pi / 30);
      }
      c.font = "bold .137px Georgia";
      for (let i = 1; i <= 12; i++)
        c.fillText(
          String(i),
          0.507 * sin((i * pi) / 6),
          -0.507 * cos((i * pi) / 6),
        );
      c.font = ".069px Georgia";
      c.fillText("D   D", 0, 0.277);
    });
    const spindle = group(clock);
    spindle.position.set(x, 2.238, 0.81);
    const hands = [];
    for (let i = 0; i < 3; i++) {
      const arm = group(spindle),
        coat = i === 2 ? red : side < 0 ? ink : bright;
      const h = [0.352, 0.511, 0.613][i],
        w = [0.055, 0.034, 0.013][i];
      box(
        arm,
        coat,
        w,
        h + 0.105,
        0.015,
        0,
        (h - 0.105) * 0.5,
        0.019 * i,
        0.005,
      );
      if (i === 2) hoop(arm, red, 0.041, 0.009, 0, -0.118, 0.038);
      hands.push(arm);
    }
    dials.push(hands);
    ball(spindle, bright, 0.056, 0, 0, 0.064);
  }
  for (let i = 0; i < 2; i++)
    dialKnob(casework, 0, 2.076 + i * 0.312, 0.687, 0.096);
  lettering(clock, "C H E S S . C O M", -1.09, 1.351, 0.658, 1.56, 0.126);
  lettering(clock, "L I C H E S S", 1.09, 1.351, 0.658, 1.56, 0.126);
  box(casework, gold, 4.37, 0.961, 0.036, 0, 0.791, 0.652, 0.018);
  box(casework, matrix, 4.333, 0.925, 0.047, 0, 0.791, 0.667);
  batch(casework);
  // One combined 32-week calendar, seven cells per week. Illustrative counts only.
  const columns = 32,
    cells = 7 * columns;
  const glass = new T.InstancedMesh(
    new T.BoxGeometry(0.106, 0.095, 0.048),
    new T.MeshBasicMaterial({ color: 0xffffff }),
    cells,
  );
  glass.frustumCulled = false;
  clock.add(glass);
  const jade = [0x11392a, 0x146340, 0x229556, 0x50ed98, 0xffc054].map(
    (v) => new T.Color(v),
  );
  const pin = new T.Object3D(),
    cellColor = new T.Color();
  const sweep = box(clock, meterGreen, 0.012, 0.844, 0.012, 0, 0.791, 0.786);
  // Turned opponent pieces frame the clock in the reverse angle.
  function chessman(x, z, scale, finish, king) {
    const g = group(analytics);
    g.position.set(x, 0.025, z);
    g.scale.setScalar(scale);
    turned(g, finish, [
      [0, 0],
      [0.46, 0],
      [0.48, 0.06],
      [0.48, 0.14],
      [0.43, 0.19],
      [0.39, 0.25],
      [0.34, 0.28],
      [0.36, 0.34],
      [0.295, 0.394],
      [0.218, 0.54],
      [0.155, 0.794],
      [0.153, 1.06],
      [0.21, 1.19],
      [0.32, 1.232],
      [0.328, 1.29],
      [0.24, 1.33],
      [0.25, 1.39],
      [0, 1.39],
    ]);
    for (const [y, r] of [
      [0.09, 0.48],
      [0.327, 0.355],
      [1.27, 0.32],
    ])
      hoop(g, bright, r, 0.014, 0, y, 0).rotation.x = pi / 2;
    if (king) {
      turned(g, finish, [
        [0, 1.35],
        [0.235, 1.36],
        [0.365, 1.695],
        [0.34, 1.737],
        [0.29, 1.76],
        [0.261, 1.81],
        [0, 1.81],
      ]);
      hoop(g, gold, 0.351, 0.025, 0, 1.726, 0).rotation.x = pi / 2;
      box(g, bright, 0.084, 0.379, 0.091, 0, 1.985, 0, 0.014);
      box(g, bright, 0.285, 0.084, 0.095, 0, 2.03, 0, 0.011);
    } else ball(g, finish, 0.304, 0, 1.61, 0);
    batch(g);
  }
  chessman(-3.75, -2.05, 1.22, enamel, true);
  chessman(-2.55, -2.59, 0.95, enamel, false);
  chessman(-3.57, -0.53, 0.84, ivory, false);
  function analyze(t) {
    const tau = t % 6,
      beat = 0.5 - 0.5 * cos(pi * tau);
    pushers[0].position.y = -0.154 * beat;
    pushers[1].position.y = -0.154 * (1 - beat);
    dials.forEach(([hour, minute, second], i) => {
      hour.rotation.z = i ? -0.91 : 1.03;
      minute.rotation.z = i ? 0.57 : -0.83;
      const q = tau * 3 + i * 3;
      second.rotation.z =
        (i ? -0.81 : 1.97) - ((Math.floor(q) + smooth((q % 1) * 4)) * pi) / 30;
    });
    let scan = (tau / 6) * 31;
    sweep.position.x = (scan - 15.5) * 0.131;
    for (let i = 0; i < cells; i++) {
      const x = Math.floor(i / 7),
        y = i % 7;
      const seed = sin(i * 328.494 + 14.13) * 8719.188;
      const level = Math.floor(4.999 * Math.pow(seed - Math.floor(seed), 1.58));
      const pulse = Math.exp(-((x - scan) ** 2) * 0.51);
      pin.position.set(
        (x - 15.5) * 0.131,
        0.791 + (3 - y) * 0.119,
        0.716 + 0.041 * pulse,
      );
      pin.updateMatrix();
      glass.setMatrixAt(i, pin.matrix);
      cellColor
        .copy(jade[level])
        .multiplyScalar(0.79 + 1.52 * pulse + (x < scan ? 0.4 : 0));
      glass.setColorAt(i, cellColor);
    }
    glass.instanceColor.needsUpdate = true;
    glass.instanceMatrix.needsUpdate = true;
  }
  // The three plinths carry personal ratings, not contest trophies awarded by the platforms.
  const hall = group(),
    cups = [],
    volumes = [],
    library = group();
  const midnight = material(0x10131a, 0.38, 0.39),
    claret = material(0x551827, 0.04, 0.69);
  const petrol = material(0x093d3b, 0.11, 0.62),
    lapis = material(0x162d51, 0.1, 0.62);
  function round(g, m, y, r, t) {
    hoop(g, m, r, t, 0, y, 0).rotation.x = pi / 2;
  }
  function star(g, x, y, z, r, m = bright) {
    const pts = Array.from({ length: 10 }, (_, n) => {
      let a = (n * pi) / 5,
        k = n % 2 ? 0.44 : 1;
      return [x - r * k * sin(a), y + r * k * cos(a)];
    });
    solid(g, m, pts, 0.026, 0.005).position.z += z;
  }
  const records = [
    ["CODECHEF", "2098", "FIVE STARS", claret],
    ["LEETCODE", "2293", "GUARDIAN", petrol],
    ["CODEFORCES", "1617", "EXPERT", lapis],
  ];
  for (let [j, [name, score, rank, accent]] of records.entries()) {
    const cup = group(hall),
      base = group(cup),
      core = group(cup);
    cup.position.set((j - 1) * 2.68, 0.023, j === 1 ? 0.83 : -0.65);
    cup.rotation.y = (1 - j) * 0.15;
    cup.scale.setScalar(j === 1 ? 1.08 : 0.899);
    cup.userData.award = j;
    cups.push(cup);
    for (let [y, w, h, d, m] of [
      [0.066, 2.32, 0.124, 1.69, brass],
      [0.139, 2.25, 0.067, 1.63, bright],
      [0.505, 2.14, 0.697, 1.52, midnight],
      [0.874, 2.23, 0.071, 1.63, gold],
      [0.956, 2.17, 0.114, 1.54, walnut],
    ]) {
      box(base, m, w, h, d, 0, y, 0, 0.031);
    }
    box(base, gold, 1.978, 0.587, 0.037, 0, 0.509, 0.775);
    box(base, accent, 1.934, 0.548, 0.034, 0, 0.509, 0.801);
    for (let x of [-0.89, 0.89])
      for (let y of [0.305, 0.72]) screw(base, x, y, 0.831, x * y);
    lettering(cup, name.split("").join(" "), 0, 0.67, 0.838, 1.52, 0.136);
    lettering(cup, score, 0, 0.424, 0.838, 1.63, 0.419, "#fff0c4");
    turned(core, gold, [
      [0, 1],
      [0.741, 1],
      [0.747, 1.064],
      [0.59, 1.127],
      [0.48, 1.155],
      [0.42, 1.216],
      [0.323, 1.267],
      [0.211, 1.428],
      [0.165, 1.624],
      [0.275, 1.77],
      [0.455, 1.83],
      [0.63, 1.98],
      [0.75, 2.21],
      [0.776, 2.53],
      [0.805, 2.82],
      [0.857, 2.96],
      [0.887, 3.04],
      [0.865, 3.093],
      [0.815, 3.065],
      [0.764, 2.93],
      [0.71, 2.51],
      [0.582, 2.18],
      [0.38, 2.049],
      [0, 1.986],
    ]);
    turned(core, accent, [
      [0.744, 2.126],
      [0.799, 2.323],
      [0.825, 2.747],
      [0.839, 2.831],
    ]);
    for (let [y, r, t] of [
      [1.058, 0.712, 0.032],
      [1.206, 0.438, 0.03],
      [1.412, 0.22, 0.026],
      [1.62, 0.184, 0.022],
      [1.804, 0.397, 0.038],
      [2.139, 0.749, 0.027],
      [2.798, 0.841, 0.023],
      [2.862, 0.85, 0.013],
      [3.043, 0.869, 0.042],
    ])
      round(core, bright, y, r, t);
    for (let n = 0; n < 40; n++) {
      let a = (2 * pi * n) / 40;
      line(
        core,
        n % 2 ? brass : bright,
        [
          [0.318 * cos(a), 1.813, 0.318 * sin(a)],
          [0.607 * cos(a), 1.983, 0.607 * sin(a)],
          [0.735 * cos(a), 2.14, 0.735 * sin(a)],
        ],
        0.019,
      );
      ball(core, bright, 0.021, 0.846 * sin(a), 2.924, 0.846 * cos(a));
    }
    for (let s of [-1, 1]) {
      line(
        core,
        gold,
        [
          [s * 0.827, 2.825, 0],
          [s * 1.134, 2.958, 0],
          [s * 1.285, 2.733, 0],
          [s * 1.121, 2.35, 0],
          [s * 0.713, 2.115, 0],
        ],
        0.073,
      );
      line(
        core,
        bright,
        [
          [s * 0.79, 2.237, 0.027],
          [s * 1.01, 2.397, 0.03],
          [s * 1.072, 2.61, 0.032],
          [s * 0.994, 2.658, 0.031],
        ],
        0.025,
      );
      for (let k = 0; k < 7; k++) {
        let u = k / 6,
          x = s * (0.204 + 0.48 * sin(u * 1.46)),
          y = 2.036 + 0.616 * u;
        ball(core, bright, 0.058, x, y, 0.84 - 0.342 * u).scale.set(
          0.94,
          1.71,
          0.45,
        );
        core.children.at(-1).rotation.z = -s * (1.17 - u * 0.83);
      }
    }
    axle(core, gold, 0, 2.403, 0.836, 0.423, 0.116);
    axle(core, midnight, 0, 2.403, 0.898, 0.379, 0.024);
    hoop(core, bright, 0.386, 0.016, 0, 2.403, 0.919);
    if (j === 0)
      for (let n = 0; n < 5; n++)
        star(
          core,
          0.191 * sin((n * 2 * pi) / 5),
          2.403 + 0.191 * cos((n * 2 * pi) / 5),
          0.939,
          0.086,
        );
    if (j === 1) {
      solid(
        core,
        bright,
        [
          [-0.21, 2.56],
          [0, 2.655],
          [0.21, 2.56],
          [0.173, 2.328],
          [0, 2.153],
          [-0.173, 2.328],
        ],
        0.043,
        0.01,
      ).position.z += 0.943;
      line(
        core,
        petrol,
        [
          [-0.104, 2.423, 0.976],
          [-0.019, 2.331, 0.976],
          [0.122, 2.53, 0.976],
        ],
        0.026,
      );
    }
    if (j === 2)
      for (let k = -1; k <= 1; k++)
        box(
          core,
          bright,
          0.097,
          0.345 + 0.158 * k,
          0.052,
          k * 0.145,
          2.385 + 0.079 * k,
          0.944,
          0.01,
        );
    lettering(cup, rank.split("").join(" "), 0, 1.274, 0.659, 1.26, 0.167);
    box(core, midnight, 1.416, 0.197, 0.044, 0, 1.277, 0.627);
    box(core, brass, 1.46, 0.235, 0.026, 0, 1.277, 0.59);
    batch(base);
    batch(core);
  }
  function celebrate(t) {
    cups.forEach((g, i) => {
      const s = smooth((t - 0.16 * Math.abs(i - 1)) / 0.9);
      g.rotation.y =
        (1 - i) * 0.15 + 0.056 * sin((t * pi) / 3 + i) + 0.45 * (1 - s);
    });
  }
  // Three hand-bound volumes and a working typewriter carriage.
  const bindings = [
    ["I", "FROM NEWBIE", "TO EXPERT", claret, 3.46],
    ["II", "404", "DAYS", petrol, 3.13],
    ["III", "THE", "OFFER", lapis, 3.34],
  ];
  function bind(parent, i, mini = false) {
    const [n, top, bot, coat, h] = bindings[i],
      b = group(parent),
      body = group(b);
    box(body, ivory, 0.678, h - 0.116, 1.524, 0, h / 2, -0.068, 0.029);
    box(body, coat, 0.766, h, 0.169, 0, h / 2, 0.738);
    for (let x of [-0.369, 0.369])
      box(body, coat, 0.065, h, 1.652, x, h / 2, -0.023, 0.025);
    for (let y of [
      0.123,
      0.236,
      0.58,
      h - 0.229,
      h - 0.124,
      h - 0.864,
      h - 1.907,
    ]) {
      box(body, gold, 0.731, 0.031, 0.019, 0, y, 0.823);
      box(body, bright, 0.69, 0.011, 0.012, 0, y + 0.061, 0.823);
    }
    for (let x of [-0.32, 0.32])
      box(body, brass, 0.014, h - 0.536, 0.016, x, h / 2, 0.821);
    if (!mini) {
      for (let k = 0; k < 19; k++)
        box(
          body,
          brass,
          0.64,
          0.008,
          0.029,
          0,
          0.117 + (k * (h - 0.227)) / 19,
          -0.826,
        );
      for (let s of [-1, 1])
        for (let y of [0.23, h - 0.23])
          box(body, brass, 0.01, 0.016, 1.541, 0.406 * s, y, 0);
      lettering(
        b,
        top,
        0,
        h - 1.226,
        0.842,
        0.586,
        top.length > 5 ? 0.179 : 0.255,
      );
      lettering(b, bot, 0, h - 1.561, 0.842, 0.55, 0.2);
      lettering(b, n, 0, 0.395, 0.842, 0.46, 0.194);
    }
    hoop(body, bright, 0.178, 0.013, 0, h - 0.527, 0.834);
    star(body, 0, h - 0.527, 0.837, 0.117);
    batch(body);
    return b;
  }
  for (let i = 0; i < 3; i++) {
    let b = bind(library, i);
    b.position.set(1.517 + 0.869 * i, 0.021, 0.026);
    b.userData.book = i;
    volumes.push(b);
  }
  const machine = group(library),
    frame = group(machine),
    carriage = group(machine),
    roller = group(carriage);
  machine.position.set(-1.356, 0.026, 0.17);
  machine.rotation.y = 0.115;
  box(frame, enamel, 4.1, 0.324, 2.803, 0, 0.243, 0, 0.105);
  box(frame, gold, 4.114, 0.045, 2.803, 0, 0.213, 0, 0.018);
  box(frame, walnut, 3.87, 0.713, 1.27, 0, 0.702, -0.725, 0.108);
  box(frame, midnight, 3.98, 0.859, 1.152, 0, 0.769, -0.564, 0.137);
  for (let s of [-1, 1]) {
    for (let z of [-1.135, 1.135])
      cyl(frame, steel, 0.144, 0.116, 1.72 * s, 0.072, z);
    box(
      frame,
      midnight,
      0.256,
      0.473,
      2.63,
      1.903 * s,
      0.526,
      -0.032,
      0.095,
    ).rotation.x = 0.194;
    box(
      frame,
      gold,
      0.069,
      0.039,
      2.563,
      1.91 * s,
      0.77,
      -0.032,
      0.018,
    ).rotation.x = 0.194;
    cyl(frame, gold, 0.393, 0.09, 1.291 * s, 1.201, -0.521);
    cyl(frame, ink, 0.363, 0.115, 1.291 * s, 1.255, -0.521);
    cyl(frame, bright, 0.091, 0.14, 1.291 * s, 1.299, -0.521);
    for (let j = 0; j < 6; j++)
      cyl(
        frame,
        brass,
        0.048,
        0.018,
        1.29 * s + 0.24 * cos((j * pi) / 3),
        1.319,
        -0.521 + 0.24 * sin((j * pi) / 3),
      );
    line(
      frame,
      bright,
      [
        [s * 1.58, 0.981, -0.784],
        [s * 1.744, 1.42, -0.835],
        [s * 1.782, 1.625, -0.83],
      ],
      0.066,
    );
  }
  const keys = [];
  for (const [r, row] of [
    "1234567890",
    "QWERTYUIOP",
    "ASDFGHJKL",
    "ZXCVBNM",
  ].entries()) {
    for (let k = 0; k < row.length; k++) {
      let x = (k - (row.length - 1) / 2) * 0.343,
        y = 1.039 - 0.116 * r,
        z = 0.135 + 0.302 * r;
      rod(frame, brass, 0.033, [x, 0.36, z - 0.075], [x, y, z]);
      let key = group(machine);
      key.position.set(x, y, z);
      key.rotation.x = 0.32;
      cyl(key, bright, 0.137, 0.073, 0, 0, 0);
      cyl(key, ink, 0.116, 0.022, 0, 0.041, 0);
      const mark = lettering(key, row[k], 0, 0.054, 0, 0.177, 0.144, "#ffdfaa");
      mark.rotation.x = -pi / 2;
      keys.push({ key, y });
    }
  }
  box(frame, gold, 2.2, 0.126, 0.205, 0, 0.554, 1.309, 0.052);
  box(frame, ink, 2.135, 0.105, 0.194, 0, 0.584, 1.308, 0.042);
  for (let j = 0; j < 31; j++) {
    let a = (j - 15) * 0.089;
    rod(
      frame,
      j % 4 === 0 ? bright : steel,
      0.022,
      [0.963 * sin(a), 1.22, -0.865 + 0.789 * cos(a)],
      [0.181 * sin(a), 1.569, -0.873 + 0.126 * cos(a)],
    );
  }
  box(frame, gold, 2.04, 0.255, 0.05, 0, 0.237, 1.406, 0.025);
  box(frame, ink, 1.966, 0.194, 0.042, 0, 0.237, 1.438);
  lettering(machine, "D H A N A N J A Y", 0, 0.234, 1.464, 1.75, 0.174);
  rod(roller, enamel, 0.207, [-1.764, 1.582, -0.883], [1.764, 1.582, -0.883]);
  rod(roller, chrome, 0.031, [-1.83, 1.694, -0.666], [1.83, 1.694, -0.666]);
  for (let i = -1; i <= 1; i += 2) {
    rod(
      roller,
      bright,
      0.071,
      [1.694 * i, 1.582, -0.883],
      [2.084 * i, 1.582, -0.883],
    );
    rod(
      roller,
      gold,
      0.173,
      [1.822 * i, 1.582, -0.883],
      [2.03 * i, 1.582, -0.883],
    );
    for (let n = 0; n < 14; n++)
      rod(
        roller,
        steel,
        0.016,
        [
          i * 1.825,
          1.582 + 0.178 * sin((n * pi) / 7),
          -0.883 + 0.178 * cos((n * pi) / 7),
        ],
        [
          i * 2.027,
          1.582 + 0.178 * sin((n * pi) / 7),
          -0.883 + 0.178 * cos((n * pi) / 7),
        ],
      );
  }
  line(
    roller,
    chrome,
    [
      [-1.79, 1.446, -0.943],
      [-2.044, 1.842, -0.761],
      [-2.058, 1.934, -0.26],
    ],
    0.043,
  );
  ball(roller, walnut, 0.109, -2.058, 1.934, -0.26);
  const paper = group(carriage);
  paper.position.set(0, 1.685, -0.783);
  paper.rotation.x = -0.137;
  box(paper, pearl, 2.99, 2.014, 0.016, 0, 0.948, 0);
  lettering(
    paper,
    "N O T E S   /   2 0 2 3",
    0,
    1.673,
    0.015,
    2,
    0.117,
    "#97562b",
  );
  lettering(
    paper,
    "From Newbie to Expert",
    0,
    1.366,
    0.015,
    2.55,
    0.264,
    "#261911",
  );
  box(paper, brass, 2.43, 0.012, 0.007, 0, 1.156, 0.019);
  const inkLines = [];
  for (let i = 0; i < 5; i++) {
    const w = [2.304, 2.149, 2.377, 1.857, 1.327][i];
    inkLines.push([
      box(paper, edge, w, 0.023, 0.014, 0, 0.96 - 0.151 * i, 0.019),
      w,
    ]);
  }
  batch(frame);
  batch(roller);
  const stylus = group(library);
  rod(stylus, enamel, 0.077, [-1.13, 0, 0], [0.86, 0, 0]);
  for (let x of [-1.11, -0.399, -0.337, 0.77, 0.853])
    rod(stylus, bright, 0.086, [x, 0, 0], [x + 0.033, 0, 0]);
  mesh(
    stylus,
    new T.ConeGeometry(0.084, 0.391, 20),
    gold,
    1.071,
    0,
    0,
  ).rotation.z = -pi / 2;
  rod(stylus, bright, 0.013, [-1.073, 0.084, 0], [-0.551, 0.084, 0]);
  stylus.position.set(2.06, 0.113, 1.874);
  stylus.rotation.y = 0.46;
  function writeScene(t, chosen) {
    const u = t % 6,
      phase = u * 7;
    carriage.position.x =
      0.167 - 0.309 * (phase % 1) * 0.16 - 0.12 * sin((u * pi) / 3);
    paper.position.y = 1.69 + 0.124 * (1 - cos((u * pi) / 3));
    keys.forEach(
      ({ key, y }, i) =>
        (key.position.y =
          y -
          (i === (Math.floor(phase) * 13) % keys.length
            ? 0.092 * sin(pi * (phase % 1))
            : 0)),
    );
    inkLines.forEach(([p, w], i) => {
      let f = Math.max(0.001, Math.min(1, u * 1.4 - i + 0.2));
      p.scale.x = f;
      p.position.x = -1.16 + (f * w) / 2;
    });
    volumes.forEach((g, i) => {
      let q =
        chosen === undefined
          ? (1 + cos((u / 3 - (i * 2) / 3) * pi)) ** 5 / 32
          : chosen === i
            ? 1
            : 0;
      g.position.z = 0.05 + 0.538 * q;
      g.rotation.x = -0.06 * q;
    });
  }
  const dust = group(),
    points = [];
  for (let i = 0; i < 520; i++)
    points.push(15 * sin(i * 48), 6 * sin(i * 77), 15 * cos(i * 101));
  dust.add(
    new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(points, 3),
      ),
      new T.PointsMaterial({
        color: 0xffcc75,
        size: 0.022,
        transparent: true,
        opacity: 0.65,
      }),
    ),
  );
  const ride = group(),
    land = group(ride),
    team = group(ride);
  const green = material(0x254338, 0.28, 0.49),
    grass = material(0x243127);
  box(land, grass, 8.07, 0.15, 8.07, 0, 0.08, 0);
  const curve = new T.CatmullRomCurve3(
    [
      [-3.4, 0.17, 2],
      [0, 0.17, 2.4],
      [2.8, 0.17, 1.3],
      [2.4, 0.17, -0.6],
      [0, 0.17, -0.9],
      [-3, 0.17, -0.3],
    ].map((p) => new V(...p)),
    true,
  );
  let road = mesh(land, new T.TubeGeometry(curve, 100, 0.56, 10, true), edge);
  road.scale.y = 0.035;
  road.position.y = 0.158;
  mesh(
    land,
    new T.TubeGeometry(curve, 100, 0.025, 6, true),
    bright,
  ).position.y = 0.025;
  for (let j = 0; j < 20; j++) {
    const x = j < 10 ? j * 0.8 - 3.5 : j % 2 ? 3.7 : -3.7,
      z = j < 10 ? -3.55 : ((j - 10) >> 1) * 1.12 - 2.6;
    cyl(land, edge, 0.045, 0.65, x, 0.43, z);
    for (let q = 0; q < 8; q++) {
      let leaf = mesh(
        land,
        new T.IcosahedronGeometry(0.145 + 0.06 * cos(j + q * 7), 1),
        q % 3 ? green : grass,
        x + 0.248 * cos(q * 2.39),
        0.72 + 0.072 * q + 0.16 * cos(j),
        z + 0.23 * sin(q * 2.39),
      );
      leaf.scale.y = 1.38;
    }
    mesh(
      land,
      new T.IcosahedronGeometry(0.35, 1),
      j % 2 ? grass : green,
      x,
      1,
      z,
    );
  }
  box(land, ivory, 2.8, 0.96, 1.48, 0, 0.65, -2.36);
  for (let i = -2; i <= 2; i++) {
    cyl(land, gold, 0.06, 1, i * 0.58, 0.64, -1.55);
    if (i < 2) box(land, ink, 0.38, 0.62, 0.06, i * 0.58 + 0.29, 0.57, -1.61);
  }
  let roof = mesh(land, new T.ConeGeometry(1.6, 0.81, 4), red, 0, 1.49, -2.36);
  roof.rotation.y = pi / 4;
  roof.scale.set(1.5, 1, 0.91);
  ball(land, bright, 0.11, 0, 1.94, -2.36);

  for (let i = 0; i < 5; i++) {
    box(
      land,
      ivory,
      3 - i * 0.2,
      0.069,
      0.57,
      0,
      0.19 + i * 0.069,
      -1.14 - i * 0.074,
    );
    box(
      land,
      gold,
      3 - i * 0.2,
      0.016,
      0.59,
      0,
      0.224 + i * 0.069,
      -1.14 - i * 0.074,
    );
  }
  for (let i = -2; i <= 2; i++) {
    cyl(land, bright, 0.084, 0.093, i * 0.58, 1.04, -1.55);
    cyl(land, gold, 0.091, 0.13, i * 0.58, 0.49, -1.55);
    if (i < 2)
      for (let k = 0; k < 4; k++)
        box(
          land,
          bright,
          0.011,
          0.59,
          0.022,
          i * 0.58 + 0.16 + 0.089 * k,
          0.61,
          -1.56,
        );
  }
  for (let j = 0; j < 2; j++)
    box(land, j ? gold : edge, 3.47, 0.057, 2.1, 0, 1.061 + j * 0.055, -2.36);
  for (let s of [-1, 1])
    for (let n = 0; n <= 22; n++) {
      rod(
        land,
        n % 11 === 0 ? bright : edge,
        0.013,
        [0, 1.9, -2.36],
        [(n - 11) * 0.151, 1.094, -2.36 + s * 1.03],
      );
    }
  for (let i = 0; i < 44; i++) {
    let k = curve.getPointAt(i / 44),
      d = curve.getTangentAt(i / 44);
    for (let a of [-1, 1])
      ball(
        land,
        bright,
        0.026,
        k.x + a * 0.53 * d.z,
        0.185,
        k.z - a * 0.53 * d.x,
      );
  }
  for (let j = 0; j < 10; j++) {
    const x = (j % 2 ? 1 : -1) * (1.55 + Math.floor(j / 2) * 0.38);
    const z = -1.46;
    cyl(land, enamel, 0.041, 0.32, x, 0.31, z);
    cyl(land, gold, 0.071, 0.049, x, 0.465, z);
    ball(land, glow, 0.066, x, 0.54, z);
  }
  for (let a of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = a * (1.06 + 0.174 * i);
      box(land, edge, 0.262, 0.06, 0.54, x, 0.208, -0.23, 0.018);
      for (let j = 0; j < 4; j++)
        ball(
          land,
          green,
          0.103,
          x + 0.028 * sin(i + j),
          0.266,
          -0.411 + j * 0.113,
        );
    }
  }
  batch(land);
  const bronze = material(0x92522e, 0.63, 0.33);
  const riders = Array.from({ length: 4 }, (_, j) => {
    const g = group(team),
      fixed = group(g),
      legs = [];
    const jersey = colors[j],
      metal = j === 0 ? bright : chrome;
    for (let x of [-0.35, 0.35]) {
      hoop(fixed, tire, 0.235, 0.02, x, 0.255, 0);
      hoop(fixed, gold, 0.212, 0.009, x, 0.255, 0);
      for (let i = 0; i < 12; i++)
        rod(
          fixed,
          chrome,
          0.0035,
          [x, 0.255, 0],
          [x + 0.22 * cos((i * pi) / 6), 0.255 + 0.22 * sin((i * pi) / 6), 0],
        );
    }
    const frame = [
      [-0.35, 0.255, 0],
      [-0.172, 0.544, 0],
      [-0.07, 0.196, 0],
      [-0.35, 0.255, 0],
    ];
    frame.slice(1).forEach((v, n) => rod(fixed, metal, 0.014, frame[n], v));
    rod(fixed, metal, 0.015, [-0.172, 0.544, 0], [0.206, 0.544, 0]);
    rod(fixed, metal, 0.015, [-0.07, 0.196, 0], [0.26, 0.412, 0]);
    rod(fixed, metal, 0.014, [0.35, 0.255, 0], [0.18, 0.608, 0]);
    rod(fixed, chrome, 0.016, [-0.172, 0.544, 0], [-0.2, 0.65, 0]);
    hoop(fixed, bright, 0.066, 0.01, -0.07, 0.196, 0.052);
    // Bent racing posture with hands on the hoods and articulated pedals.
    ball(fixed, ink, 0.104, -0.19, 0.671, 0).scale.set(1.13, 0.84, 1.08);
    loft(
      fixed,
      jersey,
      [
        [-0.17, 0.69, 0.062, 0.082],
        [-0.108, 0.762, 0.09, 0.099],
        [0.005, 0.823, 0.106, 0.114],
        [0.102, 0.852, 0.082, 0.132],
        [0.153, 0.854, 0.014, 0.034],
      ],
      18,
    );
    rod(fixed, bronze, 0.043, [0.104, 0.852, 0], [0.17, 0.936, 0]);
    ball(fixed, bronze, 0.083, 0.197, 0.924, 0).scale.set(0.98, 1.17, 0.91);
    ball(fixed, ink, 0.08, 0.237, 0.917, 0).scale.set(0.61, 0.38, 1.07);
    ball(fixed, jersey, 0.1, 0.18, 0.985, 0).scale.set(1.19, 0.676, 0.937);
    for (let i = -1; i <= 1; i++)
      line(
        fixed,
        ink,
        [
          [0.082, 1, 0.039 * i],
          [0.17, 1.05, 0.041 * i],
          [0.265, 1.02, 0.039 * i],
        ],
        0.007,
      );
    for (let a of [-1, 1]) {
      line(
        fixed,
        chrome,
        [
          [0.18, 0.608, 0],
          [0.267, 0.628, 0.098 * a],
          [0.321, 0.63, 0.11 * a],
          [0.299, 0.55, 0.111 * a],
          [0.24, 0.544, 0.11 * a],
        ],
        0.014,
      );
      const arm = [
        [0.082, 0.841, 0.109 * a],
        [0.125, 0.732, 0.136 * a],
        [0.27, 0.654, 0.11 * a],
      ];
      rod(fixed, jersey, 0.044, arm[0], arm[1]);
      ball(fixed, jersey, 0.046, ...arm[0]);
      rod(fixed, bronze, 0.028, arm[1], arm[2]);
      ball(fixed, ink, 0.031, ...arm[2]);
      const thigh = mesh(g, new T.CylinderGeometry(0.055, 0.071, 1, 14), ink);
      const shin = mesh(g, new T.CylinderGeometry(0.031, 0.048, 1, 14), bronze);
      legs.push([
        thigh,
        shin,
        ball(g, ink, 0.05, 0, 0, 0),
        ball(g, ink, 0.046, 0, 0, 0),
      ]);
    }
    batch(fixed);
    g.scale.setScalar(0.92);
    return { g, legs };
  });
  const friends = group(ride);
  for (let j = 0; j < 4; j++) {
    let x = cos((j * pi) / 2) * 0.7,
      z = sin((j * pi) / 2) * 0.7 + 0.66;
    cyl(friends, colors[j], 0.105, 0.27, x, 0.524, z);
    ball(friends, bronze, 0.087, x, 0.769, z);
  }
  box(friends, ivory, 0.62, 0.1, 0.62, 0, 0.31, 0.66);
  for (let i = 0; i < 5; i++)
    cyl(
      friends,
      i % 2 ? red : ink,
      0.045,
      0.08,
      0.2 * sin(i * 3),
      0.4,
      0.18 * cos(i) + 0.66,
    );
  for (let j = 0; j < 4; j++) {
    let a = (j * pi) / 2,
      x = 0.691 * cos(a),
      z = 0.66 + 0.691 * sin(a);
    ball(friends, colors[j], 0.112, x, 0.65, z).scale.y = 0.56;
    ball(friends, ink, 0.099, x, 0.816, z).scale.y = 0.59;
    ball(friends, ink, 0.11, x, 0.374, z);
    for (let k of [-1, 1]) {
      const leg = [
        x - 0.215 * cos(a) - k * 0.063 * sin(a),
        0.361,
        z - 0.215 * sin(a) + k * 0.063 * cos(a),
      ];
      rod(friends, ink, 0.051, [x, 0.39, z], leg);
      rod(friends, bronze, 0.038, leg, [leg[0], 0.203, leg[2]]);
      ball(friends, ink, 0.056, leg[0], 0.212, leg[2]).scale.y = 0.6;
      line(
        friends,
        bronze,
        [
          [x - k * 0.084 * sin(a), 0.633, z + k * 0.084 * cos(a)],
          [leg[0] + 0.092 * cos(a), 0.508, leg[2] + 0.092 * sin(a)],
          [leg[0] - 0.111 * cos(a), 0.431, leg[2] - 0.111 * sin(a)],
        ],
        0.031,
      );
    }
    box(friends, edge, 0.261, 0.175, 0.262, x, 0.259, z, 0.02);
  }
  batch(friends);
  const props = group(),
    books = group(props),
    fashion = group(props),
    wheel = group(props),
    rook = group(props);
  for (let g of [books, fashion, wheel, rook]) {
    const f = group(g);
    foot(f);
    f.scale.set(0.65, 0.55, 0.65);
    cyl(g, ink, 0.37, 0.09, 0, 0.17, 0);
  }
  for (let i = 0; i < 3; i++) {
    const b = bind(books, i, true);
    b.scale.setScalar(0.413);
    b.position.set((i - 1) * 0.342, 0.288, 0);
  }
  solid(
    fashion,
    ivory,
    [
      [0, 1.37],
      [0.19, 1.51],
      [0.69, 1.21],
      [0.51, 0.91],
      [0.32, 1],
      [0.38, 0.22],
      [-0.38, 0.22],
      [-0.32, 1],
      [-0.51, 0.91],
      [-0.69, 1.21],
      [-0.19, 1.51],
    ],
    0.24,
  );
  hoop(wheel, gold, 0.65, 0.074, 0, 0.91, 0);
  for (let j = 0; j < 14; j++)
    rod(
      wheel,
      bright,
      0.015,
      [0, 0.91, 0],
      [0.65 * cos((j * pi) / 7), 0.91 + 0.65 * sin((j * pi) / 7), 0],
    );
  cyl(rook, ivory, 0.32, 1, 0, 0.7, 0);
  cyl(rook, gold, 0.43, 0.19, 0, 1.26, 0);
  for (let j = 0; j < 6; j++)
    box(
      rook,
      ivory,
      0.17,
      0.22,
      0.17,
      0.32 * cos((j * pi) / 3),
      1.43,
      0.32 * sin((j * pi) / 3),
    );
  turned(rook, enamel, [
    [0.418, 0.24],
    [0.446, 0.32],
    [0.36, 0.41],
    [0.33, 0.55],
    [0.323, 0.8],
    [0.34, 1.05],
    [0.432, 1.15],
    [0.44, 1.28],
  ]);
  for (let y of [0.35, 0.51, 0.69, 0.87, 1.05, 1.15, 1.25])
    hoop(
      rook,
      gold,
      y < 0.5 || y > 1.1 ? 0.44 : 0.337,
      0.021,
      0,
      y,
      0,
    ).rotation.x = pi / 2;
  for (let j = 0; j < 24; j++)
    for (let y of [0.59, 0.78, 0.96]) {
      let a = (j * pi) / 12;
      box(
        rook,
        j % 6 ? steel : bright,
        0.045,
        0.086,
        0.02,
        0.335 * sin(a),
        y,
        0.335 * cos(a),
      ).rotation.y = a;
    }
  for (let side of [-1, 1]) {
    line(
      fashion,
      gold,
      [
        [side * 0.42, 1.4, 0.144],
        [side * 0.19, 1.5, 0.15],
        [0, 1.27, 0.15],
        [0, 0.36, 0.15],
      ],
      0.023,
    );
    line(
      fashion,
      gold,
      [
        [side * 0.632, 1.23, 0.14],
        [side * 0.48, 0.986, 0.139],
      ],
      0.017,
    );
  }
  for (let y = 0.46; y < 1.26; y += 0.155)
    ball(fashion, gold, 0.021, 0.065, y, 0.146);
  hoop(wheel, bright, 0.573, 0.018, 0, 0.91, 0);
  hoop(wheel, enamel, 0.724, 0.025, 0, 0.91, 0);
  for (let i = 0; i < 34; i++)
    ball(
      wheel,
      gold,
      0.031,
      0.729 * sin((i * pi) / 17),
      0.91 + 0.729 * cos((i * pi) / 17),
      0,
    );
  ball(wheel, gold, 0.128, 0, 0.91, 0);

  const tokens = [knight, fashion, books, rook, wheel];
  for (let [i, g] of tokens.entries()) {
    g.userData.pick = [7, 2, 3, 1, 5][i];
    if (i) batch(g);
  }
  // A horological tour register surrounds the playable eight-by-eight board.
  const instrument = group(),
    bezel = group(instrument),
    inlay = group(instrument);
  const fire = new T.MeshBasicMaterial({ color: 0xffbb55 });
  const trace = new T.MeshBasicMaterial({ color: 0xd89a49 });
  const flame = new T.MeshBasicMaterial({ color: 0xffedaf });
  const antique = material(0x876035, 0.82, 0.33);
  const dial = material(0x100f11, 0.31, 0.41);
  const emerald = material(0x0d473a, 0.22, 0.34);
  const course = material(0x191410, 0.36, 0.36);
  const marker = material(0x382519, 0.36, 0.36);
  const flatRing = (p, m, r, t, x, y, z) => {
    const o = hoop(p, m, r, t, x, y, z);
    o.rotation.x = -pi / 2;
    return o;
  };
  // Machine the outer rim, flutes and scale as static batches.
  turned(bezel, enamel, [
    [0, -1.36],
    [6.42, -1.36],
    [6.57, -1.21],
    [6.57, -1.04],
    [6.44, -0.92],
    [6.48, -0.85],
    [6.48, -0.72],
    [0, -0.72],
  ]);
  turned(bezel, dial, [
    [6.47, -0.72],
    [6.47, -0.34],
    [6.11, -0.34],
    [6.11, -0.718],
  ]);
  for (const [r, y, d] of [
    [6.53, -1.24, 0.054],
    [6.56, -1.09, 0.034],
    [6.46, -0.84, 0.042],
    [6.48, -0.37, 0.04],
    [6.12, -0.34, 0.02],
    [6.01, -0.696, 0.028],
    [5.77, -0.697, 0.014],
    [5.53, -0.701, 0.016],
    [4.99, -0.699, 0.021],
    [4.83, -0.692, 0.015],
  ])
    flatRing(bezel, gold, r, d, 0, y, 0);
  for (let i = 0; i < 256; i++) {
    let a = (2 * pi * i) / 256,
      n = i % 4 === 0;
    box(
      bezel,
      n ? bright : brass,
      n ? 0.043 : 0.02,
      0.018,
      n ? 0.13 : 0.072,
      6.19 * sin(a),
      -0.332,
      -6.19 * cos(a),
    ).rotation.y = -a;
    box(
      bezel,
      i % 2 ? steel : antique,
      0.038,
      0.272,
      0.043,
      6.469 * sin(a),
      -0.562,
      -6.469 * cos(a),
    ).rotation.y = -a;
    if (n)
      flatRing(
        bezel,
        brass,
        0.066,
        0.014,
        6.318 * sin(a),
        -0.324,
        -6.318 * cos(a),
      );
  }
  for (let s of [-1, 1]) {
    for (let a of [4.059, 4.297]) {
      box(bezel, gold, a * 2, 0.02, 0.019, 0, -0.056, s * a);
      box(bezel, gold, 0.019, 0.02, a * 2, s * a, -0.056, 0);
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 2; j++) {
        const letter = printFace(
          instrument,
          0.29,
          0.246,
          j ? s * 4.173 : i - 3.5,
          -0.031,
          j ? i - 3.5 : s * 4.173,
          (ctx, w, h) => {
            ctx.fillStyle = "#ffe0a5";
            ctx.font = "bold .197px Georgia";
            ctx.fillText(j ? String(8 - i) : "abcdefgh"[i], w / 2, h / 2);
          },
        );
        letter.rotation.x = -pi / 2;
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const g = group(bezel);
    g.rotation.y = (i * pi) / 2;
    for (let j = 0; j < 3; j++) {
      const r = 0.53 - 0.068 * j;
      flatRing(g, j === 2 ? bright : antique, r, 0.019, 0, -0.644, 5.245);
    }
    for (let j = 0; j < 12; j++) {
      let a = (j * pi) / 6;
      box(
        g,
        bright,
        0.031,
        0.038,
        0.15,
        0.282 * cos(a),
        -0.633,
        5.245 + 0.282 * sin(a),
      ).rotation.y = pi / 2 - a;
    }
    cyl(g, gold, 0.208, 0.087, 0, -0.65, 5.245);
    cyl(g, ink, 0.155, 0.104, 0, -0.647, 5.245);
    ball(g, bright, 0.066, 0, -0.587, 5.245);
  }
  batch(bezel);
  // Static inlays stay on the tiles as the status lights change.
  for (let i = 0; i < 64; i++) {
    let [x, z] = pos(i);
    flatRing(inlay, antique, 0.119, 0.012, x, 0.018, z);
    cyl(inlay, dial, 0.104, 0.012, x, 0.018, z);
    for (let s of [-1, 1])
      for (let k of [-1, 1]) {
        box(
          inlay,
          antique,
          0.108,
          0.006,
          0.012,
          x + 0.37 * k,
          0.014,
          z + 0.421 * s,
        );
        box(
          inlay,
          antique,
          0.012,
          0.006,
          0.108,
          x + 0.421 * k,
          0.014,
          z + 0.37 * s,
        );
      }
  }
  batch(inlay);
  const jewels = new T.InstancedMesh(
    new T.SphereGeometry(0.075, 14, 8),
    new T.MeshBasicMaterial(),
    128,
  );
  instrument.add(jewels);
  jewels.frustumCulled = false;
  const onColor = new T.Color(0xffce70),
    offColor = new T.Color(0x352418),
    greenColor = new T.Color(0x87ecc0);
  const cursor = group(instrument);
  for (let r of [0.418, 0.476])
    flatRing(cursor, r > 0.43 ? bright : flame, r, 0.014, 0, 0.022, 0);
  for (let i = 0; i < 32; i++)
    box(
      cursor,
      fire,
      0.014,
      0.013,
      i % 4 ? 0.048 : 0.026,
      0.448 * sin((i * pi) / 16),
      0.036,
      0.448 * cos((i * pi) / 16),
    ).rotation.y = (i * pi) / 16;
  batch(cursor);
  const flare = new T.PointLight(0xff9c32, 3.8, 2.6, 2);
  instrument.add(flare);
  const nextLight = new T.PointLight(0x56efbb, 1.56, 1.96);
  instrument.add(nextLight);
  const atlas = Array.from({ length: 9 }, (_, i) => {
    const el = document.createElement("canvas");
    el.width = el.height = 128;
    const c = el.getContext("2d");
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#fff";
    c.font = "bold 101px Georgia";
    c.fillText(String(i), 64, 60);
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
    });
  });
  const options = Array.from({ length: 8 }, () => {
    let g = group(instrument);
    cyl(g, ink, 0.303, 0.055, 0, 0.041, 0);
    const border = flatRing(g, gold, 0.288, 0.021, 0, 0.074, 0);
    const number = mesh(
      g,
      new T.PlaneGeometry(0.494, 0.494),
      atlas[0],
      0,
      0.087,
      0,
    );
    number.rotation.x = -pi / 2;
    return { g, border, number };
  });
  const arc = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), flame, 17);
  arc.frustumCulled = false;
  instrument.add(arc);
  const sparks = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), fire, 26);
  sparks.frustumCulled = false;
  instrument.add(sparks);
  const states = tour.map((from, i) => choices(tour.slice(0, i + 1)));
  const visited = tour.map((_, i) => tour.indexOf(i));
  function animateRegister(step, fraction, time, fast) {
    const here = tour[step],
      next = tour[Math.min(63, step + 1)];
    const [x, z] = pos(here),
      [tx, tz] = pos(next);
    const h = smooth((fraction - 0.24) / 0.72);
    const lift = 4 * h * (1 - h) * (fast ? 0.29 : 1);
    const px = x + (tx - x) * h,
      pz = z + (tz - z) * h;
    knight.position.set(px, 0.035 + 0.78 * lift, pz);
    knight.scale.setScalar(0.508);
    knight.rotation.y = 0.08 + 0.18 * sin(time * 0.85);
    knight.rotation.z = -(tx - x) * lift * 0.043;
    cursor.position.set(x, 0.026, z);
    cursor.rotation.y = time * 0.5;
    flare.position.set(px, 0.64 + 0.78 * lift, pz + 0.14);
    flare.intensity = 0.64 + 0.25 * lift + 0.09 * cos(4 * time);
    nextLight.visible = !fast && step !== 63;
    nextLight.position.set(tx, 0.48, tz);
    const ranked = states[step];
    options.forEach(({ g, border, number }, i) => {
      g.visible = !fast && i < ranked.length && h < 0.97;
      if (!g.visible) return;
      const { dest, exits } = ranked[i],
        [a, b] = pos(dest);
      g.position.set(a, 0.016, b);
      g.scale.setScalar((dest === next ? 1.38 : 1.18) * (1 - h * 0.55));
      border.material = dest === next ? meterGreen : gold;
      number.material = atlas[exits];
    });
    for (let i = 0; i < 64; i++) {
      const [a, b] = pos(i),
        u = (i * pi) / 32,
        done = visited[i] <= step;
      pin.position.set(a, 0.038, b);
      pin.scale.set(1, 0.31, 1);
      pin.updateMatrix();
      jewels.setMatrixAt(i, pin.matrix);
      jewels.setColorAt(i, done ? onColor : offColor);
      pin.position.set(6.318 * sin(u), -0.307, -6.318 * cos(u));
      pin.scale.set(0.73, 0.63, 0.73);
      pin.updateMatrix();
      jewels.setMatrixAt(i + 64, pin.matrix);
      jewels.setColorAt(
        i + 64,
        i <= step ? (step === 63 ? greenColor : onColor) : offColor,
      );
    }
    jewels.instanceMatrix.needsUpdate = jewels.instanceColor.needsUpdate = true;
    arc.visible = !fast && step < 63;
    for (let i = 0; i < 17; i++) {
      let u = (i + 1) / 18;
      pin.position.set(
        x + (tx - x) * u,
        0.09 + 0.91 * 4 * u * (1 - u),
        z + (tz - z) * u,
      );
      pin.scale.setScalar(
        (0.009 + 0.016 * (0.5 + 0.5 * cos(time * 5 - u * 8))) * (1 - h),
      );
      pin.updateMatrix();
      arc.setMatrixAt(i, pin.matrix);
    }
    arc.instanceMatrix.needsUpdate = true;
    const phase = step === 63 ? time % 1 : Math.min(1, fraction / 0.47);
    sparks.visible = !fast && step > 0 && phase < 1;
    for (let i = 0; i < 26; i++) {
      const r = 0.28 + phase * (0.24 + 0.46 * sin(i * 41) ** 2),
        a = i * 2.39996;
      pin.position.set(
        x + r * cos(a),
        0.065 + phase * (1 - phase) * (1.02 + 0.96 * cos(i * 19)),
        z + r * sin(a),
      );
      pin.scale.setScalar(0.022 * (1 - phase));
      pin.updateMatrix();
      sparks.setMatrixAt(i, pin.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 63; i++) {
      const o = marks[i];
      o.visible = i < step || (i === step && h > 0);
      if (!o.visible) continue;
      original[i].decompose(o.position, o.quaternion, o.scale);
      o.material = i >= step - 2 ? flame : i >= step - 8 ? fire : trace;
      if (i === step) {
        o.scale.y = h;
        o.position.set((x + px) * 0.5, 0.042, (z + pz) * 0.5);
      }
    }
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const sun = scene.children[0];
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.005;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const original = marks.map((o) => o.matrix.clone());
  marks.forEach((o, i) => {
    o.updateMatrix();
    original[i].copy(o.matrix);
  });
  // Reflected camera sees only the pieces. Sample the image on the varnish.
  const polish = new T.WebGLRenderTarget(768, 768, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const mirror = camera.clone(),
    pixels = new T.Vector2(),
    strength = { value: 0 },
    floorLight = { value: 1 },
    tourActive = { value: 0 };
  const centers = tokens.map(() => new T.Vector2());
  for (const mat of [dark, pale]) {
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, {
        polish: { value: polish.texture },
        pixels: { value: pixels },
        strength,
        floorLight,
        tourActive,
        centers: { value: centers },
      });
      shader.fragmentShader =
        "uniform sampler2D polish;uniform vec2 pixels; uniform float strength;uniform float floorLight;uniform float tourActive;uniform vec2 centers[5];varying vec3 tablePos;\n" +
        shader.fragmentShader;
      shader.vertexShader =
        "varying vec3 tablePos;\n" +
        shader.vertexShader.replace(
          "#include <worldpos_vertex>",
          "#include <worldpos_vertex>\n tablePos=(modelMatrix*vec4(transformed,1.)).xyz;",
        );
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float contact=1.;
        for(int i=0;i<5;i++){
          float r=length(tablePos.xz-centers[i])/(i==0?(tourActive>.5?.51:1.12):.66);
          contact*=smoothstep(.59,1.22,r)*.86+.14;
        }
        outgoingLight*=mix(1.,contact,strength)*floorLight;
        vec2 st=gl_FragCoord.xy/pixels;
        vec3 reflection=texture2D(polish,vec2(1.-st.x,st.y),1.1).rgb;
        outgoingLight+=reflection*strength*.31*step(-.012,tablePos.y);
        #include <opaque_fragment>`,
      );
    };
  }
  function reflect(home, aim) {
    strength.value = home ? 1 : 0;
    tourActive.value = Number(instrument.visible);
    floorLight.value = instrument.visible
      ? 0.242
      : analytics.visible || library.visible || hall.visible
        ? 0.184
        : outfits.visible
          ? 0.185
          : bike.visible
            ? 0.29
            : 1;
    if (!home) return;
    renderer.getDrawingBufferSize(pixels);
    mirror.copy(camera);
    mirror.position.y *= -1;
    mirror.up.set(0, -1, 0);
    mirror.lookAt(aim.x, -aim.y, aim.z);
    tokens.forEach((g, i) => centers[i].set(g.position.x, g.position.z));
    if (bike.visible || outfits.visible)
      centers.forEach((c, i) =>
        c.set(i < 2 ? (i ? 1 : -1) * (bike.visible ? 1.92 : 3.82) : 88, 0),
      );
    if (library.visible || analytics.visible) {
      centers.forEach((c, i) =>
        c.set(
          i ? 80 : library.visible ? -2.32 : -2.022,
          library.visible ? 0.754 : 0.891,
        ),
      );
    }
    if (hall.visible)
      centers.forEach((c, i) =>
        c.set(i < 3 ? cups[i].position.x : 80, i < 3 ? cups[i].position.z : 80),
      );
    if (instrument.visible)
      centers.forEach((c, i) =>
        c.set(i ? 88 : knight.position.x, i ? 88 : knight.position.z),
      );
    const hidden = scene.children.filter(
      (g) =>
        g.visible &&
        !g.isLight &&
        g !== props &&
        g !== knight &&
        g !== bike &&
        g !== outfits &&
        g !== library &&
        g !== hall &&
        g !== analytics,
    );
    hidden.forEach((g) => (g.visible = false));
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(polish);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = true;
    hidden.forEach((g) => (g.visible = true));
  }

  // Linear depth drives a shallow-focus lens for the close shots.
  const buffer = new T.WebGLRenderTarget(1, 1, {
    samples: 4,
    type: T.HalfFloatType,
  });
  buffer.depthTexture = new T.DepthTexture(1, 1);
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const lens = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      frame: { value: buffer.texture },
      depth: { value: buffer.depthTexture },
      resolution: { value: new T.Vector2() },
      focus: { value: 9 },
      iris: { value: 1 },
      time: { value: 0 },
    },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D frame,depth;
    uniform vec2 resolution;
    uniform float focus,iris,time;
    float hash(vec2 p){return fract(sin(dot(p,vec2(23.313,17.92)))*1234.891);}
    void main(){
      float z=texture2D(depth,v).x;
      float d=.05*110./(110.-z*109.95);
      float r=clamp(abs(1.-focus/d)*iris-.42,0.,10.);
      vec4 c=texture2D(frame,v);
      float w=1.;
      vec3 glow=vec3(0.);
      float phi=hash(floor(gl_FragCoord.xy))*.65;
      for(int i=1;i<=16;i++){
        float f=float(i)/16.;
        float a=phi+float(i)*2.39996;
        vec2 delta=vec2(cos(a),sin(a))*sqrt(f)/resolution*resolution.y/740.;
        if(r>.1&&z<.99999){
          vec4 b=texture2D(frame,v+r*delta);
          float k=1.+min(4.,b.r*.72);
          c+=b*k;w+=k;
        }
        glow+=max(vec3(0.),texture2D(frame,v+delta*(4.+f*12.)).rgb-.82);
      }
      c/=w;
      c.rgb+=glow*.005;
      c.rgb*=1.-.52*dot(v-.5,v-.5);
      if(c.a>.001)c.rgb/=c.a;
      gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), lens));
  function expose(aim, iris) {
    const u = lens.uniforms;
    renderer.getDrawingBufferSize(u.resolution.value);
    buffer.setSize(u.resolution.value.x, u.resolution.value.y);
    u.focus.value = camera.position.distanceTo(aim);
    u.iris.value = iris;
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, eye);
  }

  const ray = new T.Raycaster();
  // Make the open spaces between spokes clickable, including on touch screens.
  for (const [parent, x, y, r] of [
    [knight, 0.18, 2.04, 0.81],
    [knight, 0.05, 0.937, 0.43],
    [wheel, 0, 0.91, 0.72],
  ]) {
    const target = mesh(
      parent,
      new T.SphereGeometry(r, 12, 8),
      new T.MeshBasicMaterial({ visible: false }),
      x,
      y,
      0,
    );
    target.scale.z = 0.43;
  }
  function pick(x, y) {
    ray.setFromCamera(new T.Vector2(x, y), camera);
    if (library.visible || hall.visible) {
      let obj = ray.intersectObjects(library.visible ? volumes : cups)[0]
        ?.object;
      while (obj && obj.userData.book == null && obj.userData.award == null)
        obj = obj.parent;
      return obj?.userData.book ?? obj?.userData.award;
    }
    let o = ray.intersectObjects(tokens)[0]?.object;
    while (o && !o.userData.pick) o = o.parent;
    return o?.userData.pick;
  }
  function resize(w, h, dpr = 1) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  function draw(mode, t, yaw = 0, zoom = 1, step = 0, open = 1, shot = null) {
    const home = mode === 0,
      show = mode === 4,
      spin = sin(t * 0.55) * 0.08;
    props.visible = home && open > 0.55;
    track.visible = show;
    ride.visible = mode === 5;
    bike.visible = mode === 6;
    if (bike.visible) cycle(t);
    library.visible = mode === 3;
    analytics.visible = mode === 1;
    if (library.visible) writeScene(t, shot?.[9]);
    hall.visible = mode === 7;
    if (hall.visible) celebrate(t);
    if (analytics.visible) analyze(t);
    outfits.visible = mode === 2;
    tokens.forEach((g, i) => {
      g.visible = home || (!i && (show || mode === 1));
      let [x, z] = pos([27, 16, 46, 49, 14][i]);
      g.position.set(x, 0.04, z);
      g.rotation.y = i === 0 ? 0.12 : 0.42;
      g.scale.setScalar(i ? smooth((open - 0.55) / 0.44) : 1.14);
    });
    let fraction = step % 1;
    step = Math.floor(step);
    instrument.visible = show;
    knight.rotation.z = 0;
    if (show) {
      track.position.y = 0;
      animateRegister(step, fraction, t, Boolean(shot?.[8]));
    }
    if (mode === 1) {
      knight.position.set(-2.022, 0.018, 0.891);
      knight.rotation.y = 0.066 + 0.238 * cos((t * pi) / 3);
      knight.scale.setScalar(1.11);
    } else if (open < 1) {
      knight.position.y =
        mode === 1 ? 0.54 : 0.018 + 1.02 * (1 - smooth(open / 0.8));
      knight.rotation.y = -0.1 + 0.16 * cos(t);
    }
    for (let [i, o] of tiles.entries()) {
      const [x, z] = pos(i),
        k = Math.abs(Math.floor(7 * sin(i * 73))) % 5;
      let heatOn = open < 0.42 + (0.13 * (x + 3.5)) / 7;
      o.visible = !ride.visible && (!heatOn || i < 56);
      o.position.z = z + (heatOn ? 0.5 : 0);
      o.position.x = x;

      o.material = heatOn ? heat[k] : (i + (i >> 3)) % 2 ? dark : pale;
      if (show) {
        if (visited[i] < step)
          o.material = (i + (i >> 3)) % 2 ? course : marker;
        if (i === tour[step + 1]) o.material = emerald;
      }
      if (i === 27 && !show && !analytics.visible)
        knight.position.z = mode === 1 ? 0 : -0.5 * smooth(open);
      o.scale.y = heatOn ? 1 + k * 0.56 * (1 + 0.5 * sin(t * 2 + i)) : 1;
      o.position.y = -0.075 + (o.scale.y - 1) * 0.085;
      o.rotation.x = mode === 2 ? pi * smooth((t - 0.05 * (x + z)) / 0.85) : 0;
    }
    jackets.forEach((g, i) => {
      const u = smooth(t / 1.7);
      g.position.x = (i - 1) * (1.18 + 1.17 * u);
      g.rotation.y =
        (1 - u) * 1.08 + 0.13 * (1 - i) + 0.066 * sin(1.45 * t + i);
      g.rotation.z = 0.024 * sin(1.7 * t + 0.8 * i);
    });
    if (mode === 5 && t < 1.6) {
      const q = smooth(t / 1.6);
      track.visible = true;
      track.position.y = 0.32;
      for (let i = 0; i < 63; i++) {
        const ends = [i, i + 1].map((n) => {
          const [x, z] = pos(tour[n]);
          return new V(x, 0, z).lerp(curve.getPointAt(n / 63), q);
        });
        const d = ends[1].clone().sub(ends[0]),
          bar = marks[i];
        bar.visible = true;
        bar.material = glow;
        bar.position.copy(ends[0]).lerp(ends[1], 0.5);
        bar.scale.y = d.length() / Math.sqrt(5);
        bar.quaternion.setFromUnitVectors(new V(0, 1, 0), d.normalize());
      }
      land.scale.y = 0.001 + q;
      team.scale.y = 0.001 + q;
    } else if (mode === 5) {
      land.scale.y = team.scale.y = 1;
    }
    if (ride.visible) {
      let u = (t % 12) / 12,
        rest = u > 0.51 && u < 0.72;
      team.visible = !rest;
      friends.visible = rest;

      riders.forEach(({ g, legs }, j) => {
        let f =
          ((Math.min(u, 0.51) + Math.max(0, u - 0.72)) / 0.79 +
            0.1 -
            j * 0.081 +
            1) %
          1;
        let d = curve.getTangentAt(f);
        g.position.copy(curve.getPointAt(f));
        g.position.y = 0.195;
        g.rotation.y = -Math.atan2(d.z, d.x);
        legs.forEach(([a, b, joint, shoe], k) => {
          let phase = (rest ? 0 : -f * 25 * pi) + k * pi,
            z = k ? 0.1 : -0.1;
          let hip = new V(-0.19, 0.672, z),
            foot = new V(
              -0.07 + 0.107 * cos(phase),
              0.196 + 0.107 * sin(phase),
              z,
            ),
            diff = foot.clone().sub(hip);
          let knee = hip
            .clone()
            .lerp(foot, 0.5)
            .addScaledVector(
              new V(-diff.y, diff.x, 0).normalize(),
              Math.sqrt(0.32 ** 2 - diff.lengthSq() / 4),
            );
          joint.position.copy(knee);
          shoe.position.copy(foot);
          shoe.scale.set(1.7, 0.66, 1);
          for (let [m, s, e] of [
            [a, hip, knee],
            [b, knee, foot],
          ]) {
            m.position.copy(s).lerp(e, 0.5);
            m.scale.y = 0.32;
            m.quaternion.setFromUnitVectors(
              new V(0, 1, 0),
              e.clone().sub(s).normalize(),
            );
          }
        });
      });
    }
    for (const [g, r] of gears) g.rotation.z = t * r;
    scene.environmentIntensity =
      mode === 2 ? 0.77 : mode === 6 ? 0.69 : mode === 5 ? 0.82 : 0.43;
    sun.intensity =
      mode === 2 ? 1.75 : mode === 6 ? 1.3 : mode === 5 ? 1.86 : 0.91;
    spot.position.x = -1.2 + sin(t * 0.44) * 1.25;
    spot.intensity = mode === 2 ? 22 : mode === 6 ? 41 : 103;
    spot.position.z = mode === 2 || mode === 6 ? 2.15 : -2.8;
    spot.target.position.y = mode === 2 || mode === 6 ? 2 : 0;
    if (analytics.visible || library.visible || hall.visible) {
      spot.position.set(-1.8 + 1.5 * sin((t * pi) / 3), 5, 2.37);
      spot.target.position.y = 2.11;
      spot.intensity = 26;
      scene.environmentIntensity = 0.566;
      sun.intensity = 1.28;
    }
    if (hall.visible || library.visible) {
      sun.intensity = 1.72;
      scene.environmentIntensity = 0.74;
      spot.intensity = hall.visible ? 32 : 16;
      spot.position.x = 2.2 * sin(0.92 * t);
    }
    if (show) {
      scene.environmentIntensity = 0.64;
      sun.intensity = 1.32;
      spot.position.set(-1.1, 6, 2.5);
      spot.intensity = 20;
      spot.target.position.set(
        knight.position.x * 0.64,
        0,
        knight.position.z * 0.64,
      );
    } else {
      spot.target.position.x = spot.target.position.z = 0;
    }
    spot.target.updateMatrixWorld();
    dust.rotation.y = t * 0.024;
    let a = yaw + 0.33 + spin,
      high =
        show || mode === 2 || mode === 3
          ? 1.12
          : mode === 5
            ? 0.56
            : 0.17 + 0.25 * open;
    let distance = (8.6 + open * 12.6) * Math.max(1, 1 / camera.aspect) * zoom;
    if (mode === 5) distance *= 0.91 + 0.08 * sin(t * 0.65);
    camera.position.set(
      distance * sin(a) * cos(high),
      distance * sin(high),
      distance * cos(a) * cos(high),
    );
    const aim = new V(-0.5 * (1 - open), 0.56 + (1 - open) * 2.12, 0);
    if (!shot && (mode === 6 || mode === 2)) {
      const custom = mode === 6;
      const az = yaw + (custom ? 0.22 : 0.03) + 0.19 * sin(t * 0.43);
      const radius =
        (custom ? 11 : 12.65) * zoom * Math.max(1, 1.22 / camera.aspect);
      camera.position.set(
        radius * sin(az),
        custom ? 2.85 : 2.59,
        radius * cos(az),
      );
      aim.set(0, custom ? 1.64 : 1.96, 0);
    }
    if (!shot && show) {
      const e = 1 - zoom,
        az = yaw + 0.118 + 0.12 * sin(t * 0.36),
        r = (23.3 - 16.24 * e) * Math.max(1, 1 / camera.aspect);
      aim.set(
        knight.position.x * e,
        0.17 + 0.63 * e + knight.position.y * 0.43 * e,
        knight.position.z * e,
      );
      const inclination = 1.085 - 0.674 * e;
      camera.position
        .set(
          r * sin(az) * cos(inclination),
          r * sin(inclination),
          r * cos(az) * cos(inclination),
        )
        .add(aim);
    }
    if (!shot && (hall.visible || library.visible)) {
      const d = 12.35 * zoom * Math.max(1, 1.23 / camera.aspect);
      camera.position.set(sin(yaw + 0.15) * d, 3.16, cos(yaw + 0.15) * d);
      aim.set(0, 1.79, 0);
    }
    if (!shot && camera.fov !== 33) {
      camera.fov = 33;
      camera.updateProjectionMatrix();
    }
    if (shot) {
      const [x, y, z, tx, ty, tz, fov] = shot;
      camera.position.set(x, y, z);
      aim.set(tx, ty, tz);
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(aim);
    if (show)
      options.forEach(
        ({ number }) =>
          (number.rotation.z = -Math.atan2(
            camera.position.x - aim.x,
            camera.position.z - aim.z,
          )),
      );
    reflect(
      show ||
        (home && open > 0.55) ||
        analytics.visible ||
        hall.visible ||
        library.visible ||
        bike.visible ||
        outfits.visible,
      aim,
    );
    if (
      (shot || (show && zoom < 0.98) || (home && open < 1)) &&
      renderer.extensions.has("EXT_color_buffer_float")
    )
      expose(aim, shot ? shot[7] : show ? 16 * (1 - zoom) : 20 * (1 - open));
    else renderer.render(scene, camera);
  }
  return { resize, draw, pick, tour };
}
