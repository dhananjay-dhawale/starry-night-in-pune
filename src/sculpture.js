import * as T from "three";
import { group, mesh, ball, oil, v } from "./paint.js";

// Carve the knight from a stack of elliptical sections. A separate muzzle
// allows the negative space between jaw and chest to stay open.
export function sculpture(pavilion) {
  const mount = group(pavilion, 0, 0, -2);
  mount.rotation.y = -0.28;
  const gold = new T.MeshPhongMaterial({
    color: 0xe7a348,
    map: oil,
    specular: 0xffe6b1,
    shininess: 21,
  });
  const edge = new T.MeshPhongMaterial({
    color: 0xffca72,
    map: oil,
    specular: 0xffe0a0,
    shininess: 15,
  });
  const copper = 0x90421c,
    ebony = 0x321c29;
  function tube(points, color, radius) {
    const path = new T.CatmullRomCurve3(points.map((a) => v(...a)));
    mesh(mount, new T.TubeGeometry(path, 16, radius, 6, false), color, 0, 0, 0);
  }
  function carve(rows) {
    const verts = [],
      uv = [],
      tris = [],
      n = 24;
    rows.forEach(([x, y, w, d], i) => {
      for (let j = 0; j <= n; j++) {
        const a = (j * 2 * Math.PI) / n;
        verts.push(x + w * Math.cos(a), y, d * Math.sin(a));
        uv.push(j / n, i / (rows.length - 1));
        const k = i * (n + 1) + j;
        if (i && j) tris.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
      }
    });
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    shape.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    shape.setIndex(tris);
    shape.computeVertexNormals();
    mesh(mount, shape, gold, 0, 0, 0);
  }
  const base = [
    [0, 0.04],
    [0.93, 0.04],
    [0.99, 0.11],
    [0.98, 0.18],
    [0.84, 0.24],
    [0.83, 0.31],
    [0.74, 0.35],
    [0.66, 0.51],
    [0.72, 0.58],
    [0.85, 0.62],
    [0.84, 0.7],
    [0.66, 0.76],
    [0, 0.76],
  ];
  mesh(
    mount,
    new T.LatheGeometry(
      base.map((p) => new T.Vector2(...p)),
      48,
    ),
    gold,
    0,
    0,
    0,
  );
  for (const [r, y] of [
    [0.94, 0.203],
    [0.82, 0.3],
    [0.73, 0.56],
    [0.84, 0.66],
  ])
    mesh(
      mount,
      new T.TorusGeometry(r, 0.023, 6, 36),
      copper,
      0,
      y,
      0,
    ).rotation.x = Math.PI / 2;
  carve([
    [0, 0.74, 0.66, 0.58],
    [-0.04, 0.92, 0.59, 0.52],
    [-0.16, 1.11, 0.51, 0.43],
    [-0.25, 1.4, 0.41, 0.39],
    [-0.29, 1.67, 0.35, 0.36],
    [-0.25, 1.86, 0.36, 0.35],
    [-0.17, 2.06, 0.38, 0.33],
    [-0.074, 2.33, 0.41, 0.3],
    [0.02, 2.51, 0.39, 0.258],
    [0.08, 2.64, 0.27, 0.18],
    [0.1, 2.7, 0.02, 0.03],
  ]);
  carve([
    [0.83, 1.73, 0.04, 0.02],
    [0.82, 1.77, 0.18, 0.153],
    [0.79, 1.86, 0.225, 0.2],
    [0.65, 2, 0.35, 0.19],
    [0.42, 2.12, 0.5, 0.235],
    [0.32, 2.3, 0.49, 0.28],
    [0.24, 2.48, 0.37, 0.266],
    [0.19, 2.62, 0.246, 0.184],
    [0.15, 2.68, 0.015, 0.035],
  ]);
  for (let side of [-1, 1]) {
    const z = side * 0.25;
    const ear = mesh(
      mount,
      new T.ConeGeometry(0.127, 0.48, 9),
      edge,
      0.126,
      2.726,
      z * 0.71,
    );
    ear.rotation.z = -0.33;
    ball(mount, gold, 0.053, 2.22, z * 0.71, 0.258, 0.259, 0.171);
    ball(mount, ebony, 0.411, 2.38, z * 1.045, 0.062, 0.048, 0.04);
    ball(mount, edge, 0.435, 2.397, z * 1.18, 0.018, 0.017, 0.013);
    ball(mount, copper, 0.93, 1.917, z * 0.61, 0.059, 0.028, 0.032);
    tube(
      [
        [0.55, 2.283, z * 0.85],
        [0.766, 2.107, z * 0.79],
        [1, 1.997, 0],
      ],
      edge,
      0.028,
    );
    tube(
      [
        [-0.17, 2.58, z * 0.85],
        [0.225, 2.277, z * 1.39],
        [0.672, 1.943, z * 0.77],
      ],
      copper,
      0.03,
    );
    tube(
      [
        [0.652, 1.939, z * 0.75],
        [0.05, 1.45, z * 1.55],
        [-0.494, 1.08, z * 1.31],
      ],
      copper,
      0.021,
    );
    ball(mount, edge, 0.206, 2.302, z * 1.42, 0.063, 0.063, 0.029);
    for (let i = 0; i < 11; i++) {
      const t = i / 10,
        h = 1.12 + t * 1.49,
        x = -0.59 + 0.46 * t ** 3;
      tube(
        [
          [x + 0.09, h, z * 0.84],
          [x - 0.11, h - 0.026, z],
          [x - 0.28, h - 0.29, z * 0.98],
          [x - 0.23, h - 0.374, z * 0.77],
        ],
        i % 2 ? copper : edge,
        0.064,
      );
    }
  }
}
