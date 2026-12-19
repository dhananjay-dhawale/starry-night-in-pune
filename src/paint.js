import * as T from "three";
export const v = (...a) => new T.Vector3(...a);
let seed = 3822;
export const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export function canvasTexture(draw, size = 512) {
  const c = document.createElement("canvas");
  c.height = c.width = size;
  draw(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function brush(c, x, y, w, h, color, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-w / 2, 0);
  c.quadraticCurveTo(-w * 0.25, -h, w * 0.55, 0);
  c.quadraticCurveTo(0, h, -w / 2, 0);
  c.fill();
  c.restore();
}
function paint(c, n, road) {
  c.fillStyle = road ? "#20325b" : "#ded4bb";
  c.fillRect(0, 0, n, n);
  if (road)
    for (let i = 0; i < 20; i++)
      for (let j = -1; j < 12; j++) {
        let x = ((j + (i % 2) / 2) * n) / 11,
          y = (i * n) / 20;
        c.fillStyle = [
          "#656ea1",
          "#556898",
          "#465583",
          "#747fa8",
          "#ab8470",
          "#657897",
        ][Math.floor(random() * 6)];
        c.beginPath();
        c.roundRect(x, y, n / 11 - 1, n / 20 - 2, 4);
        c.fill();
      }
  for (let i = 0; i < 12000; i++) {
    let x = random() * n,
      y = random() * n;
    brush(
      c,
      x,
      y,
      random() * 24 + 3,
      1 + random() * 5,
      random() < 0.5 ? "#fff2ca42" : "#131b442d",
      road ? Math.sin(y / 40) * 0.25 : Math.sin(x / 44) * 0.7,
    );
  }
}
export const oil = canvasTexture((c, n) => paint(c, n, false));
export const paving = canvasTexture((c, n) => paint(c, n, true));
export const glow = canvasTexture((c, n) => {
  const a = n / 2,
    g = c.createRadialGradient(a, a, 0, a, a, a);
  g.addColorStop(0, "#ffeb9f");
  g.addColorStop(0.22, "#ffb22f70");
  g.addColorStop(1, "#ff950000");
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
}, 128);
const cache = new Map();
export function mat(color) {
  if (color.isMaterial) return color;
  if (!cache.has(color))
    cache.set(color, new T.MeshLambertMaterial({ color, map: oil }));
  return cache.get(color);
}
export function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function mesh(parent, geo, color, x, y, z) {
  const m = new T.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 10, 8),
  cylinder = new T.CylinderGeometry(1, 1, 1, 9);
function shape(geo, p, c, x, y, z, a, b, d) {
  let m = mesh(p, geo, c, x, y, z);
  m.scale.set(a, b, d);
  return m;
}
export const box = (...a) => shape(cube, ...a),
  ball = (...a) => shape(sphere, ...a);
export function rod(p, c, a, b, r) {
  let dir = v(...b).sub(v(...a)),
    mid = v(...a).addScaledVector(dir, 0.5);
  let m = shape(cylinder, p, c, ...mid.toArray(), r, dir.length(), r);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
  return m;
}
// Batch repeated geometry after assembling the scenery.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const batches = new Map(),
    inv = root.matrixWorld.clone().invert();
  root.traverse((m) => {
    if (m.isMesh) {
      const key = m.geometry.uuid + m.material.uuid;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(m);
    }
  });
  for (const rows of batches.values())
    if (rows.length > 1) {
      const m = new T.InstancedMesh(
        rows[0].geometry,
        rows[0].material,
        rows.length,
      );
      rows.forEach((r, i) => {
        m.setMatrixAt(i, r.matrixWorld.clone().premultiply(inv));
        r.removeFromParent();
      });
      root.add(m);
    }
}
export function spot(p, x, y, z, size) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.6,
    }),
  );
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  p.add(s);
}
