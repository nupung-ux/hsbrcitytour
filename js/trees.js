/* 나무 모형 2판: 가지 뼈대(꼭짓점 색) + 잎 카드(잎 그림을 그린 작은 판 수백 장, 투명 부분은 잘라 냄).
   잎 그림은 모두 여기서 직접 그린다. 종류마다 도형 두 개(줄기, 잎)라서 같은 나무를 여러 그루 복사해 심을 수 있다 */
window.TREES = (function () {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), LIGHT = V(0.35, 0.85, 0.4).normalize();
  const rng = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  /* ── 줄기와 가지 ── */
  function Bark() { this.p = []; this.n = []; this.c = []; }
  Bark.prototype.limb = function (a, b, ra, rb, hex, R, seg, vary) {
    const d = b.clone().sub(a), L = d.length(), g = new THREE.CylinderGeometry(rb, ra, L * 1.03, seg || 5, 1, true).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), V(1, 1, 1)));
    const arr = g.attributes.position.array, A = V(), B = V(), C = V(), N = V(), T = V(), c0 = new THREE.Color(hex);
    for (let i = 0; i < arr.length; i += 9) { A.set(arr[i], arr[i + 1], arr[i + 2]); B.set(arr[i + 3], arr[i + 4], arr[i + 5]); C.set(arr[i + 6], arr[i + 7], arr[i + 8]);
      N.copy(C).sub(B).cross(T.copy(A).sub(B)).normalize(); const k = 0.8 + 0.2 * Math.max(0, N.dot(LIGHT)) + (R() - 0.5) * (vary == null ? 0.1 : vary);
      for (let q = 0; q < 9; q++) this.p.push(arr[i + q]); for (let q = 0; q < 3; q++) { this.n.push(N.x, N.y, N.z); this.c.push(c0.r * k, c0.g * k, c0.b * k); } }
  };
  Bark.prototype.done = function () { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; };
  /* 가지가 두세 갈래로 갈라지며 뻗는다. 끝점은 tips에 모아 잎을 단다 */
  function grow(Bk, R, hex, a, dir, len, rad, depth, o, tips) {
    const b = a.clone().add(dir.clone().multiplyScalar(len)); Bk.limb(a, b, rad, rad * o.taper, hex, R, depth > 1 ? 5 : 4);
    if (o.mid) tips.push({ p: a.clone().lerp(b, 0.6), d: dir, lv: depth });
    if (depth === 0) { tips.push({ p: b, d: dir, lv: 0 }); return; }
    const n = o.split[depth] || 2, perp = V(R() - 0.5, R() - 0.5, R() - 0.5).cross(dir).normalize(), r0 = R() * 6.28;
    for (let k = 0; k < n; k++) { const ax = perp.clone().applyAxisAngle(dir, r0 + (k / n) * 6.28 + (R() - 0.5) * 0.8), nd = dir.clone().applyAxisAngle(ax, o.spread * (0.6 + R() * 0.8)); nd.y += o.up; nd.normalize();
      grow(Bk, R, hex, b, nd, len * o.shrink * (0.8 + R() * 0.4), rad * o.taper, depth - 1, o, tips); }
  }
  /* ── 잎 카드 ── */
  function Leaves() { this.p = []; this.u = []; this.c = []; this.n = 0; }
  Leaves.prototype.card = function (R, pos, size, hint, cell, bright, tilt) {
    const q = new THREE.Quaternion();
    if (hint) { q.setFromUnitVectors(V(0, 0, 1), hint.clone().add(V((R() - 0.5) * (tilt || 0.6), (R() - 0.5) * (tilt || 0.6), (R() - 0.5) * (tilt || 0.6))).normalize()); q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), R() * 6.28)); }
    else q.setFromEuler(new THREE.Euler(R() * 6.28, R() * 6.28, R() * 6.28));
    const h = size / 2, P = [V(-h, -h, 0), V(h, -h, 0), V(h, h, 0), V(-h, h, 0)].map(v => v.applyQuaternion(q).add(pos)), cx = cell % 2, cy = cell >> 1, u0 = cx * 0.5, u1 = u0 + 0.5, v1 = 1 - cy * 0.5, v0 = v1 - 0.5, UVs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    [0, 1, 2, 0, 2, 3].forEach(i => { this.p.push(P[i].x, P[i].y, P[i].z); this.u.push(UVs[i][0], UVs[i][1]); this.c.push(bright * (0.93 + 0.12 * bright), bright * 1.02, bright * 0.9); }); this.n++;
  };
  Leaves.prototype.upright = function (pos, w, h, yaw, cell, b) { const dx = Math.cos(yaw) * w / 2, dz = Math.sin(yaw) * w / 2, P = [V(pos.x - dx, pos.y, pos.z - dz), V(pos.x + dx, pos.y, pos.z + dz), V(pos.x + dx, pos.y + h, pos.z + dz), V(pos.x - dx, pos.y + h, pos.z - dz)], cx = cell % 2, cy = cell >> 1, u0 = cx * 0.5, u1 = u0 + 0.5, v1 = 1 - cy * 0.5, v0 = v1 - 0.5, UVs = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    [0, 1, 2, 0, 2, 3].forEach(i => { this.p.push(P[i].x, P[i].y, P[i].z); this.u.push(UVs[i][0], UVs[i][1]); this.c.push(b, b, b); }); this.n++; };
  Leaves.prototype.done = function () { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; };
  /* 수관 바깥과 위는 밝게, 안쪽과 아래는 어둡게 */
  const shade = (R, p, c, rad) => { const d = p.clone().sub(c), o = Math.min(1, d.length() / rad), l = d.normalize().dot(LIGHT); return 0.5 + 0.22 * o + 0.36 * Math.max(0, l) * o + (R() - 0.5) * 0.16; };
  /* ── 잎 그림(512 정사각, 네 칸) ── */
  const painters = {}, TEX = {};
  function leaf(g, x, y, ang, len, wid, fill, rib) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.42, -wid, len, 0); g.quadraticCurveTo(len * 0.42, wid, 0, 0); g.fill(); g.strokeStyle = rib; g.lineWidth = 1; g.beginPath(); g.moveTo(1, 0); g.lineTo(len * 0.9, 0); g.stroke(); g.restore(); }
  function twigs(g, R, n, reach, col, lw, step, cb) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R() * 0.7, r = reach * (0.75 + R() * 0.25), bend = (R() - 0.5) * 0.5; g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0);
      const pt = t => { const aa = a + bend * t; return [Math.cos(aa) * r * t, Math.sin(aa) * r * t, aa]; }; for (let t = 0.1; t <= 1.001; t += 0.1) { const q = pt(t); g.lineTo(q[0], q[1]); } g.stroke();
      for (let t = 0.14, k = 0; t <= 1.001; t += step, k++) { const q = pt(t); cb(q[0], q[1], q[2], t, k); } } }
  const pick = (R, a) => a[Math.floor(R() * a.length)];
  painters.zelkova = (g, R) => { const F = ['#6f9a2c', '#86b233', '#a3c83e', '#5b8928', '#bbd64e', '#93bd38']; twigs(g, R, 6, 108, '#4a4a40', 2, 0.085, (x, y, a) => { for (const s of [-1, 1]) leaf(g, x, y, a + s * (0.6 + R() * 0.6), 24 + R() * 9, 8 + R() * 3, pick(R, F), 'rgba(60,90,20,0.5)'); }); };
  painters.birch = (g, R) => { const F = ['#4c8c38', '#63a046', '#7fb658', '#3f7c33', '#93c466']; twigs(g, R, 4, 104, '#7a6a58', 1.6, 0.13, (x, y, a, t, k) => { const s = k % 2 ? 1 : -1; leaf(g, x, y, a + s * (0.9 + R() * 0.5), 26 + R() * 8, 12 + R() * 3, pick(R, F), 'rgba(40,80,30,0.5)'); if (R() < 0.35) leaf(g, x, y, a - s * (0.8 + R() * 0.5), 22 + R() * 6, 10 + R() * 3, pick(R, F), 'rgba(40,80,30,0.5)'); }); };
  painters.crape = (g, R, cell) => { const F = ['#2e6a2b', '#3d7d33', '#4d8e3b', '#295827', '#64993f'], P = ['#c01a76', '#d83890', '#e757a6', '#ad1266', '#f07cbc', '#cf2a86'];
    if (cell < 2) { twigs(g, R, 6, 106, '#5a4a3a', 2, 0.1, (x, y, a) => { for (const s of [-1, 1]) leaf(g, x, y, a + s * (0.7 + R() * 0.5), 24 + R() * 8, 10 + R() * 3, pick(R, F), 'rgba(170,200,120,0.45)'); }); return; }
    twigs(g, R, 4, 70, '#5a4a3a', 2, 0.22, (x, y, a) => leaf(g, x, y, a + (R() - 0.5) * 2, 26, 11, pick(R, F), 'rgba(170,200,120,0.45)'));
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + R(), r = k ? 52 + R() * 26 : 0, cx = Math.cos(a) * r, cy = Math.sin(a) * r; for (let j = 0; j < 30; j++) { const aa = R() * 6.28, rr = Math.sqrt(R()) * 30; g.fillStyle = pick(R, P); g.beginPath(); g.ellipse(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 4 + R() * 6, 3 + R() * 5, R() * 3, 0, 6.3); g.fill(); }
      for (let j = 0; j < 7; j++) { g.fillStyle = 'rgba(255,214,235,0.75)'; g.beginPath(); g.arc(cx + (R() - 0.5) * 40, cy + (R() - 0.5) * 40, 1.6, 0, 6.3); g.fill(); } } };
  painters.pine = (g, R) => { const F = ['#3d7833', '#56933d', '#74aa48', '#2e672e', '#98c258', '#4a8838']; twigs(g, R, 3, 106, '#6a5038', 4, 0.11, (x, y, a) => { for (let j = 0; j < 13; j++) { const aa = a + (R() - 0.5) * 2.7, L = 28 + R() * 16; g.strokeStyle = pick(R, F); g.lineWidth = 2.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * L, y + Math.sin(aa) * L); g.stroke(); } }); };
  /* ── 화단 관목과 작은 나무의 잎 그림 ── */
  function oval(g, x, y, ang, len, wid, fill, rib, edge) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = fill; g.beginPath(); g.ellipse(len * 0.56, 0, len * 0.5, wid, 0, 0, 6.3); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 1.4; g.stroke(); } if (rib) { g.strokeStyle = rib; g.lineWidth = 1.1; g.beginPath(); g.moveTo(len * 0.08, 0); g.lineTo(len * 0.98, 0); g.stroke(); } g.restore(); }
  function heart(g, x, y, ang, sz, fill) { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-sz * 0.75, -sz * 0.05, -sz * 0.7, sz * 0.75, 0, sz * 1.05); g.bezierCurveTo(sz * 0.7, sz * 0.75, sz * 0.75, -sz * 0.05, 0, 0); g.fill(); g.strokeStyle = 'rgba(215,235,170,0.7)'; g.lineWidth = 1.2; g.beginPath(); for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) { g.moveTo(0, 2); g.lineTo(Math.sin(a) * sz * 0.8, sz * (0.95 - Math.abs(a) * 0.45)); } g.stroke(); g.strokeStyle = '#7a6a50'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -sz * 0.45); g.stroke(); g.restore(); }
  painters.euonymus = (g, R, cell) => { const F = cell < 2 ? ['#a8cf3a', '#b9dc45', '#97c634', '#c8e45c'] : ['#5f9a30', '#77ad38', '#4f8c2c', '#8cbc40']; [[0, 0], [-58, -50], [60, -44], [-52, 58], [58, 56]].forEach(c => { const n = 6 + Math.floor(R() * 2), r0 = R() * 6.28; for (let k = 0; k < n; k++) oval(g, c[0] + (R() - 0.5) * 8, c[1] + (R() - 0.5) * 8, r0 + (k / n) * 6.28, 36 + R() * 12, 13 + R() * 4, pick(R, F), 'rgba(225,245,150,0.65)', 'rgba(90,130,30,0.45)'); for (let k = 0; k < 3; k++) oval(g, c[0], c[1], r0 + k * 2.1 + 0.5, 20, 9, pick(R, F), null, 'rgba(90,130,30,0.4)'); }); };
  painters.boxwood = (g, R) => { const F = ['#7fb52e', '#9ccc3a', '#5f9a2c', '#4a8528', '#b4d84a', '#6aa830']; twigs(g, R, 8, 110, '#7f8a4a', 1.4, 0.065, (x, y, a) => { for (const s of [-1, 1]) oval(g, x, y, a + s * (0.7 + R() * 0.5), 12 + R() * 5, 5 + R() * 1.5, pick(R, F), null, null); }); };
  painters.cercis = (g, R, cell) => { if (cell < 3) { const F = ['#5fa03c', '#74b048', '#86bc52', '#69a844']; [[-48, -62, 0.25], [50, -30, -0.3], [-10, 20, 0.1]].forEach(c => heart(g, c[0] + (R() - 0.5) * 14, c[1] + (R() - 0.5) * 10, c[2] + (R() - 0.5) * 0.5, 58 + R() * 16, pick(R, F))); return; }
    const P = ['#c64fa0', '#d977b8', '#b03a8c', '#e59acb']; g.strokeStyle = '#8a8172'; g.lineWidth = 4; g.beginPath(); g.moveTo(-100, 30); g.lineTo(100, -20); g.stroke(); for (let k = 0; k < 26; k++) { const t = R(), x = -90 + t * 180, y = 28 - t * 46, a = R() * 6.28, d = 8 + R() * 16, fx = x + Math.cos(a) * d, fy = y + Math.sin(a) * d; g.strokeStyle = '#a04a7a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(fx, fy); g.stroke(); g.fillStyle = pick(R, P); g.beginPath(); g.ellipse(fx, fy, 7 + R() * 3, 4.5, a, 0, 6.3); g.fill(); g.fillStyle = pick(R, P); g.beginPath(); g.ellipse(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 4, 3, a + 1, 0, 6.3); g.fill(); } };
  painters.privet = (g, R) => { const F = ['#5c9c34', '#74b040', '#8cc24c', '#4c8a2e', '#9ccf58']; twigs(g, R, 5, 110, '#9a927e', 1.8, 0.1, (x, y, a) => { for (const s of [-1, 1]) leaf(g, x, y, a + s * (0.75 + R() * 0.35), 28 + R() * 10, 7.5 + R() * 2.5, pick(R, F), 'rgba(200,230,140,0.55)'); }); };
  painters.phydrangea = (g, R, cell) => { if (cell < 3) { const F = ['#3f8f3a', '#55a546', '#6ab552', '#4a9a40'], a0 = R() * 6.28; g.strokeStyle = '#9a8f80'; g.lineWidth = 3; g.beginPath(); g.moveTo(-Math.cos(a0) * 105, -Math.sin(a0) * 105); g.lineTo(Math.cos(a0) * 105, Math.sin(a0) * 105); g.stroke(); for (const t of [-0.7, 0, 0.7]) { const x = Math.cos(a0) * 100 * t, y = Math.sin(a0) * 100 * t; for (const s of [-1, 1]) { leaf(g, x, y, a0 + s * (1.15 + R() * 0.3), 52 + R() * 14, 17 + R() * 4, pick(R, F), 'rgba(190,225,150,0.7)'); leaf(g, x, y, a0 + s * (0.45 + R() * 0.2), 30, 10, pick(R, F), null); } } return; }
    /* 원뿔 꽃차례: 위가 뾰족하다 */
    const W = ['#f6f3e4', '#ebe8d2', '#fffdf2', '#dfe6c4', '#f2efda']; g.strokeStyle = '#6f9a4a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 118); g.lineTo(0, 40); g.stroke(); for (let k = 0; k < 150; k++) { const t = Math.sqrt(R()), y = -108 + t * 160, hw = 8 + t * 48, x = (R() - 0.5) * 2 * hw, r = 6 + R() * 4; petals(g, x, y, r, 4, R() * 6.28, pick(R, W), 0.62); g.fillStyle = '#c9d49a'; g.beginPath(); g.arc(x, y, 1.4, 0, 6.3); g.fill(); } };
  function petals(g, x, y, r, n, rot, fill, w) { for (let k = 0; k < n; k++) { g.save(); g.translate(x, y); g.rotate(rot + (k / n) * 6.283); g.fillStyle = fill; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.35, -r * w, r * 1.05, -r * w * 0.9, r, 0); g.bezierCurveTo(r * 1.05, r * w * 0.9, r * 0.35, r * w, 0, 0); g.fill(); g.restore(); } }
  painters.yew = (g, R) => { const F = ['#2f5f38', '#3c7040', '#4b8246', '#27512f', '#5d9048'], T = ['#9aac52', '#b0b860']; twigs(g, R, 4, 112, '#6a5a3c', 2.2, 0.04, (x, y, a, t) => { for (const s of [-1, 1]) { const aa = a + s * (1.05 + R() * 0.3), L = (22 - t * 6) + R() * 6; g.strokeStyle = t > 0.82 && R() < 0.6 ? pick(R, T) : pick(R, F); g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * L, y + Math.sin(aa) * L); g.stroke(); } }); };
  painters.azalea = (g, R, cell) => { if (cell < 2) { const F = ['#4f9a36', '#69ad40', '#3f8530', '#7fbc4a']; [[0, 0], [-56, -52], [58, -48], [-54, 56], [56, 56]].forEach(c => { const n = 6, r0 = R() * 6.28; for (let k = 0; k < n; k++) leaf(g, c[0], c[1], r0 + (k / n) * 6.28 + (R() - 0.5) * 0.3, 36 + R() * 12, 9 + R() * 3, pick(R, F), 'rgba(190,225,140,0.5)'); }); return; }
    const P = cell === 2 ? ['#d65fc0', '#e07fcf', '#c94fb0', '#cf6fd0'] : ['#f09ac8', '#f4b0c8', '#e87fbf', '#f7c0d4']; [[-52, -50], [52, -52], [-50, 52], [54, 50], [0, 0]].forEach(c => { const x = c[0] + (R() - 0.5) * 16, y = c[1] + (R() - 0.5) * 16, r = 34 + R() * 6, rot = R() * 6.28; for (let k = 0; k < 5; k++) { g.save(); g.translate(x, y); g.rotate(rot + (k / 5) * 6.283); g.fillStyle = pick(R, P); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * 0.3, -r * 0.42, r * 0.95, -r * 0.4, r, 0); g.bezierCurveTo(r * 0.95, r * 0.4, r * 0.3, r * 0.42, 0, 0); g.fill(); g.strokeStyle = 'rgba(170,30,120,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(3, 0); g.lineTo(r * 0.8, 0); g.stroke(); if (k === 0) { g.fillStyle = 'rgba(150,20,90,0.7)'; for (let j = 0; j < 7; j++) { g.beginPath(); g.arc(r * (0.3 + R() * 0.3), (R() - 0.5) * r * 0.3, 1.3, 0, 6.3); g.fill(); } } g.restore(); }
      g.strokeStyle = '#c8245c'; g.lineWidth = 1.2; for (let j = 0; j < 6; j++) { const a = rot + 3.1 + (j - 2.5) * 0.22, L = r * (0.6 + R() * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); g.fillStyle = '#7a1838'; g.beginPath(); g.arc(x + Math.cos(a) * L, y + Math.sin(a) * L, 1.6, 0, 6.3); g.fill(); } }); };
  painters.maple = (g, R) => { const F = ['#8e2f2c', '#a33a30', '#7a2630', '#b5523a', '#6b2a2a', '#9a3a3a']; [[-54, -52], [54, -50], [-50, 54], [56, 52], [0, 2]].forEach(c => { const x = c[0] + (R() - 0.5) * 14, y = c[1] + (R() - 0.5) * 14, a0 = R() * 6.28, col = pick(R, F), s = 0.85 + R() * 0.3; g.strokeStyle = '#5a2a2a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(a0) * 26, y - Math.sin(a0) * 26); g.stroke(); for (let k = -3; k <= 3; k++) { const L = (52 - Math.abs(k) * 7) * s; leaf(g, x, y, a0 + k * 0.42, L, 8.5 * s, col, 'rgba(60,15,20,0.45)'); } }); };
  const BASE = { zelkova: [130, 170, 50], birch: [100, 160, 70], crape: [70, 120, 55], pine: [80, 140, 60], euonymus: [150, 195, 60], boxwood: [120, 170, 50], cercis: [110, 170, 70], privet: [110, 165, 65], phydrangea: [90, 160, 80], yew: [60, 110, 65], azalea: [150, 120, 120], maple: [140, 50, 48] };
  function tex(kind) { if (TEX[kind]) return TEX[kind];
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), R = rng(kind.length * 977 + kind.charCodeAt(0));
    for (let cell = 0; cell < 4; cell++) { g.save(); g.beginPath(); g.rect((cell % 2) * 256 + 4, (cell >> 1) * 256 + 4, 248, 248); g.clip(); g.translate((cell % 2) * 256 + 128, (cell >> 1) * 256 + 128); g.lineCap = 'round'; painters[kind](g, R, cell); g.restore(); }
    /* 투명한 곳의 바탕색을 잎 색으로 채워 가장자리가 검게 번지지 않게 한다 */
    const im = g.getImageData(0, 0, S, S), d = im.data, b = BASE[kind]; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = b[0]; d[i + 1] = b[1]; d[i + 2] = b[2]; } g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return TEX[kind] = t; }
  const out = (Bk, Lf) => ({ bark: Bk.done(), leaf: Lf.done(), cards: Lf.n, tris: Bk.p.length / 9 + Lf.n * 2 });
  /* 느티나무: 곧은 줄기 위에서 가지가 부채꼴로 갈라지고, 잔가지 끝마다 잎이 촘촘해 둥근 우산 모양이 된다 */
  function zelkova(seed) { const R = rng(seed || 23), Bk = new Bark(), Lf = new Leaves(), H = '#57565b', tips = [], c = V(0, 5.6, 0), rad = 4.4;
    Bk.limb(V(0, -0.05, 0), V(0, 0.45, 0), 0.56, 0.34, H, R, 8); Bk.limb(V(0, 0.45, 0), V(0.03, 2.7, 0), 0.34, 0.27, H, R, 8);
    const o = { taper: 0.62, shrink: 0.72, spread: 0.46, up: 0.3, split: [0, 2, 2, 2], mid: 1 };
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + R() * 0.5, th = 0.42 + R() * 0.4; grow(Bk, R, H, V(0.03, 2.5 + R() * 0.3, 0), V(Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th)), 2.0, 0.15, 3, o, tips); }
    grow(Bk, R, H, V(0.03, 2.6, 0), V(0.05, 1, 0.03).normalize(), 2.4, 0.17, 3, o, tips);
    tips.forEach(t => { if (t.lv > 1) return; const n = t.lv ? 3 : 8; for (let j = 0; j < n; j++) { const p = t.p.clone().add(V((R() - 0.5) * 1.5, (R() - 0.35) * 1.2, (R() - 0.5) * 1.5)); Lf.card(R, p, 1.05 + R() * 0.5, null, Math.floor(R() * 4), shade(R, p, c, rad)); } });
    for (let j = 0; j < 150; j++) { const a = R() * 6.28, el = -0.25 + R() * 1.8, ce = Math.cos(el), k = 0.72 + R() * 0.3, d = V(Math.cos(a) * ce, Math.sin(el), Math.sin(a) * ce), p = V(d.x * 3.9 * k, 6.0 + d.y * 2.9 * k, d.z * 3.9 * k); Lf.card(R, p, 1.15 + R() * 0.5, d, Math.floor(R() * 4), shade(R, p, c, rad), 1.2); }
    return out(Bk, Lf); }
  /* 자작나무: 가늘고 흰 줄기 세 대가 한 포기에서 곧게 오르고, 잔가지에 잎이 성기게 달려 하늘이 비친다 */
  function birch(seed) { const R = rng(seed || 53), Bk = new Bark(), Lf = new Leaves(), W = '#dcd8cf', K = '#3a3632', c = V(0, 5.5, 0);
    for (let s = 0; s < 3; s++) { const a0 = (s / 3) * 6.28 + R(), base = V(Math.cos(a0) * 0.14, 0, Math.sin(a0) * 0.14), top = V(Math.cos(a0) * (0.5 + R() * 0.5), 8.2 + R() * 1.6, Math.sin(a0) * (0.5 + R() * 0.5)), at = t => base.clone().lerp(top, t).add(V(Math.sin(t * 6 + s) * 0.05, 0, Math.cos(t * 5 + s) * 0.05)), rr = t => 0.08 - t * 0.064;
      for (let i = 0; i < 7; i++) Bk.limb(at(i / 7), at((i + 1) / 7), rr(i / 7), rr((i + 1) / 7), W, R, 6, 0.06);
      for (let k = 0; k < 9; k++) { const t = 0.02 + R() * 0.6, p = at(t); Bk.limb(p, p.clone().add(V(0, 0.03 + R() * 0.05, 0)), rr(t) + 0.003, rr(t) + 0.003, K, R, 6); }
      Bk.limb(base.clone().add(V(0, -0.05, 0)), at(0.03), 0.11, 0.085, K, R, 6);
      for (let k = 0; k < 13; k++) { const t = 0.22 + k * 0.058 + R() * 0.02, p = at(t), a = a0 + (R() - 0.5) * 3.4 + (k % 2) * 1.2, L = (1.9 - t * 1.3) * (0.7 + R() * 0.5), e = p.clone().add(V(Math.cos(a) * L, L * (0.45 + R() * 0.4), Math.sin(a) * L));
        Bk.limb(p, e, 0.02, 0.008, k % 4 ? '#b9b2a6' : K, R, 4);
        for (let j = 0; j < 4; j++) { const q = p.clone().lerp(e, 0.4 + j * 0.22).add(V((R() - 0.5) * 0.5, (R() - 0.6) * 0.5, (R() - 0.5) * 0.5)); Lf.card(R, q, 0.75 + R() * 0.4, null, Math.floor(R() * 4), 0.62 + 0.36 * Math.min(1, q.y / 9) + (R() - 0.5) * 0.2); } }
      for (let j = 0; j < 5; j++) { const q = top.clone().add(V((R() - 0.5) * 0.6, -j * 0.35, (R() - 0.5) * 0.6)); Lf.card(R, q, 0.7 + R() * 0.3, null, Math.floor(R() * 4), 0.95 + R() * 0.12); } }
    return out(Bk, Lf); }
  /* 배롱나무: 얼룩무늬 매끈한 줄기 위에 둥근 수관, 짙은 잎 사이로 진분홍 꽃송이가 가지 끝마다 뭉쳐 핀다 */
  function crape(seed) { const R = rng(seed || 37), Bk = new Bark(), Lf = new Leaves(), H = '#b39c84', tips = [], c = V(0, 3.6, 0), rad = 2.0;
    Bk.limb(V(0, -0.05, 0), V(0, 0.3, 0), 0.2, 0.13, H, R, 7, 0.3); Bk.limb(V(0, 0.3, 0), V(0.04, 1.0, 0.02), 0.13, 0.12, H, R, 7, 0.3); Bk.limb(V(0.04, 1.0, 0.02), V(0.06, 1.7, 0.02), 0.12, 0.105, '#c9b8a2', R, 7, 0.3);
    const o = { taper: 0.6, shrink: 0.72, spread: 0.6, up: 0.2, split: [0, 3, 2], mid: 1 };
    for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + R() * 0.6, th = 0.55 + R() * 0.35; grow(Bk, R, H, V(0.06, 1.6, 0.02), V(Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th)), 1.15, 0.07, 2, o, tips); }
    grow(Bk, R, H, V(0.06, 1.65, 0.02), V(0, 1, 0), 1.3, 0.075, 2, o, tips);
    tips.forEach(t => { const n = t.lv ? 3 : 6; for (let j = 0; j < n; j++) { const p = t.p.clone().add(V((R() - 0.5) * 0.95, (R() - 0.4) * 0.8, (R() - 0.5) * 0.95)); Lf.card(R, p, 0.72 + R() * 0.3, null, Math.floor(R() * 2), shade(R, p, c, rad) * 0.95); }
      if (!t.lv) for (let j = 0; j < 4; j++) { const d = t.p.clone().sub(c).normalize().add(V((R() - 0.5) * 0.7, R() * 0.5, (R() - 0.5) * 0.7)).normalize(), p = t.p.clone().add(d.clone().multiplyScalar(0.25 + R() * 0.35)); Lf.card(R, p, 0.62 + R() * 0.3, d, 2 + Math.floor(R() * 2), 0.98 + R() * 0.14, 0.9); } });
    return out(Bk, Lf); }
  /* 소나무(학교 안뜰의 조경 소나무): 줄기가 비스듬히 휘어 오르고 아래쪽은 가지 없이 훤하다.
     꼭대기 쪽에서만 구불구불한 가지가 뻗고, 가지 끝마다 납작한 솔잎 방석이 성기게 얹혀 사이로 하늘이 보인다 */
  function pine(seed) { const R = rng(seed || 11), Bk = new Bark(), Lf = new Leaves(), LOW = '#5d4e44', MIDc = '#75564a', UPc = '#8d5b45', HT = 7.6 + R() * 2.2, lean = (R() < 0.5 ? -1 : 1) * (1.5 + R() * 1.6), la = R() * 6.28, cx = Math.cos(la), cz = Math.sin(la), w1 = (R() - 0.5) * 0.9;
    /* 줄기: 한쪽으로 기울며 S자로 휜다 */
    const at = t => { const off = lean * (t * 0.55 + 0.42 * Math.sin(t * 4.4) * t), side = w1 * Math.sin(t * 5.2) * 0.8 * t; return V(cx * off - cz * side, HT * t, cz * off + cx * side); }, rr = t => 0.24 * (1 - t) + 0.05;
    Bk.limb(V(0, -0.05, 0), at(0.04), 0.36, rr(0.04), LOW, R, 8, 0.2); const N = 14; for (let i = 0; i < N; i++) { const t0 = 0.04 + (i / N) * 0.96, t1 = 0.04 + ((i + 1) / N) * 0.96; Bk.limb(at(t0), at(t1), rr(t0), rr(t1), t0 < 0.36 ? LOW : (t0 < 0.56 ? MIDc : UPc), R, 7, 0.2); }
    /* 솔잎 방석: 납작하게 누운 판 여러 장과 세운 판 몇 장 */
    const pad = (c, rad, n) => { for (let j = 0; j < n; j++) { const a = R() * 6.28, d = Math.sqrt(R()) * rad, q = c.clone().add(V(Math.cos(a) * d, (R() - 0.3) * 0.18, Math.sin(a) * d)), b = 0.66 + 0.3 * R() + 0.08 * (d / rad), sz = 1.05 + R() * 0.5; Lf.card(R, q.clone().add(V(0, 0.1, 0)), sz, UP, Math.floor(R() * 4), b + 0.06, 0.55); if (j % 2 === 0) Lf.card(R, q, sz * 0.8, V(Math.cos(a + 1.57), 0.15, Math.sin(a + 1.57)), Math.floor(R() * 4), b - 0.06, 0.6); } };
    /* 구불구불한 가지: 마디마다 방향이 조금씩 꺾이며 바깥 위로 뻗는다 */
    const limbs = 5 + Math.floor(R() * 3); for (let k = 0; k < limbs; k++) { const t = 0.5 + (k / limbs) * 0.46 + R() * 0.04, a0 = la + 0.6 + k * 2.2 + (R() - 0.5) * 0.9, L = (3.3 - (t - 0.5) * 2.6) * (0.75 + R() * 0.5); let p = at(t), a = a0, rad = rr(t) * 0.55, up = 0.1 + R() * 0.4; const segs = 4;
      for (let s2 = 0; s2 < segs; s2++) { a += (R() - 0.5) * 1.5; const sl = L / segs, e = p.clone().add(V(Math.cos(a) * sl, sl * (up + (R() - 0.5) * 0.5), Math.sin(a) * sl)); Bk.limb(p, e, rad, rad * 0.68, UPc, R, 5, 0.18); rad *= 0.68;
        if (s2 === 1 && R() < 0.75) { const a2 = a + (R() < 0.5 ? 1 : -1) * (0.8 + R() * 0.5), e2 = e.clone().add(V(Math.cos(a2) * sl * 0.8, sl * 0.3, Math.sin(a2) * sl * 0.8)); Bk.limb(e, e2, rad * 0.8, rad * 0.4, UPc, R, 4, 0.18); pad(e2.clone().add(V(0, 0.15, 0)), 0.7 + R() * 0.25, 6); } p = e; }
      pad(p.clone().add(V(0, 0.18, 0)), 1.15 + R() * 0.5, 12 + Math.floor(R() * 4)); }
    /* 꼭대기 방석과 그 옆 작은 방석 */
    const top = at(1); pad(top.clone().add(V(0, 0.25, 0)), 1.35 + R() * 0.3, 15); pad(top.clone().add(V(cx * 0.9, -0.5, cz * 0.9)), 0.7, 5);
    /* 아래쪽 줄기의 짧은 옛 가지 자국 */
    for (let k = 0; k < 2; k++) { const t = 0.28 + k * 0.14 + R() * 0.05, a = R() * 6.28, p = at(t); Bk.limb(p, p.clone().add(V(Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35)), 0.04, 0.015, LOW, R, 4); }
    return out(Bk, Lf); }
  /* ── 화단 관목과 작은 나무 ── */
  /* 줄기 한 대: 밑에서 꼭대기까지 살짝 굽이치며 가늘어진다. 위치 함수를 돌려준다 */
  function stem(Bk, R, hex, base, top, rad, segs, wob, arch) { const ph = R() * 6.28, at = t => base.clone().lerp(top, t).add(V(Math.sin(t * 5 + ph) * wob * t, (arch || 0) * Math.sin(t * 3.14), Math.cos(t * 4 + ph) * wob * t)); for (let i = 0; i < segs; i++) Bk.limb(at(i / segs), at((i + 1) / segs), rad * (1 - 0.6 * i / segs), rad * (1 - 0.6 * (i + 1) / segs), hex, R, 4, 0.14); return at; }
  /* 지주대: 통나무 세 개를 세모꼴로 받치고 줄기에 삼베를 감아 끈으로 묶는다 */
  function stakes(Bk, R, h, r, c) { const o = c || V(0, 0, 0), a0 = R() * 6.28; for (let k = 0; k < 3; k++) { const a = a0 + k * 2.094; Bk.limb(V(o.x + Math.cos(a) * r, 0, o.z + Math.sin(a) * r), V(o.x - Math.cos(a) * 0.12, h + 0.12, o.z - Math.sin(a) * 0.12), 0.04, 0.035, '#c9a36b', R, 6, 0.12); } Bk.limb(V(o.x, h - 0.12, o.z), V(o.x, h + 0.08, o.z), 0.13, 0.13, '#a58c5c', R, 8, 0.2); Bk.limb(V(o.x, h - 0.05, o.z), V(o.x, h + 0.0, o.z), 0.14, 0.14, '#b9bcc0', R, 8, 0.1); }
  /* 사철나무: 곧게 선 줄기 여러 대에 반들반들한 둥근 잎이 돌려나며 빽빽하다. 위쪽 새잎은 연두색 */
  function euonymus(seed) { const R = rng(seed || 61), Bk = new Bark(), Lf = new Leaves(), n = 8; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + R(), H = 1.05 + R() * 0.55, at = stem(Bk, R, '#5f6a44', V(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16), V(Math.cos(a) * (0.3 + R() * 0.25), H, Math.sin(a) * (0.3 + R() * 0.25)), 0.02, 5, 0.05);
      for (let t = 0.12; t <= 1.02; t += 0.085) { const p = at(Math.min(1, t)), young = t > 0.62 || R() < 0.25; for (let j = 0; j < 2; j++) Lf.card(R, p.clone().add(V((R() - 0.5) * 0.12, (R() - 0.5) * 0.06, (R() - 0.5) * 0.12)), 0.26 + R() * 0.1, V(Math.cos(a + j * 2.4) * 0.6, 0.8, Math.sin(a + j * 2.4) * 0.6).normalize(), (young ? 0 : 2) + Math.floor(R() * 2), 0.78 + 0.26 * t + (R() - 0.5) * 0.14, 0.9); } }
    return out(Bk, Lf); }
  /* 회양목: 낮고 둥글게 다듬은 덩어리. 손톱만 한 잎이 촘촘하다 */
  function boxwood(seed) { const R = rng(seed || 67), Bk = new Bark(), Lf = new Leaves(), rx = 0.5 + R() * 0.12, ry = 0.3 + R() * 0.05, c = V(0, ry * 0.62, 0); Bk.limb(V(0, 0, 0), V(0, ry, 0), 0.03, 0.015, '#6a6046', R, 5);
    for (let j = 0; j < 170; j++) { const a = R() * 6.28, el = -0.6 + R() * 2.15, ce = Math.cos(el), k = j < 110 ? 0.9 + R() * 0.14 : 0.45 + R() * 0.4, d = V(Math.cos(a) * ce, Math.sin(el), Math.sin(a) * ce), p = V(d.x * rx * k, c.y + d.y * ry * k, d.z * rx * k); Lf.card(R, p, 0.2 + R() * 0.08, d, Math.floor(R() * 4), 0.62 + 0.4 * Math.max(0, d.y) * k + (R() - 0.5) * 0.18, 1.0); }
    return out(Bk, Lf); }
  /* 박태기나무: 가는 줄기가 여러 대 곧게 서고 하트 모양 잎이 듬성듬성 달린다. 줄기에 진분홍 잔꽃이 붙어 핀다 */
  function cercis(seed) { const R = rng(seed || 71), Bk = new Bark(), Lf = new Leaves(), n = 10; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + R(), r0 = 0.1 + R() * 0.25, H = 1.5 + R() * 0.8, at = stem(Bk, R, '#9a9184', V(Math.cos(a) * r0, 0, Math.sin(a) * r0), V(Math.cos(a) * (r0 + 0.25 + R() * 0.3), H, Math.sin(a) * (r0 + 0.25 + R() * 0.3)), 0.014, 6, 0.06);
      for (let t = 0.3; t <= 1.02; t += 0.11 + R() * 0.05) { const p = at(Math.min(1, t)), aa = R() * 6.28, q = p.clone().add(V(Math.cos(aa) * 0.13, 0, Math.sin(aa) * 0.13)); Lf.upright(q.clone().add(V(0, -0.2, 0)), 0.36 + R() * 0.08, 0.36 + R() * 0.08, aa + 1.57, Math.floor(R() * 3), 0.85 + 0.2 * t + (R() - 0.5) * 0.14); if (R() < 0.5) Lf.card(R, q, 0.34, V(Math.cos(aa), 0.9, Math.sin(aa)).normalize(), Math.floor(R() * 3), 0.9 + R() * 0.15, 0.6); }
      for (let j = 0; j < 2; j++) { const t = 0.2 + R() * 0.45, p = at(t); Lf.card(R, p, 0.2, V(R() - 0.5, 0.2, R() - 0.5).normalize(), 3, 1.0 + R() * 0.1, 0.8); } }
    return out(Bk, Lf); }
  /* 쥐똥나무: 가는 줄기가 사방으로 휘어 뻗고 잔가지마다 작은 버들잎 모양 잎이 마주난다 */
  function privet(seed) { const R = rng(seed || 73), Bk = new Bark(), Lf = new Leaves(), n = 11; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + R(), H = 1.2 + R() * 0.7, sp = 0.45 + R() * 0.55, at = stem(Bk, R, '#a39a84', V(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), V(Math.cos(a) * sp, H, Math.sin(a) * sp), 0.016, 6, 0.07, 0.12);
      for (let t = 0.18; t <= 1.02; t += 0.1) { const p = at(Math.min(1, t)); Lf.card(R, p, 0.3 + R() * 0.1, V(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5).normalize(), Math.floor(R() * 4), 0.74 + 0.28 * t + (R() - 0.5) * 0.16, 1.2);
        if (R() < 0.6 && t > 0.3) { const a2 = a + (R() - 0.5) * 2.6, e = p.clone().add(V(Math.cos(a2) * 0.35, 0.18 + R() * 0.15, Math.sin(a2) * 0.35)); Bk.limb(p, e, 0.007, 0.004, '#a39a84', R, 3); Lf.card(R, p.clone().lerp(e, 0.6), 0.3, null, Math.floor(R() * 4), 0.8 + R() * 0.25); Lf.card(R, e, 0.26, null, Math.floor(R() * 4), 0.9 + R() * 0.2); } } }
    return out(Bk, Lf); }
  /* 목수국: 성긴 줄기의 마디마다 끝이 뾰족한 잎이 마주나고, 여름에 가지 끝에 흰 원뿔 꽃차례가 달린다 */
  function phydrangea(seed) { const R = rng(seed || 79), Bk = new Bark(), Lf = new Leaves(), n = 8; for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + R(), H = 1.0 + R() * 0.55, sp = 0.3 + R() * 0.4, at = stem(Bk, R, '#a59c8e', V(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1), V(Math.cos(a) * sp, H, Math.sin(a) * sp), 0.014, 5, 0.05);
      for (let t = 0.2; t <= 1.0; t += 0.13) { const p = at(t); Lf.card(R, p, 0.36 + R() * 0.08, V(Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4).normalize(), Math.floor(R() * 3), 0.8 + 0.24 * t + (R() - 0.5) * 0.12, 0.7); if (t > 0.5) Lf.card(R, p, 0.32, null, Math.floor(R() * 3), 0.85 + R() * 0.2); }
      if (k % 2 === 0) { const top = at(1), yaw = R() * 3.14, w = 0.26 + R() * 0.06; Lf.upright(top.clone().add(V(0, -0.04, 0)), w, w * 1.15, yaw, 3, 1.05); Lf.upright(top.clone().add(V(0, -0.04, 0)), w, w * 1.15, yaw + 1.57, 3, 1.0); } }
    return out(Bk, Lf); }
  /* 선주목: 지주대에 기대어 곧게 선 좁은 원뿔. 납작한 바늘잎이 빗살처럼 난 잔가지가 겹겹이 덮는다 */
  function yew(seed) { const R = rng(seed || 83), Bk = new Bark(), Lf = new Leaves(), H = 2.1 + R() * 0.6, RB = 0.62 + R() * 0.15; Bk.limb(V(0, 0, 0), V(0, H * 0.95, 0), 0.05, 0.012, '#6a4a38', R, 6); Bk.limb(V(0.1, 0, 0.06), V(0.07, H * 0.8, 0.04), 0.035, 0.03, '#c9a36b', R, 6, 0.1);
    for (let y = 0.12; y < H; y += 0.13) { const f = y / H, rad = RB * (1 - f * 0.86) * (0.9 + R() * 0.2), n = Math.max(3, Math.round(8 * (1 - f * 0.6))); for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + y * 7 + R() * 0.4, d = V(Math.cos(a), 0.45, Math.sin(a)).normalize(), e = V(Math.cos(a) * rad, y + rad * 0.45, Math.sin(a) * rad);
        if (k % 2 === 0) Bk.limb(V(0, y, 0), e, 0.012, 0.004, '#6a4a38', R, 3); const b = 0.6 + 0.3 * f + (R() - 0.5) * 0.16; Lf.card(R, e.clone().multiplyScalar(1).add(V(0, 0.02, 0)), 0.42 + R() * 0.12 - f * 0.1, V(-d.z, 0.5, d.x).normalize(), Math.floor(R() * 4), b + 0.12, 0.8); Lf.card(R, V(e.x * 0.6, e.y - rad * 0.12, e.z * 0.6), 0.4 - f * 0.1, d, Math.floor(R() * 4), b - 0.06, 1.0); } }
    for (let j = 0; j < 4; j++) Lf.card(R, V((R() - 0.5) * 0.1, H - j * 0.1, (R() - 0.5) * 0.1), 0.3, V(R() - 0.5, 0.3, R() - 0.5).normalize(), Math.floor(R() * 4), 0.95, 0.8);
    return out(Bk, Lf); }
  /* 영산홍: 낮고 둥근 덤불을 연분홍과 자주 꽃이 뒤덮는다. 꽃 사이로 길쭉한 잎이 돌려난다 */
  function azalea(seed) { const R = rng(seed || 89), Bk = new Bark(), Lf = new Leaves(), rx = 0.55 + R() * 0.15, ry = 0.32 + R() * 0.08, cy = ry * 0.66; for (let k = 0; k < 5; k++) { const a = k * 1.26 + R(); Bk.limb(V(0, 0, 0), V(Math.cos(a) * rx * 0.5, cy * 0.9, Math.sin(a) * rx * 0.5), 0.012, 0.006, '#6a4a3a', R, 3); }
    for (let j = 0; j < 170; j++) { const a = R() * 6.28, el = -0.6 + R() * 2.15, ce = Math.cos(el), fl = j % 5 < 2 && el > -0.1, k = fl ? 0.95 + R() * 0.12 : 0.6 + R() * 0.38, d = V(Math.cos(a) * ce, Math.sin(el), Math.sin(a) * ce), p = V(d.x * rx * k, cy + d.y * ry * k, d.z * rx * k);
      if (fl) Lf.card(R, p, 0.24 + R() * 0.08, d, 2 + (R() < 0.3 ? 1 : 0), 1.0 + R() * 0.12, 0.7); else Lf.card(R, p, 0.26 + R() * 0.08, d, Math.floor(R() * 2), 0.66 + 0.36 * Math.max(0, d.y) + (R() - 0.5) * 0.16, 1.1); }
    return out(Bk, Lf); }
  /* 홍단풍: 낮은 데서 줄기가 여러 갈래로 갈라져 꽃병처럼 퍼지고, 손바닥 모양 검붉은 잎이 층층이 수평으로 펼쳐진다. 지주대로 받친다 */
  function maple(seed) { const R = rng(seed || 97), Bk = new Bark(), Lf = new Leaves(), H = '#6b625c', tips = [], c = V(0, 2.2, 0), rad = 1.7; Bk.limb(V(0, -0.05, 0), V(0, 0.25, 0), 0.2, 0.13, H, R, 8); Bk.limb(V(0, 0.25, 0), V(0.03, 0.75, 0), 0.13, 0.11, H, R, 8);
    const o = { taper: 0.64, shrink: 0.76, spread: 0.46, up: 0.3, split: [0, 2, 3, 2], mid: 1 }; for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + R() * 0.6, th = 0.38 + R() * 0.28; grow(Bk, R, H, V(0.03, 0.6 + R() * 0.2, 0), V(Math.cos(a) * Math.sin(th), Math.cos(th), Math.sin(a) * Math.sin(th)), 0.82, 0.07, 3, o, tips); }
    tips.forEach(t => { if (t.lv > 1) return; const n = t.lv ? 2 : 5; for (let j = 0; j < n; j++) { const p = t.p.clone().add(V((R() - 0.5) * 0.9, (R() - 0.4) * 0.5, (R() - 0.5) * 0.9)); Lf.card(R, p, 0.62 + R() * 0.25, j % 3 ? UP : null, Math.floor(R() * 4), shade(R, p, c, rad) * 1.08, 0.9); } });
    stakes(Bk, R, 0.75, 0.75);
    return out(Bk, Lf); }
  return { pine, zelkova, crape, birch, euonymus, boxwood, cercis, privet, phydrangea, yew, azalea, maple, tex, stakes, Bark, rng, names: { pine: '소나무', zelkova: '느티나무', crape: '배롱나무', birch: '자작나무', euonymus: '사철나무', boxwood: '회양목', cercis: '박태기나무', privet: '쥐똥나무', phydrangea: '목수국', yew: '선주목', azalea: '영산홍', maple: '홍단풍' } };
})();
