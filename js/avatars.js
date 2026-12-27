/* 캐릭터: 화성바른초 3D 탐방(hsbrmap) 18.5판의 school-avatars.js와 같은 모양 */
(function(){
const avatarNames = {
  boy: "남학생", girl: "여학생", bunny: "리본 토끼",
  bear: "꿀단지 곰", frog: "새싹 개구리", penguin: "별빛 펭귄"
};

const palettes = {
  // 얼굴, 상의, 책가방, 하의
  boy:     [0xefbd99, 0x79afd3, 0xda7962, 0x536b85],
  girl:    [0xf5c8ac, 0xe99b81, 0x65a99d, 0x897b9f],
  bunny:   [0xf9dcd8, 0xc56d95, 0xab90ce, 0xf9dcd8],
  bear:    [0xc28e64, 0x57958a, 0xeeb754, 0xc28e64],
  frog:    [0x9cca81, 0x668fb7, 0xe78f59, 0x9cca81],
  penguin: [0x566d91, 0xa68abd, 0x70aeae, 0x566d91],
  // 선생님(책가방 없음): 얼굴, 상의, (쓰지 않음), 하의
  teacherW: [0xf5c8ac, 0x8fb6a0, 0x000000, 0x5d6478],
  teacherM: [0xefbd99, 0x7f93b8, 0x000000, 0x4f566a]
};

function createSchoolAvatar(THREE, id, opts) {
  opts = opts || {};
  if (!Object.prototype.hasOwnProperty.call(palettes, id)) {
    throw new Error("알 수 없는 캐릭터: " + id);
  }
  const pal = palettes[id].slice();
  if (opts.shirt !== undefined) pal[1] = opts.shirt;
  if (opts.bag !== undefined) pal[2] = opts.bag;
  if (opts.pants !== undefined) pal[3] = opts.pants;
  const [skin, shirt, bag, pants] = pal;
  const adult = id === "teacherW" || id === "teacherM";
  const student = id === "boy" || id === "girl" || adult;
  const lite = !!opts.lite;
  const cream = 0xfff3de, ink = 0x403039, gold = 0xffcf69;
  const hair = opts.hair !== undefined ? opts.hair : (id === "boy" || id === "teacherM") ? 0x493c40 : 0x684647;
  const root = new THREE.Group();
  root.name = id;
  // rig: 점프, 앉기 때 몸 전체가 오르내리는 틀
  const rig = new THREE.Group();
  root.add(rig);
  const geometry = lite ? new THREE.SphereGeometry(1, 10, 7) : new THREE.SphereGeometry(1, 20, 14);
  const materials = new Map();

  function joint(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  function oval(parent, color, x, y, z, w, h, d, tilt = 0) {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({
        color, roughness: 0.94
      }));
    }
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.z = tilt;
    parent.add(mesh);
    return mesh;
  }

  const body = joint(rig, 0, 0, 0);
  const head = joint(body, 0, 1.22, 0);
  const face = (...args) => oval(head, ...args);
  const coat = (...args) => oval(body, ...args);
  const arms = [], legs = [];

  // 몸과 팔다리. 팔과 다리는 어깨와 골반에서 흔들린다.
  coat(shirt, 0, .66, 0, .30, .32, .22);
  if (student) coat(pants, 0, .43, 0, .26, .11, .18);
  for (const s of [-1, 1]) {
    const arm = joint(body, s * .286, .82, 0);
    oval(arm, shirt, 0, -.09, 0, .105, .16, .105, -s * .1);
    oval(arm, skin, s * .01, -.225, .012, .086, .09, .084);
    arms.push(arm);

    const leg = joint(rig, s * .136, .40, 0);
    oval(leg, pants, 0, -.10, 0, .108, .15, .105);
    oval(leg, cream, 0, -.22, 0, .086, .10, .084);
    oval(leg, student ? shirt : cream, 0, -.312, .035, .12, .083, .145);
    oval(leg, cream, 0, -.36, .045, .122, .04, .15);
    legs.push(leg);

    if (!adult) coat(bag, s * .178, .744, .174, .036, .164, .034, s * .13);
    if (student) coat(cream, s * .052, .882, .154, .078, .05, .04, s * .25);
  }

  // 얼굴과 머리 장식
  face(skin, 0, 0, 0, .38, .34, .30);
  if (student) {
    face(hair, 0, .075, -.066, .385, .315, .278);
    // 앞머리와 윗머리 사이가 비지 않게 정수리 앞쪽을 덮는다
    if (id !== "boy") face(hair, 0, .2, .05, .377, .19, .262);
    for (const s of [-1, 1]) {
      face(skin, s * .363, -.008, .004, .066, .085, .068);
      face(hair, s * .143, .084, .273, .045, .012, .013);
    }
    for (const [x, y, tilt] of [
      [-.208, .17, -.6], [-.077, .193, -.64],
      [.071, .209, -.57], [.213, .17, .46]
    ]) face(hair, x, y, .202, .081, .106, .077, tilt);

    if (id === "boy") {
      face(0x6796b9, 0, .269, -.032, .385, .186, .297);
      face(0x456f93, 0, .24, .182, .342, .041, .192);
      face(gold, 0, .446, -.031, .034, .022, .028);
      face(cream, 0, .25, -.319, .082, .012, .012);
    } else if (id === "girl") {
      for (const s of [-1, 1]) {
        face(hair, s * .303, .093, -.042, .108, .171, .146, -s * .22);
        face(gold, s * .326, .235, -.101, .104, .088, .106);
        face(hair, s * .363, .316, -.109, .145, .146, .134);
      }
    } else if (id === "teacherW") {
      // 단발머리
      for (const s of [-1, 1]) face(hair, s * .315, -.03, -.05, .115, .27, .19, -s * .08);
      face(hair, 0, -.02, -.2, .33, .28, .14);
    }
  } else if (id === "bunny") {
    for (const s of [-1, 1]) {
      face(skin, s * .165, .412, 0, .093, .253, .081, -s * .16);
      face(0xf1a4ac, s * .165, .431, .058, .046, .175, .027, -s * .16);
      face(shirt, .19 + s * .052, .355, .076, .066, .043, .037, s * .4);
    }
    face(gold, .19, .355, .106, .029, .029, .02);
  } else if (id === "bear") {
    for (const s of [-1, 1]) {
      face(skin, s * .302, .249, 0, .132, .132, .083);
      face(0xebba94, s * .302, .249, .061, .075, .074, .03);
    }
    face(0xffdfb1, 0, -.073, .268, .116, .087, .055);
  } else if (id === "frog") {
    for (const s of [-1, 1]) {
      face(skin, s * .208, .248, .07, .14, .148, .127);
      face(cream, s * .208, .262, .163, .091, .095, .052);
      face(0x609963, s * .043, .361, -.043, .037, .085, .03, -s * .69);
    }
  } else {
    face(cream, 0, -.025, .145, .308, .267, .195);
    for (const s of [-1, 1]) {
      face(gold, s * .044, .314, -.025, .045, .08, .05, -s * .55);
    }
  }

  for (const s of [-1, 1]) {
    const frog = id === "frog";
    const x = s * (frog ? .208 : .137);
    const y = frog ? .264 : .018;
    const z = frog ? .211 : id === "penguin" ? .32 : .278;
    face(ink, x, y, z, .031, .044, .021);
    face(0xffffff, x - .007, y + .014, z + .018, .009, .011, .006);
    face(0xef9fa4, s * .208, -.068, id === "penguin" ? .278 : .246,
      .047, .022, .018);
  }
  if (id === "penguin") {
    face(gold, 0, -.062, .337, .065, .035, .045);
  } else {
    if (id !== "frog") {
      face(student ? skin : ink, 0, -.036, id === "bear" ? .324 : .296,
        .031, .024, .023);
    }
    for (let i = -3; i <= 3; i++) {
      face(ink, i * .015, -.092 + i * i * .0013,
        (id === "bear" ? .322 : .29) - i * i * .0005,
        .012, .008, .007);
    }
  }

  if (adult) {
    // 선생님: 책가방 대신 앞섶과 이름표 줄
    coat(cream, 0, .72, .2, .045, .2, .03);
    coat(gold, .12, .74, .2, .04, .028, .02);
    if (id === "teacherW") coat(pants, 0, .40, 0, .30, .15, .22);
  }
  // 뒤따라가는 카메라에서 보이는 책가방과 캐릭터별 배지
  if (!adult) {
  coat(bag, 0, .69, -.212, .23, .215, .117);
  coat(bag, 0, .75, -.293, .208, .117, .05);
  coat(cream, 0, .606, -.31, .134, .017, .016);
  if (id === "bunny" || id === "frog") {
    for (const s of [-1, 1]) {
      coat(id === "frog" ? 0xcbe9a4 : cream, s * .043, .749, -.341,
        .039, .066, .021, -s * .8);
    }
    if (id === "bunny") coat(gold, 0, .745, -.357, .025, .029, .014);
  } else {
    const flower = id === "girl" || id === "bear";
    for (let i = 0; i < 5; i++) {
      const t = i * Math.PI * 2 / 5;
      coat(flower ? cream : gold, .04 * Math.sin(t), .75 + .04 * Math.cos(t),
        -.341, flower ? .034 : .025, flower ? .034 : .053, .018, -t);
    }
    if (flower) coat(gold, 0, .75, -.359, .031, .031, .014);
  }
  }
  if (id === "bunny") coat(cream, 0, .427, -.183, .093, .09, .10);

  // 몸통, 팔 둘, 다리 둘을 각각 한 덩어리로 굽는다. 모양·색·재질은 그대로이고 그리는 횟수만 59번에서 6번으로 준다(40판: 주인공에게도 쓴다)
  const baked = [];
  {
    const liteMat = lite ? new THREE.MeshLambertMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
    materials.set("lite", liteMat);
    const stop = new Set([...arms, ...legs]);
    const bake = (group) => {
      const pos = [], nor = [], col = [], idx = [], drop = [];
      const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
      const walk = (obj, mat) => {
        for (const ch of obj.children) {
          if (ch !== group && stop.has(ch)) continue;
          ch.updateMatrix();
          const m = new THREE.Matrix4().multiplyMatrices(mat, ch.matrix);
          if (ch.isMesh) {
            const g = ch.geometry, P = g.attributes.position, N = g.attributes.normal, base = pos.length / 3;
            nm.getNormalMatrix(m); c.copy(ch.material.color);
            for (let i = 0; i < P.count; i++) {
              v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z);
              v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
              col.push(c.r, c.g, c.b);
            }
            const I = g.index.array;
            for (let i = 0; i < I.length; i++) idx.push(I[i] + base);
            drop.push(ch);
          } else walk(ch, m);
        }
      };
      walk(group, new THREE.Matrix4());
      for (const d of drop) d.parent.remove(d);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      baked.push(g);
      group.add(new THREE.Mesh(g, liteMat));
    };
    for (const a of arms) bake(a);
    for (const l of legs) bake(l);
    bake(body);
  }

  let time = 0, blend = 0;
  // 행동: jump(점프), wave(손 흔들기), bow(허리 숙여 인사) 는 한 번 하고 끝나고, sit(앉기)은 켜고 끈다
  let act = null, actT = 0, sit = false, sitK = 0;
  const DUR = { jump: .62, wave: 1.9, bow: 1.6 };
  const ease = (t, d, e) => Math.min(1, t / e, (d - t) / e);
  return {
    root,
    update(deltaSeconds, moving) {
      const dt = Math.min(Math.max(deltaSeconds, 0), .1);
      time += dt;
      blend += ((moving ? 1 : 0) - blend) * (1 - Math.exp(-dt * 14));
      const phase = time * Math.PI * 2 / .8;
      const swing = .46 * Math.sin(phase) * blend;
      if (moving && sit) sit = false;
      sitK += ((sit ? 1 : 0) - sitK) * (1 - Math.exp(-dt * 9));
      const up = 1 - sitK;
      arms[0].rotation.x = swing * up - .55 * sitK;
      arms[1].rotation.x = -swing * up - .55 * sitK;
      legs[1].rotation.x = swing * up - 1.45 * sitK;
      legs[0].rotation.x = -swing * up - 1.45 * sitK;
      arms[0].rotation.z = arms[1].rotation.z = 0;
      body.rotation.x = 0; body.position.z = 0;
      let by = .011 * (
        blend * (1 - Math.cos(2 * phase)) +
        (1 - blend) * (1 - Math.cos(time * Math.PI))
      );
      let ry = -.29 * sitK;
      if (act) {
        actT += dt;
        const d = DUR[act];
        if (actT >= d) act = null;
        else if (act === "jump") {
          const u = actT / d, k = Math.sin(Math.PI * u);
          ry += .8 * 4 * u * (1 - u) * up;
          arms[0].rotation.z = -1.5 * k; arms[1].rotation.z = 1.5 * k;
          legs[0].rotation.x -= .45 * k * up; legs[1].rotation.x -= .25 * k * up;
        } else if (act === "wave") {
          const k = ease(actT, d, .22);
          arms[1].rotation.x *= 1 - k;
          arms[1].rotation.z = k * (2.55 + .38 * Math.sin(actT * 11));
        } else if (act === "bow") {
          const k = ease(actT, d, .4), e = k * k * (3 - 2 * k), a = .62 * e;
          body.rotation.x = a; body.position.z = -.40 * Math.sin(a);
          by += .40 * (1 - Math.cos(a));
          arms[0].rotation.x -= a * .5; arms[1].rotation.x -= a * .5;
        }
      }
      body.position.y = by;
      rig.position.y = ry;
    },
    // 행동 시작. sit 은 누를 때마다 앉았다 일어난다. on 을 주면 그 상태로 맞춘다
    act(name, on) {
      if (name === "sit") { sit = on === undefined ? !sit : !!on; return sit; }
      if (!DUR[name]) return false;
      act = name; actT = 0; return true;
    },
    get sitting() { return sit; },
    get acting() { return act; },
    dispose() {
      if (root.parent) root.parent.remove(root);
      geometry.dispose();
      for (const g of baked) g.dispose();
      for (const material of materials.values()) material.dispose();
    }
  };
}
window.SchoolAvatars={createSchoolAvatar,avatarNames};
})();
