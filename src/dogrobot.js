// Step 4 of the dog section: the finished robot as it could look (artist's impression, not built yet).
// The same design as the hero's robot (src/k9.js): white panelled shells, black joint hubs with glowing
// orange rings, a segmented neck and tail, an angled visor head. Built from plain Three.js shapes on the
// filmed dog's kinematic links, so it walks with the real gait. No downloaded model.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const UPY = new T.Vector3(0, 1, 0), X = new T.Vector3(1, 0, 0);

export function buildRobot(KG, Lref) {
  const root = new T.Group();
  const groups = Object.fromEntries(KG.links.map((l) => { const g = new T.Group(); root.add(g); return [l.id, g]; }));
  const V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const u = Lref; // sizes are fractions of the dog's reference length

  // ---- paints ----
  const white = new T.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.42, metalness: 0.05 });
  const seam = new T.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.6 });
  const dark = new T.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.45, metalness: 0.35 });
  const orange = new T.MeshStandardMaterial({ color: 0xf37321, emissive: 0xf37321, emissiveIntensity: 0.75, roughness: 0.4 });
  const mesh = (geo, mat, parent) => { const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // a tapered, eight-sided shell from a to b (reads as panels)
  function shell(parent, a, b, ra, rb, mat) {
    const d = b.clone().sub(a), len = d.length();
    const m = mesh(new T.CylinderGeometry(rb, ra, len, 8), mat, parent);
    m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UPY, d.normalize());
    return m;
  }
  // a joint hub: black disc on the lateral axis, an orange ring on its outer face
  function hub(parent, at, r, side) {
    const h = new T.Group(); h.position.copy(at); parent.add(h);
    mesh(new T.CylinderGeometry(r, r, r * 0.9, 28), dark, h);
    const ring = mesh(new T.TorusGeometry(r * 0.62, r * 0.11, 10, 32), orange, h);
    ring.rotation.x = Math.PI / 2; ring.position.y = side * r * 0.47;
    const cap = mesh(new T.CylinderGeometry(r * 0.25, r * 0.25, r * 0.96, 16), dark, h);
    cap.position.y = side * 0.01 * r;
    return h;
  }

  // ---- legs ----
  const LEGS = [['upper_arm', 'forearm', 'metacarpus'], ['thigh', 'shank', 'metatarsus']];
  for (const s of ['l', 'r']) {
    const side = s === 'r' ? -1 : 1; // outward along y
    for (const [up, mid, low] of LEGS) {
      const tip = (id) => V(KG.links.find((l) => l.id === `${id}_${s}`).tip_m);
      const O = new T.Vector3();
      // upper: white, wide, an orange stripe on the outside
      const gu = groups[`${up}_${s}`], tu = tip(up);
      shell(gu, O, tu, u * 0.062, u * 0.044, white);
      const stripe = mesh(new T.BoxGeometry(u * 0.012, tu.length() * 0.55, u * 0.008), orange, gu);
      stripe.position.copy(tu).multiplyScalar(0.45); stripe.position.y += side * u * 0.046; stripe.quaternion.setFromUnitVectors(UPY, tu.clone().normalize());
      hub(gu, O, u * 0.058, side);
      // middle: white, slimmer, a dark strip
      const gm = groups[`${mid}_${s}`], tm = tip(mid);
      shell(gm, O, tm, u * 0.04, u * 0.031, white);
      const strip = mesh(new T.BoxGeometry(u * 0.014, tm.length() * 0.6, u * 0.008), dark, gm);
      strip.position.copy(tm).multiplyScalar(0.5); strip.position.y += side * u * 0.033; strip.quaternion.setFromUnitVectors(UPY, tm.clone().normalize());
      hub(gm, O, u * 0.04, side);
      // lower: dark, an orange accent, a foot with an orange sole
      const gl = groups[`${low}_${s}`], tl = tip(low);
      shell(gl, O, tl, u * 0.026, u * 0.021, dark);
      const acc = mesh(new T.TorusGeometry(u * 0.025, u * 0.006, 8, 24), orange, gl);
      acc.position.copy(tl).multiplyScalar(0.45); acc.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), tl.clone().normalize());
      hub(gl, O, u * 0.032, side);
      const foot = mesh(new RoundedBoxGeometry(u * 0.075, u * 0.05, u * 0.03, 3, u * 0.01), dark, gl);
      foot.position.copy(tl); foot.position.x += u * 0.012; foot.position.z += u * 0.008;
      const sole = mesh(new T.BoxGeometry(u * 0.078, u * 0.052, u * 0.008), orange, gl);
      sole.position.copy(foot.position); sole.position.z -= u * 0.017;
    }
  }

  // ---- body: white top shell, dark chassis, orange pipes, panel seams ----
  const trunk = KG.links.find((l) => l.parent == null), P = Object.fromEntries(Object.entries(trunk.points_m).map(([k, v]) => [k, V(v)]));
  const front = (P.shoulder_l.x + P.shoulder_r.x) / 2, rear = (P.hip_l.x + P.hip_r.x) / 2;
  const zMid = (P.shoulder_l.z + P.hip_l.z) / 2, len = front - rear + u * 0.2, cx = (front + rear) / 2;
  // narrower than the shoulders and hips, so their hubs stand out on the sides as on the hero's robot
  const width = Math.abs(P.shoulder_l.y - P.shoulder_r.y) * 0.78;
  const gb = groups[trunk.id];
  const top = mesh(new RoundedBoxGeometry(len, width, u * 0.12, 4, u * 0.04), white, gb);
  top.position.set(cx, 0, zMid + u * 0.06);
  const chassis = mesh(new RoundedBoxGeometry(len * 0.9, width * 0.9, u * 0.1, 3, u * 0.03), dark, gb);
  chassis.position.set(cx, 0, zMid - u * 0.03);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const pipe = mesh(new T.CylinderGeometry(u * 0.008, u * 0.008, len * (0.55 - k * 0.08), 12), orange, gb);
      pipe.rotation.z = Math.PI / 2; pipe.position.set(cx - u * 0.02, side * width * 0.44, zMid - u * (0.015 + k * 0.025));
    }
    for (const f of [0.2, 0.42, 0.62, 0.86]) {
      const s = mesh(new T.BoxGeometry(u * 0.004, u * 0.003, u * 0.11), seam, gb);
      s.position.set(rear - u * 0.1 + len * f, side * (width / 2 + u * 0.0005), zMid + u * 0.06);
    }
    const plate = mesh(new RoundedBoxGeometry(len * 0.3, u * 0.01, u * 0.06, 2, u * 0.004), white, gb);
    plate.position.set(cx + len * 0.12, side * (width / 2 + u * 0.004), zMid + u * 0.065);
  }
  const accent = mesh(new RoundedBoxGeometry(u * 0.11, width * 0.7, u * 0.03, 2, u * 0.008), orange, gb);
  accent.position.set(rear - u * 0.02, 0, zMid + u * 0.13);
  const handle = mesh(new RoundedBoxGeometry(u * 0.07, u * 0.03, u * 0.02, 2, u * 0.008), dark, gb);
  handle.position.set(cx + len * 0.08, 0, zMid + u * 0.135);

  // ---- neck: dark core, orange rings, white plates ----
  const gn = groups.neck, tn = V(KG.links.find((l) => l.id === 'neck').tip_m), dn = tn.clone().normalize();
  shell(gn, new T.Vector3(), tn, u * 0.034, u * 0.03, dark);
  for (const f of [0.2, 0.45, 0.7]) {
    const r = mesh(new T.TorusGeometry(u * 0.036, u * 0.007, 10, 28), orange, gn);
    r.position.copy(tn).multiplyScalar(f); r.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dn);
  }
  for (const f of [0.33, 0.58]) {
    const p = mesh(new RoundedBoxGeometry(u * 0.05, u * 0.06, u * 0.03, 2, u * 0.008), white, gn);
    p.position.copy(tn).multiplyScalar(f); p.position.z += u * 0.03; p.quaternion.setFromUnitVectors(UPY, dn);
  }

  // ---- head: white wedge, black visor, orange eye line, a small ear ----
  const gh = groups.head, th = V(KG.links.find((l) => l.id === 'head').tip_m), hl = th.length();
  const head = new T.Group(); gh.add(head); head.quaternion.setFromUnitVectors(X, th.clone().normalize());
  const skull = mesh(new RoundedBoxGeometry(hl * 0.85, u * 0.12, u * 0.13, 4, u * 0.03), white, head);
  skull.position.set(hl * 0.36, 0, u * 0.015);
  const snout = mesh(new RoundedBoxGeometry(hl * 0.45, u * 0.1, u * 0.08, 3, u * 0.022), white, head);
  snout.position.set(hl * 0.78, 0, -u * 0.02);
  const visor = mesh(new RoundedBoxGeometry(hl * 0.5, u * 0.126, u * 0.05, 3, u * 0.016), new T.MeshStandardMaterial({ color: 0x141517, roughness: 0.15, metalness: 0.6 }), head);
  visor.position.set(hl * 0.6, 0, u * 0.032);
  for (const side of [-1, 1]) {
    const eye = mesh(new T.BoxGeometry(hl * 0.26, u * 0.004, u * 0.009), orange, head);
    eye.position.set(hl * 0.64, side * u * 0.064, u * 0.034);
    const ear = mesh(new T.ConeGeometry(u * 0.026, u * 0.06, 4), white, head);
    ear.position.set(hl * 0.08, side * u * 0.036, u * 0.1);
  }
  const jaw = mesh(new RoundedBoxGeometry(hl * 0.55, u * 0.085, u * 0.03, 2, u * 0.01), dark, head);
  jaw.position.set(hl * 0.52, 0, -u * 0.06);

  // ---- tail: white segments on dark joints, orange tip, raised like the hero's ----
  const gt = groups.tail, tt = V(KG.links.find((l) => l.id === 'tail').tip_m);
  const dir = new T.Vector3(tt.x, 0, Math.max(tt.z, Math.abs(tt.x) * 0.45)).normalize(), segLen = u * 0.08;
  let at = new T.Vector3();
  for (let k = 0; k < 4; k++) {
    const next = at.clone().addScaledVector(dir, segLen).add(new T.Vector3(0, 0, -k * u * 0.008));
    shell(gt, at, next, u * (0.03 - k * 0.005), u * (0.026 - k * 0.005), k === 3 ? orange : white);
    const j = mesh(new T.SphereGeometry(u * (0.028 - k * 0.004), 16, 12), dark, gt); j.position.copy(at);
    at = next;
  }
  return { root, groups };
}
