// Section 7: from dog to robot, one canvas, seven stages.
// Stages 1–4 are the real filmed dog (dog-a) from the biomimicry project: the clip and its detector
// keypoints, the fitted skeleton's motion, and the kinematic model (joints, axes, angle trajectories,
// observed ranges, gait) from kinematic_graph.json. Forward kinematics follow the biomimicry viewer.
// Stages 5–7 add placeholder geometry on the same skeleton and carry the artist's-impression treatment.
import * as T from 'three';
import { $, $$, clamp, lerp, reduced } from './util.js';
import { LEGS } from './hero.js';
import { dogStills, IMPRESSION } from './dogstill.js';

const SLOW = 0.4;           // playback at 40 % of the measured speed so the eye can follow the joints
const GOLD = 0xd4a72c, RIM = 0x1a1a1a, TRACE = 0xf39a33;
const NICE = { shoulder: 'shoulder', elbow: 'elbow', wrist: 'wrist', hip: 'hip', knee: 'knee', hock: 'hock' };
const CHART = [['elbow_joint_r', '#3A6FD8'], ['wrist_joint_r', '#2E9E5B'], ['knee_joint_r', '#D2452B'], ['hock_joint_r', '#A65A06']];

export async function initDog3D(D) {
  const view = $('#dog-view'), canvas = $('#dog-gl'), labelsEl = $('#dog-labels'), panel = $('#dog-panel');
  const badge = $('#dog-badge'), hatch = $('#dog-hatch'), status = $('#dog-status'), live = $('#dog-live-desc');
  const vwrap = $('#dog-video-wrap'), video = $('#dog-video'), kpSvg = $('#dog-kp');
  const KG = D.kinematics, MO = D.motion, G = D.gait, Lref = D.reference_length_m, K = MO.samples;
  const BAR_W = Lref * 0.05, BAR_T = Lref * 0.022;

  // ---------- small maths ----------
  const V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const qRV = (r) => { const a = Math.hypot(r[0], r[1], r[2]); return a < 1e-12 ? new T.Quaternion() : new T.Quaternion().setFromAxisAngle(new T.Vector3(r[0] / a, r[1] / a, r[2] / a), a); };
  const qAx = (axis, ang) => new T.Quaternion().setFromAxisAngle(axis, ang);
  const sampleAt = (phase) => { const x = (((phase % 1) + 1) % 1) * K, i = Math.floor(x) % K; return [i, (i + 1) % K, x - Math.floor(x)]; };
  const lerp3 = (a, b, t) => new T.Vector3(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t));
  const angAt = (c, i, j, t) => { let a0 = c.trajectory_deg[i], a1 = c.trajectory_deg[j]; if (a1 - a0 > 180) a1 -= 360; else if (a0 - a1 > 180) a1 += 360; return lerp(a0, a1, t); };
  const jointOfLink = Object.fromEntries(KG.joints.map((j) => [j.child, j]));
  const seenLink = (id) => !jointOfLink[id] || jointOfLink[id].observed;

  // ---------- poses (as in the biomimicry viewer) ----------
  function poseKin(phase) {
    const [i, j, t] = sampleAt(phase), rt = KG.root_trajectory;
    const links = {}, kps = {}, axes = {};
    links[KG.root] = { q: qRV(rt.rotation[i]).slerp(qRV(rt.rotation[j]), t), p: lerp3(rt.position_m[i], rt.position_m[j], t) };
    for (const jt of KG.joints) {
      const par = links[jt.parent], q = par.q.clone().multiply(qRV(jt.home));
      axes[jt.id] = [];
      for (const c of jt.coordinates) {
        const ang = jt.observed ? angAt(c, i, j, t) : (c.neutral_deg ?? 0), ax = V(c.axis_child);
        axes[jt.id].push({ frame: q.clone(), axis: ax, angle: ang, c });
        q.multiply(qAx(ax, ang * Math.PI / 180));
      }
      links[jt.child] = { q, p: par.p.clone().add(V(jt.origin_m).applyQuaternion(par.q)) };
    }
    for (const l of KG.links) for (const [k, off] of Object.entries(l.points_m)) kps[k] = links[l.id].p.clone().add(V(off).applyQuaternion(links[l.id].q));
    return { links, kps, axes, i };
  }
  const midx = Object.fromEntries(MO.joints.map((n, i) => [n, i]));
  function poseMotion(phase) {
    const [i, j, t] = sampleAt(phase), P = MO.positions, kps = {};
    for (const n of MO.joints) kps[n] = lerp3(P[i][midx[n]], P[j][midx[n]], t);
    return kps;
  }

  // ---------- renderer, scene, light (the viewer's studio look) ----------
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: reduced });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene();
  const BG = new T.Color(0xeceae4), BG_COOL = new T.Color(0xe4e6e6);
  scene.background = BG.clone();
  const camera = new T.PerspectiveCamera(32, 1, 0.01, 100);
  camera.up.set(0, 0, 1);
  scene.add(new T.HemisphereLight(0xffffff, 0xcfcabd, 1.25));
  const sun = new T.DirectionalLight(0xffffff, 1.7); sun.position.set(1.2 * Lref * 2, -2.0 * Lref * 2, 3.0 * Lref * 2); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -Lref * 2.4, right: Lref * 2.4, top: Lref * 2.4, bottom: -Lref * 2.4, near: 0.01, far: Lref * 14 });
  scene.add(sun);
  const fill = new T.DirectionalLight(0xbfd4ff, 0.45); fill.position.set(-2, -1.5, 1.0); scene.add(fill);
  {
    const room = new T.Scene();
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 12), new T.MeshBasicMaterial({ color: 0xbdbab3, side: T.BackSide })));
    const panelL = (x, y, z, w, h, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panelL(4, 6, 9, 9, 9, 3.2); panelL(-9, -3, 5, 7, 10, 1.6); panelL(8, -7, 2, 6, 6, 1.1); panelL(0, 0, -9, 30, 30, 0.35);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.04).texture; pm.dispose();
  }
  const cell = Lref * 0.25;
  const ground = new T.Mesh(new T.PlaneGeometry(cell * 48, cell * 48), new T.ShadowMaterial({ opacity: 0.2 })); ground.receiveShadow = true; scene.add(ground);
  const grid = new T.GridHelper(cell * 48, 48, 0xc4c0b4, 0xdcd9d0); grid.rotation.x = Math.PI / 2; grid.position.z = 0.0005; scene.add(grid);

  const world = new T.Group(); scene.add(world);   // everything that walks
  const metal = (color, rough, m) => new T.MeshStandardMaterial({ color, metalness: m ?? 0.9, roughness: rough, transparent: true });
  const UPY = new T.Vector3(0, 1, 0);

  // ---------- stage 2: skeleton (balls and sticks, from the fitted motion) ----------
  const skel = new T.Group(); world.add(skel);
  const ballGeo = new T.SphereGeometry(1, 16, 12), stickGeo = new T.CylinderGeometry(1, 1, 1, 10);
  const ballMat = new T.MeshStandardMaterial({ color: TRACE, roughness: 0.45 }), boneMat = new T.MeshStandardMaterial({ color: 0x4a4f58, roughness: 0.6 });
  const balls = Object.fromEntries(MO.joints.map((n) => { const b = new T.Mesh(ballGeo, ballMat); b.scale.setScalar(Lref * 0.018); b.castShadow = true; skel.add(b); return [n, b]; }));
  const BONES = [...LEGS.flatMap((l) => [[l[0], l[1]], [l[1], l[2]], [l[2], l[3]]]), ['shoulder_l', 'shoulder_r'], ['hip_l', 'hip_r'], ['withers', 'tail_base'], ['withers', 'neck_base'], ['neck_base', 'head_base'], ['head_base', 'nose'], ['tail_base', 'tail_tip'], ['shoulder_l', 'withers'], ['shoulder_r', 'withers']];
  const bones = BONES.filter(([a, b]) => a in midx && b in midx).map(([a, b]) => { const m = new T.Mesh(stickGeo, boneMat); m.castShadow = true; skel.add(m); return { a, b, m }; });
  const stick = (mesh, A, B, r) => { const d = B.clone().sub(A), L = d.length(); mesh.position.copy(A).addScaledVector(d, 0.5); mesh.scale.set(r, Math.max(L, 1e-6), r); mesh.quaternion.setFromUnitVectors(UPY, d.normalize()); };

  // ---------- stage 3: the kinematic model (bars, bearings, pads) ----------
  const model = new T.Group(); world.add(model);
  const linkGroup = {};
  for (const l of KG.links) { linkGroup[l.id] = new T.Group(); model.add(linkGroup[l.id]); }
  const ghostMats = [];
  function barBetween(link, a, b, lateral) {
    const d = b.clone().sub(a), len = d.length(); if (len < 1e-9) return;
    const y = d.clone().multiplyScalar(1 / len);
    let z = lateral.clone().addScaledVector(y, -lateral.dot(y)); if (z.length() < 1e-3) z = new T.Vector3(1, 0, 0).addScaledVector(y, -y.x);
    z.normalize(); const x = new T.Vector3().crossVectors(y, z);
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
    const w = Math.min(BAR_W, len * 0.42), seen = seenLink(link);
    const g = new T.BoxGeometry(w, len, BAR_T), mat = metal(0xe2e5e9, 0.27);
    const bar = new T.Mesh(g, mat); bar.castShadow = seen; bar.receiveShadow = true;
    bar.position.copy(a).addScaledVector(d, 0.5); bar.quaternion.copy(q); linkGroup[link].add(bar);
    const edges = new T.LineSegments(new T.EdgesGeometry(g), new T.LineBasicMaterial({ color: 0x3a3f47, transparent: true, opacity: 0.55 })); bar.add(edges);
    const mats = [mat, edges.material];
    if (len > 3.2 * w) { const pm = metal(0x8e949d, 0.55, 0.7); bar.add(new T.Mesh(new T.BoxGeometry(w * 0.46, len - 2.6 * w, BAR_T * 1.04), pm)); mats.push(pm); }
    for (const end of [a, b]) { const lm = metal(0xe2e5e9, 0.27); const lug = new T.Mesh(new T.CylinderGeometry(w * 0.62, w * 0.62, BAR_T, 28), lm); lug.position.copy(end); lug.quaternion.setFromUnitVectors(UPY, z); lug.castShadow = seen; linkGroup[link].add(lug); mats.push(lm); }
    if (!seen) for (const m of mats) { m.opacity = 0.28; m.depthWrite = false; ghostMats.push(m); }
  }
  const LAT = new T.Vector3(0, 1, 0);
  for (const l of KG.links) {
    if (l.parent == null) {
      const pts = Object.values(l.points_m).map(V), tol = Lref * 0.01, used = new Set(), mid = [];
      pts.forEach((a, i) => { if (used.has(i) || Math.abs(a.y) < tol) return;
        const k = pts.findIndex((b, n) => n !== i && !used.has(n) && Math.abs(b.y + a.y) < tol && Math.abs(b.x - a.x) < tol && Math.abs(b.z - a.z) < tol);
        if (k < 0) return; used.add(i); used.add(k); barBetween(l.id, a, pts[k], new T.Vector3(1, 0, 0)); mid.push(a.clone().add(pts[k]).multiplyScalar(0.5)); });
      pts.forEach((a, i) => { if (!used.has(i) && Math.abs(a.y) < tol) { used.add(i); mid.push(a); } });
      const uniq = mid.filter((p, i) => mid.findIndex((q) => q.distanceTo(p) < tol) === i).sort((a, b) => b.x - a.x);
      for (let i = 1; i < uniq.length; i++) barBetween(l.id, uniq[i - 1], uniq[i], LAT);
      pts.forEach((a, i) => { if (!used.has(i)) barBetween(l.id, new T.Vector3(), a, new T.Vector3(0, 0, 1)); });
    } else if (l.tip_m) {
      const jt = jointOfLink[l.id], cs = jt ? jt.coordinates : [];
      barBetween(l.id, new T.Vector3(), V(l.tip_m), cs.length ? V(cs[cs.length - 1].axis_child) : LAT);
    }
  }
  // bearings: dark race and gold ring per axis; a fixed joint is a bolted plate (black cap)
  const bearings = [];
  for (const jt of KG.joints) {
    jt.coordinates.forEach((c, ci) => {
      const k = 1 - 0.22 * ci, r = BAR_W * 0.86 * k, h = BAR_T * (2.3 + 0.5 * ci);
      const race = new T.Mesh(new T.CylinderGeometry(r, r, h, 36), metal(RIM, 0.38)); race.castShadow = true; model.add(race);
      const ring = new T.Mesh(new T.CylinderGeometry(r * 0.72, r * 0.72, h * 1.12, 28), metal(GOLD, 0.4, 0.5)); model.add(ring);
      bearings.push({ jt, ci, objs: [race, ring] });
    });
    if (!jt.coordinates.length) {
      const bolt = new T.Mesh(new T.BoxGeometry(BAR_W * 1.25, BAR_W * 1.25, BAR_T * 1.7), metal(0x2c3038, 0.45)); bolt.material.opacity = jt.observed ? 1 : 0.3;
      linkGroup[jt.child].add(bolt);
    }
  }
  const feet = Object.keys(G.feet);
  const ownerOf = (f) => KG.links.find((l) => f in l.points_m).id;
  const pads = feet.map((f) => { const m = new T.Mesh(new T.CylinderGeometry(BAR_W * 0.8, BAR_W * 0.95, BAR_T * 1.1, 28), new T.MeshStandardMaterial({ color: 0x24272c, roughness: 0.9 })); m.rotation.x = Math.PI / 2; m.castShadow = true; model.add(m); return { f, m }; });

  // ---------- stage 4: kinematics layer (observed-range fans, foot paths, contacts) ----------
  const kin = new T.Group(); world.add(kin);
  const fans = [];
  for (const jt of KG.joints) {
    if (!jt.observed) continue;
    const child = KG.links.find((l) => l.id === jt.child), tip = child.tip_m ? V(child.tip_m) : new T.Vector3(0, 0, -0.1 * Lref);
    jt.coordinates.forEach((c, ci) => {
      const ax = V(c.axis_child), dir = tip.clone(); dir.addScaledVector(ax, -dir.dot(ax)); if (dir.length() < 1e-6) return;
      dir.setLength(Math.min(tip.length() * 0.55, Lref * 0.14));
      const [lo, hi] = c.observed_range_deg, steps = Math.max(2, Math.ceil((hi - lo) / 4)), pts = [0, 0, 0];
      for (let s = 0; s <= steps; s++) { const p = dir.clone().applyQuaternion(qAx(ax, (lo + (hi - lo) * s / steps) * Math.PI / 180)); pts.push(p.x, p.y, p.z); }
      const idx = []; for (let s = 1; s <= steps; s++) idx.push(0, s, s + 1);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx);
      const fan = new T.Mesh(g, new T.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false }));
      fan.add(new T.Line(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts.concat(pts.slice(0, 3)), 3)), new T.LineBasicMaterial({ color: GOLD })));
      // a needle showing the current angle inside the fan
      const needle = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), dir.clone()]), new T.LineBasicMaterial({ color: RIM }));
      fan.add(needle);
      fans.push({ fan, jt, ci, needle, dir, ax }); kin.add(fan);
    });
  }
  const paths = feet.map((f) => {
    const pts = []; for (let k = 0; k <= K; k++) pts.push(poseKin(k / K).kps[f]);
    const line = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: TRACE }));
    kin.add(line); return line;
  });
  const contacts = feet.map((f) => { const d = new T.Mesh(new T.CircleGeometry(Lref * 0.05, 24), new T.MeshBasicMaterial({ color: 0x2e9e5b, transparent: true, opacity: 0.75, side: T.DoubleSide })); kin.add(d); return { f, d }; });

  // ---------- stages 5–7: placeholder geometry (artist's impression) ----------
  const imp = new T.Group(); world.add(imp);
  const dashed = (geo, color = 0x5e6063) => { const l = new T.LineSegments(new T.EdgesGeometry(geo, 25), new T.LineDashedMaterial({ color, dashSize: 0.008, gapSize: 0.006, transparent: true })); l.computeLineDistances(); return l; };
  // motors at each observed leg joint, with a spinning rotor indicator
  const motors = KG.joints.filter((j) => j.observed && j.coordinates.length).map((jt) => {
    const g = new T.Group(), r = BAR_W * 1.35, h = BAR_T * 3.6;
    const body = new T.Mesh(new T.CylinderGeometry(r, r, h, 32), new T.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.5, metalness: 0.4, transparent: true }));
    body.add(dashed(body.geometry, 0x9a9a96)); g.add(body);
    const rotor = new T.Mesh(new T.BoxGeometry(r * 1.4, h * 1.08, r * 0.22), new T.MeshStandardMaterial({ color: TRACE, roughness: 0.4, transparent: true }));
    g.add(rotor); imp.add(g);
    return { jt, g, rotor, body };
  });
  const gearbox = ['knee_joint_l', 'knee_joint_r'].map((id) => { const m = new T.Mesh(new T.TorusGeometry(BAR_W * 1.1, BAR_W * 0.32, 10, 24), new T.MeshStandardMaterial({ color: GOLD, metalness: 0.7, roughness: 0.35, transparent: true })); m.add(dashed(m.geometry)); imp.add(m); return { id, m }; });
  // printed shells around each leg segment, and around the trunk and head
  const shellMat = () => new T.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.8, metalness: 0, transparent: true, opacity: 0.95, vertexColors: false });
  const shells = [];
  for (const l of KG.links) {
    if (!l.tip_m || !seenLink(l.id)) continue;
    const len = V(l.tip_m).length(), r = l.id.startsWith('thigh') || l.id.startsWith('upper_arm') ? BAR_W * 1.25 : BAR_W * 0.95;
    const geo = new T.CapsuleGeometry(r, Math.max(0.001, len - r * 1.2), 6, 16), m = new T.Mesh(geo, shellMat());
    m.castShadow = true; m.add(dashed(geo));
    m.position.copy(V(l.tip_m).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(UPY, V(l.tip_m).normalize());
    const holder = new T.Group(); holder.add(m); linkGroup[l.id].add(holder); holder.visible = false;
    shells.push({ id: l.id, holder, m });
  }
  const trunkLink = KG.links.find((l) => l.parent == null), tp = Object.values(trunkLink.points_m).map(V);
  const minX = Math.min(...tp.map((p) => p.x)), maxX = Math.max(...tp.map((p) => p.x)), maxY = Math.max(...tp.map((p) => Math.abs(p.y)));
  const body = new T.Mesh(new T.CapsuleGeometry(maxY * 1.35, maxX - minX, 8, 24), shellMat());
  body.rotation.z = Math.PI / 2; body.position.set((minX + maxX) / 2, 0, 0.015); body.scale.set(1, 1, 0.85); body.add(dashed(body.geometry)); body.castShadow = true;
  const bodyHolder = new T.Group(); bodyHolder.add(body); linkGroup[trunkLink.id].add(bodyHolder);
  const headLink = KG.links.find((l) => l.id === 'head'), neckLink = KG.links.find((l) => l.id === 'neck');
  const headShell = new T.Mesh(new T.CapsuleGeometry(Lref * 0.07, V(headLink.tip_m).length(), 6, 16), shellMat());
  headShell.position.copy(V(headLink.tip_m).multiplyScalar(0.5)); headShell.quaternion.setFromUnitVectors(UPY, V(headLink.tip_m).normalize()); headShell.add(dashed(headShell.geometry));
  const headHolder = new T.Group(); headHolder.add(headShell); linkGroup.head.add(headHolder);
  const neckShell = new T.Mesh(new T.CapsuleGeometry(Lref * 0.06, V(neckLink.tip_m).length(), 6, 16), shellMat());
  neckShell.position.copy(V(neckLink.tip_m).multiplyScalar(0.5)); neckShell.quaternion.setFromUnitVectors(UPY, V(neckLink.tip_m).normalize()); neckShell.add(dashed(neckShell.geometry));
  const neckHolder = new T.Group(); neckHolder.add(neckShell); linkGroup.neck.add(neckHolder);
  const outer = [bodyHolder, headHolder, neckHolder];

  // ---------- labels (HTML) ----------
  const side = (id) => (id.endsWith('_r') ? 'R' : 'L');
  const short = (id) => id.replace('_joint', '').replace(/_[lr]$/, '');
  const tags = KG.joints.filter((j) => j.observed && j.coordinates.length).map((jt) => {
    const el = document.createElement('div'); el.className = 'jtag' + (jt.id.endsWith('_l') ? ' far' : '');
    labelsEl.appendChild(el); return { jt, el };
  });
  const torqueTags = motors.filter((m) => m.jt.id.endsWith('_r')).map((m) => { const el = document.createElement('div'); el.className = 'jtag torque'; labelsEl.appendChild(el); return { m, el }; });
  const fmt = (a) => (a >= 0 ? '+' : '−') + Math.abs(a).toFixed(1) + '°';

  // ---------- panel ----------
  panel.innerHTML = `<h5>Gait · measured from the video</h5>
    <div class="kv"><div><b>${G.period_s.toFixed(2)} s</b>period</div><div><b>${G.stride_length_m.toFixed(2)} m</b>stride</div><div><b>${G.speed_m_s.toFixed(2)} m/s</b>speed</div></div>
    <h5>Right-leg joint angles over one cycle</h5><canvas width="520" height="220" id="dog-chart"></canvas>
    <div class="feet">${feet.map((f) => `<span data-f="${f}">${f.replace('_paw', '').replace('_', ' ')}</span>`).join('')}</div>
    <p class="sim" hidden></p>`;
  const chart = $('#dog-chart'), cx = chart.getContext('2d'), footChips = $$('.feet span', panel), simLine = $('.sim', panel);
  const chartCoords = CHART.map(([id, col]) => ({ c: KG.joints.find((j) => j.id === id).coordinates[0], col, id }));
  const allA = chartCoords.flatMap((x) => x.c.trajectory_deg), amin = Math.min(...allA), amax = Math.max(...allA);
  function drawChart(phase) {
    const w = chart.width, h = chart.height, pad = 24;
    cx.clearRect(0, 0, w, h);
    cx.font = '18px JetBrains Mono Variable, monospace'; cx.fillStyle = '#6B6D70';
    cx.strokeStyle = '#D6D4CD'; cx.lineWidth = 2; cx.beginPath(); const y0 = pad + (h - 2 * pad) * (amax / (amax - amin)); cx.moveTo(0, y0); cx.lineTo(w, y0); cx.stroke();
    chartCoords.forEach(({ c, col, id }, n) => {
      cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath();
      c.trajectory_deg.forEach((a, k) => { const x = (k / (K - 1)) * w, y = pad + (h - 2 * pad) * ((amax - a) / (amax - amin)); k ? cx.lineTo(x, y) : cx.moveTo(x, y); });
      cx.stroke(); cx.fillStyle = col; cx.fillText(short(id), 8 + n * 120, 18);
    });
    const px = (((phase % 1) + 1) % 1) * w;
    cx.strokeStyle = '#1F2023'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(px, 22); cx.lineTo(px, h); cx.stroke();
  }

  // ---------- camera ----------
  const target = new T.Vector3(0, 0, Lref * 0.42);
  let az = -1.2, el = 0.2, dist = Lref * 3.6;
  function resize() {
    const r = view.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    dist = Lref * (camera.aspect < 1 ? 5.2 : 3.4);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(view); resize();

  // ---------- video stage (stage 1): live keypoints over the real clip ----------
  const NS = 'http://www.w3.org/2000/svg', vn = D.video.names, vi = Object.fromEntries(vn.map((n, i) => [n, i]));
  const VB = [...LEGS.flatMap((l) => [[l[0], l[1]], [l[1], l[2]], [l[2], l[3]]]), ['withers', 'neck_base'], ['neck_base', 'head_base'], ['head_base', 'nose'], ['withers', 'rump_back'], ['rump_back', 'tail_base'], ['tail_base', 'tail_tip'], ['chest_front', 'withers']].filter(([a, b]) => a in vi && b in vi);
  const vLines = VB.map(() => { const l = document.createElementNS(NS, 'line'); l.setAttribute('stroke', '#ffffff'); l.setAttribute('stroke-width', 3); l.setAttribute('stroke-linecap', 'round'); kpSvg.appendChild(l); return l; });
  const vDots = vn.map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 7); c.setAttribute('fill', '#F39A33'); c.setAttribute('stroke', '#fff'); c.setAttribute('stroke-width', 2); kpSvg.appendChild(c); return c; });
  const vTime = document.createElementNS(NS, 'text'); vTime.setAttribute('x', 16); vTime.setAttribute('y', 462); vTime.setAttribute('style', 'font: 600 22px var(--mono); fill: #fff; paint-order: stroke; stroke: #0008; stroke-width: 4px'); kpSvg.appendChild(vTime);
  function drawVideoKP(f) {
    const kp = D.video.keypoints[f], cf = D.video.confidence[f];
    vDots.forEach((d, i) => { const p = kp[i]; if (p[0] < 0) { d.setAttribute('opacity', 0); return; } d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); d.setAttribute('opacity', 0.25 + 0.75 * cf[i] / 9); });
    VB.forEach(([a, b], k) => { const p = kp[vi[a]], q = kp[vi[b]]; const ok = p[0] >= 0 && q[0] >= 0; vLines[k].setAttribute('opacity', ok ? 0.75 : 0); if (ok) { vLines[k].setAttribute('x1', p[0]); vLines[k].setAttribute('y1', p[1]); vLines[k].setAttribute('x2', q[0]); vLines[k].setAttribute('y2', q[1]); } });
    vTime.textContent = `frame ${String(f).padStart(2, '0')} · ${(f / D.video.fps).toFixed(2)} s · keypoints: detector`;
  }

  // ---------- stage state ----------
  let stage = 1;
  const STATUS = {
    1: ['progress', 'In progress · real footage'], 2: ['live', 'Live · real fitted motion'], 3: ['live', 'Live · real kinematic model'], 4: ['live', 'Live · real joint motion'],
    5: ['impression', "Artist's impression"], 6: ['impression', "Artist's impression"], 7: ['impression', "Artist's impression"],
  };
  // one description per stage, kept on the step itself (also the alt text of its still)
  const DESC = Object.fromEntries($$('#dog-steps .step').map((li) => [li.dataset.stage, li.dataset.alt]));
  function setStage(s) {
    stage = s;
    const future = s >= 5;
    view.classList.toggle('future', future);
    hatch.classList.toggle('on', future);
    badge.hidden = !future;   // the badge is up for as long as any placeholder is on screen
    vwrap.classList.toggle('on', s === 1);
    if (s === 1 && !reduced) video.play().catch(() => {}); else video.pause();
    const [cls, txt] = STATUS[s];
    status.innerHTML = `<span class="chip ${cls}">${txt}</span>`;
    live.textContent = DESC[s];
    skel.visible = s === 2;
    model.visible = s >= 3;
    kin.visible = s === 4;
    imp.visible = s >= 5;
    for (const m of motors) m.g.visible = s >= 5;
    gearbox.forEach((g) => (g.m.visible = s === 5));
    shells.forEach((x) => (x.holder.visible = s >= 6));
    outer.forEach((o) => (o.visible = s === 7));
    panel.classList.toggle('on', s === 4 || s === 6);
    $$('.kv, h5, canvas, .feet', panel).forEach((e) => (e.hidden = s === 6));
    simLine.hidden = s !== 6;
    ghostMats.forEach((m) => (m.opacity = s === 7 ? 0 : 0.28));
    labelsEl.replaceChildren(...(s === 4 ? tags.map((t) => t.el) : s === 5 ? torqueTags.map((t) => t.el) : []));
    scene.background.copy(future ? BG_COOL : BG);
    $$('#dog-steps .step').forEach((li) => li.classList.toggle('on', +li.dataset.stage === s));
  }

  // ---------- frame ----------
  const tmp = new T.Vector3();
  const project = (p) => { tmp.copy(p).applyMatrix4(world.matrixWorld).project(camera); const r = canvas.getBoundingClientRect(); return [(tmp.x + 1) / 2 * r.width, (1 - tmp.y) / 2 * r.height, tmp.z]; };
  let walkX = 0;
  function frame(t) {
    const phase = t * SLOW / G.period_s;
    if (stage === 1) {
      const f = Math.min(D.video.keypoints.length - 1, Math.max(0, Math.round(video.currentTime * D.video.fps)));
      drawVideoKP(f);
      return; // the canvas is covered by the clip
    }
    // stage 7 walks across the grid; the others walk in place over a moving grid
    // the walk wraps every 10 grid cells, so the jump back is invisible while the camera tracks the dog
    if (stage === 7) { const span = cell * 10; walkX = ((t * SLOW * G.speed_m_s) % span) - span / 2; world.position.x = walkX; grid.position.x = 0; }
    else { world.position.x = 0; grid.position.x = -((G.stride_length_m * phase) % cell); }
    const pose = poseKin(phase);
    for (const l of KG.links) { const g = linkGroup[l.id], p = pose.links[l.id]; g.position.copy(p.p); g.quaternion.copy(p.q); }
    if (stage === 2) {
      const kps = poseMotion(phase);
      for (const n of MO.joints) balls[n].position.copy(kps[n]);
      for (const b of bones) stick(b.m, kps[b.a], kps[b.b], Lref * 0.007);
    }
    for (const b of bearings) {
      const info = pose.axes[b.jt.id][b.ci], p = pose.links[b.jt.child].p, ax = info.axis.clone().applyQuaternion(info.frame);
      for (const o of b.objs) { o.position.copy(p); o.quaternion.setFromUnitVectors(UPY, ax); o.visible = stage >= 3 && !(stage >= 5 && b.ci === 0); }
    }
    for (const pd of pads) {
      const p = pose.kps[pd.f]; pd.m.position.copy(p);
      const on = G.contact[pd.f][pose.i] === 1;
      pd.m.material.color.setHex(stage === 4 && on ? TRACE : 0x24272c);
    }
    if (stage === 4) {
      for (const f of fans) {
        const info = pose.axes[f.jt.id][f.ci];
        f.fan.position.copy(pose.links[f.jt.child].p); f.fan.quaternion.copy(info.frame);
        const nd = f.dir.clone().applyQuaternion(qAx(f.ax, info.angle * Math.PI / 180));
        f.needle.geometry.setFromPoints([new T.Vector3(), nd]);
      }
      contacts.forEach((c) => { const on = G.contact[c.f][pose.i] === 1; c.d.visible = on; c.d.position.copy(pose.kps[c.f]); c.d.position.z = 0.002; });
      footChips.forEach((ch) => ch.classList.toggle('on', G.contact[ch.dataset.f][pose.i] === 1));
      drawChart(phase);
    }
    if (stage >= 5) {
      for (const m of motors) {
        const info = pose.axes[m.jt.id][0], p = pose.links[m.jt.child].p, ax = info.axis.clone().applyQuaternion(info.frame);
        m.g.position.copy(p); m.g.quaternion.setFromUnitVectors(UPY, ax);
        m.rotor.rotation.y = info.angle * Math.PI / 180 * 4;
      }
      gearbox.forEach((g) => { const p = pose.links[g.id.replace('knee_joint', 'shank')].p, ax = pose.axes[g.id][0].axis.clone().applyQuaternion(pose.axes[g.id][0].frame); g.m.position.copy(p).addScaledVector(ax, -BAR_T * 2.6); g.m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), ax); g.m.rotation.z += t; });
    }
    if (stage === 6) {
      // stress map (illustration): each leg shell warms from blue to red while its foot is planted
      for (const s of shells) {
        const legSide = s.id.slice(-1), fore = /arm|forearm|metacarpus/.test(s.id), foot = `${fore ? 'fore' : 'hind'}_paw_${legSide}`;
        const k = G.contact[foot] ? G.contact[foot].slice(pose.i, pose.i + 3).filter((v) => v === 1).length / 3 : 0;
        s.m.material.color.setRGB(lerp(0.36, 0.86, k), lerp(0.52, 0.32, k), lerp(0.86, 0.22, k));
      }
      const settled = (t % 6) > 2.2;
      simLine.innerHTML = `<span class="chip impression">illustration</span><br>Stress check at foot strike: <span class="ok" style="color:${settled ? '#2E9E5B' : (Math.sin(t * 20) > 0 ? '#2E9E5B' : '#D2452B')}">${settled ? 'loads OK' : Math.sin(t * 20) > 0 ? 'loads OK' : 'not OK'}</span>`;
    } else if (stage === 7) {
      const o = 0.3 + 0.68 * (0.5 + 0.5 * Math.cos(t * 0.9));
      [...shells.map((s) => s.m), body, headShell, neckShell].forEach((m) => { m.material.opacity = o; m.material.color.setHex(0xe9e4d8); m.material.depthWrite = o > 0.6; });
    } else if (stage === 5) {
      shells.forEach((s) => { s.m.material.opacity = 0.95; });
    }
    // camera: a slow drift around the side view
    const a = az + 0.12 * Math.sin(t * 0.15);
    const c = Math.cos(el);
    const tgt = target.clone(); if (stage === 7) tgt.x = walkX;
    camera.position.set(tgt.x + dist * c * Math.cos(a), tgt.y + dist * c * Math.sin(a), tgt.z + dist * Math.sin(el));
    camera.lookAt(tgt);
    renderer.render(scene, camera);
    world.updateMatrixWorld();
    // labels
    if (stage === 4) for (const tg of tags) {
      const ax = pose.axes[tg.jt.id], [x, y, z] = project(pose.links[tg.jt.child].p);
      const ty = tg.jt.type === 'hinge' ? 'hinge' : 'two-axis';
      const ang = ax.map((a) => fmt(a.angle)).join(' / ');
      const rng = ax.map((a) => `${Math.round(a.c.observed_range_deg[0])}…${Math.round(a.c.observed_range_deg[1])}°`).join(', ');
      tg.el.style.left = x + 'px'; tg.el.style.top = y + 'px'; tg.el.style.visibility = z < 1 ? 'visible' : 'hidden';
      tg.el.innerHTML = tg.jt.id.endsWith('_r') ? `${short(tg.jt.id)} ${side(tg.jt.id)} ${ang}<small>${ty} · seen ${rng}</small>` : `${short(tg.jt.id)} ${side(tg.jt.id)} ${ang}`;
    }
    if (stage === 5) for (const tt of torqueTags) {
      const ax = pose.axes[tt.m.jt.id][0], c0 = ax.c, [i, j] = sampleAt(phase);
      const vel = Math.abs(c0.trajectory_deg[j] - c0.trajectory_deg[i]);
      const [x, y] = project(pose.links[tt.m.jt.child].p);
      tt.el.style.left = x + 'px'; tt.el.style.top = y + 'px';
      tt.el.innerHTML = `τ ${short(tt.m.jt.id)}<i style="width:${Math.min(60, 6 + vel * 8)}px"></i>`;
    }
  }

  // ---------- drive: stage from scroll, frames while visible ----------
  const steps = $$('#dog-steps .step');
  // Wide screens: a step is active while it crosses the middle of the viewport.
  // Phones: the model covers the top half, so a step becomes active only while its whole card is visible
  // below the model, and keeps it until another card is.
  const phone = matchMedia('(max-width: 900px)'), sticky = $('.dog-sticky');
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && !phone.matches) setStage(+e.target.dataset.stage); }), { rootMargin: '-45% 0px -50% 0px' });
  steps.forEach((s) => io.observe(s));
  let pending = 0;
  const pickPhone = () => {
    pending = 0;
    if (!phone.matches || sticky.hidden) return;
    const below = sticky.getBoundingClientRect().bottom;
    const li = steps.find((s) => { const r = s.getBoundingClientRect(); return r.top >= below && r.bottom <= innerHeight; });
    if (li && +li.dataset.stage !== stage) setStage(+li.dataset.stage);
  };
  addEventListener('scroll', () => { if (!pending) pending = requestAnimationFrame(pickPhone); }, { passive: true });
  setStage(1);
  $('#dog-loading').remove();

  if (reduced) {
    // no pinning and no motion: one key frame per stage, placed in the stage cards
    // render each key frame at a fixed size (the view itself is hidden in this mode)
    const KW = 960, KH = 600;
    renderer.setPixelRatio(1); renderer.setSize(KW, KH, false);
    camera.aspect = KW / KH; dist = Lref * 3.4; camera.updateProjectionMatrix();
    for (const li of steps) {
      const s = +li.dataset.stage;
      if (s === 1) continue; // the clip's still comes from dogStills()
      const fig = document.createElement('div');
      fig.className = 'keyframe';
      const img = new Image(); img.alt = DESC[s]; img.width = KW; img.height = KH;
      setStage(s); frame(0.35 * G.period_s / SLOW); img.src = canvas.toDataURL('image/png');
      fig.appendChild(img);
      if (li.classList.contains('future')) fig.insertAdjacentHTML('beforeend', IMPRESSION);
      li.appendChild(fig);
    }
    dogStills();
    return;
  }
  let visible = false, raf = 0, last = 0, t = 0;
  const tick = (now) => { t += Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; frame(t); raf = requestAnimationFrame(tick); };
  const sync = () => { const run = visible && !document.hidden; if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; if (!video.paused) video.pause(); } else if (run && stage === 1) video.play().catch(() => {}); };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(view);
  document.addEventListener('visibilitychange', sync);
}
