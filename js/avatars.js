/* 캐릭터: 화성바른초 3D 탐방(hsbrmap) 21.2판의 school-avatars.js와 같은 모양(머리, 옷, 가방, 신발, 장식, 표정을 고를 수 있다).
   40.2판에서 18.5판 모양을 이것으로 바꿨다. 아무것도 고르지 않은 여섯 캐릭터의 모습은 전과 같다. hsbrmap 저장소는 고치지 않았다 */
(function(){
const avatarNames = {
  boy: "남학생", girl: "여학생", bunny: "리본 토끼",
  bear: "꿀단지 곰", frog: "새싹 개구리", penguin: "별빛 펭귄"
};

const palettes = {
  // 얼굴(동물은 털), 상의, 책가방, 하의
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

// 표정: 눈 크기(ew, eh), 입꼬리(k: 클수록 웃는 입, 음수는 처진 입), 입 너비(mw), 눈썹 높이(brow)와 기울기(bt), 볼(cheek)
const FACES = {
  normal:   { ew: 1,    eh: 1,    k: .0013,  mw: 1,    my: 0,     brow: 0,    bt: 0,   cheek: 1 },
  smile:    { ew: 1,    eh: 1,    k: .0027,  mw: 1.15, my: -.004, brow: .005, bt: 0,   cheek: 1.2 },
  happy:    { ew: 1.3,  eh: .26,  k: .0031,  mw: 1.2,  my: -.004, brow: .012, bt: 0,   cheek: 1.3, noHl: true },
  surprise: { ew: 1.2,  eh: 1.3,  o: true,   mw: 1,    my: 0,     brow: .036, bt: 0,   cheek: 1 },
  worry:    { ew: .95,  eh: .95,  k: -.0013, mw: .9,   my: .008,  brow: .014, bt: .5,  cheek: 1 }
};
const faceNames = Object.keys(FACES);

// 색을 어둡게: 주머니, 모자 챙처럼 바탕색을 따라가는 부분에 쓴다
function shade(c, k) {
  return (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
}

const isHuman = id => id === "boy" || id === "girl" || id === "teacherW" || id === "teacherM";

// 캐릭터마다 아무것도 고르지 않았을 때의 모습. 꾸미기 화면이 "지금 골라진 값"을 보여 줄 때 쓴다
function avatarDefaults(id) {
  const p = palettes[id], adult = id === "teacherW" || id === "teacherM", student = isHuman(id);
  return {
    skin: p[0], shirt: p[1], bag: p[2], pants: p[3],
    hair: (id === "boy" || id === "teacherM") ? 0x493c40 : 0x684647,
    hairStyle: id === "girl" ? "buns" : id === "teacherW" ? "bob" : "short",
    headAcc: id === "boy" ? "cap" : id === "bunny" ? "ribbon" : "none",
    accColor: id === "boy" ? 0x6796b9 : id === "bunny" ? p[1] : p[2],
    glasses: false, look: "basic", top: "tee", bottom: "pants",
    shoes: "sneaker", shoeColor: student ? p[1] : 0xfff3de,
    bagType: adult ? "none" : "backpack", badge: "auto",
    neck: "none", neckColor: 0xe5604d
  };
}

// opts: avatarDefaults 의 항목들 + face(처음 표정), lite(친구, 선생님용 가벼운 모델)
//   top: tee/hoodie/gym/overall, bottom(사람): pants/shorts/skirt, shoes: sneaker/boots/indoor,
//   bagType: backpack/cross/none, badge: auto/star/flower/heart/none,
//   headAcc: none/cap/beanie/sunhat/ribbon/band/crown/party (동물은 none/ribbon/crown/party), neck: none/scarf/bowtie
function createSchoolAvatar(THREE, id, opts) {
  opts = opts || {};
  if (!Object.prototype.hasOwnProperty.call(palettes, id)) {
    throw new Error("알 수 없는 캐릭터: " + id);
  }
  const adult = id === "teacherW" || id === "teacherM";
  const student = id === "boy" || id === "girl" || adult;
  const D = avatarDefaults(id);
  const O = k => opts[k] !== undefined ? opts[k] : D[k];
  const top = O("top"), bottom = student ? O("bottom") : "pants", shoes = O("shoes");
  const bagType = adult ? "none" : O("bagType"), badge = O("badge"), neck = O("neck");
  const hairStyle = O("hairStyle"), look = O("look");
  let headAcc = O("headAcc");
  if (!student && !["none", "ribbon", "crown", "party"].includes(headAcc)) headAcc = "none";
  const glasses = !!opts.glasses && id !== "frog";
  const lite = !!opts.lite;
  // 이 사이트(40판)는 주인공도 묶어 굽는다. live 는 꾸미기 화면에서 색과 표정을 바로바로 바꿔 볼 때만 쓴다(굽지 않는다)
  const bakeOn = lite || !opts.live;
  const cream = 0xfff3de, ink = 0x403039, gold = 0xffcf69;
  // 색이 바뀔 수 있는 부분은 이름(역할)으로 재질을 나눠 둔다. 색만 바꿀 때는 다시 만들지 않고 재질 색만 바꾼다
  const followShoe = opts.shoeColor === undefined && student;
  const followPants = opts.pants === undefined && !student;
  const baseCap = id === "boy" && opts.accColor === undefined;
  const C = {
    skin: O("skin"), shirt: O("shirt"), bag: O("bag"), hair: O("hair"),
    acc: O("accColor"), neck: O("neckColor")
  };
  C.pants = followPants ? (top === "overall" ? 0x5b7fa6 : C.skin) : O("pants");
  C.shoe = followShoe ? C.shirt : O("shoeColor");
  C.shirtD = shade(C.shirt, .78); C.accD = baseCap ? 0x456f93 : shade(C.acc, .7); C.shoeD = shade(C.shoe, .6);
  const root = new THREE.Group();
  root.name = id;
  // rig: 점프, 앉기 때 몸 전체가 오르내리는 틀
  const rig = new THREE.Group();
  root.add(rig);
  const geometry = lite ? new THREE.SphereGeometry(1, 10, 7) : new THREE.SphereGeometry(1, 20, 14);
  const materials = new Map();
  // 안경테에 쓰는 고리 모양(안경을 쓸 때만 만든다)
  let ringG = null;
  const ringGeo = () => ringG || (ringG = lite ? new THREE.TorusGeometry(1, .14, 6, 14) : new THREE.TorusGeometry(1, .13, 8, 28));

  function joint(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  const mat = (color) => {
    if (!materials.has(color)) {
      materials.set(color, new THREE.MeshStandardMaterial({
        color: typeof color === "string" ? C[color] : color, roughness: 0.94
      }));
    }
    return materials.get(color);
  };
  // color 는 색 값이거나 역할 이름("shirt", "skin" ...)
  function oval(parent, color, x, y, z, w, h, d, tilt = 0) {
    const mesh = new THREE.Mesh(geometry, mat(color));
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
  coat("shirt", 0, .66, 0, .30, .32, .22);
  if (bottom === "skirt") coat("pants", 0, .41, 0, .315, .15, .245);
  else if (student || top === "overall") coat("pants", 0, .43, 0, .26, .11, .18);
  for (const s of [-1, 1]) {
    const arm = joint(body, s * .286, .82, 0);
    oval(arm, "shirt", 0, -.09, 0, .105, .16, .105, -s * .1);
    oval(arm, "skin", s * .01, -.225, .012, .086, .09, .084);
    if (top === "gym") oval(arm, cream, s * .088, -.09, 0, .022, .13, .034, -s * .1);
    arms.push(arm);

    const leg = joint(rig, s * .136, .40, 0);
    if (bottom === "shorts") {
      oval(leg, "pants", 0, -.075, 0, .112, .105, .108);
      oval(leg, "skin", 0, -.2, 0, .082, .11, .08);
      oval(leg, cream, 0, -.265, 0, .085, .05, .083);
    } else if (bottom === "skirt") {
      oval(leg, "skin", 0, -.12, 0, .09, .14, .088);
      oval(leg, cream, 0, -.235, 0, .086, .085, .084);
    } else {
      oval(leg, "pants", 0, -.10, 0, .108, .15, .105);
      oval(leg, cream, 0, -.22, 0, .086, .10, .084);
      if (top === "gym") oval(leg, cream, s * .098, -.10, 0, .02, .13, .034);
    }
    // 신발: 운동화, 장화, 실내화
    if (shoes === "indoor") {
      oval(leg, cream, 0, -.312, .035, .12, .083, .145);
      oval(leg, "shoe", 0, -.3, .105, .098, .062, .078);
      oval(leg, cream, 0, -.36, .045, .122, .04, .15);
    } else {
      oval(leg, "shoe", 0, -.312, .035, .12, .083, .145);
      if (shoes === "boots") {
        oval(leg, "shoe", 0, -.245, .004, .103, .1, .102);
        oval(leg, "shoeD", 0, -.36, .045, .124, .042, .152);
      } else oval(leg, cream, 0, -.36, .045, .122, .04, .15);
    }
    legs.push(leg);

    if (bagType === "backpack") coat("bag", s * .178, .744, .174, .036, .164, .034, s * .13);
    if (student && top !== "hoodie") coat(cream, s * .052, .882, .154, .078, .05, .04, s * .25);
    if (top === "hoodie") coat(cream, s * .04, .83, .205, .012, .06, .012);
    if (top === "overall") {
      coat("pants", s * .115, .875, .02, .036, .07, .19);
      coat(gold, s * .1, .775, .228, .022, .022, .012);
    }
  }
  // 옷 종류에 따라 달라지는 부분
  if (top === "hoodie") {
    coat("shirt", 0, .945, -.13, .215, .12, .145);
    coat("shirtD", 0, .565, .178, .145, .075, .055);
  } else if (top === "gym") {
    coat(cream, 0, .68, .212, .015, .2, .012);
    coat("shirtD", 0, .47, 0, .285, .05, .21);
  } else if (top === "overall") {
    coat("pants", 0, .665, .16, .17, .15, .07);
  }

  // 얼굴과 머리 장식
  const brows = [];
  const hatOn = headAcc === "cap" || headAcc === "beanie";
  let topY = .34;
  face("skin", 0, 0, 0, .38, .34, .30);
  if (student) {
    topY = .4;
    face("hair", 0, .075, -.066, .385, .315, .278);
    // 앞머리와 윗머리 사이가 비지 않게 정수리 앞쪽을 덮는다(모자를 쓰면 모자가 덮는다)
    if (!hatOn) face("hair", 0, .2, .05, .377, .19, .262);
    for (const s of [-1, 1]) {
      face("skin", s * .363, -.008, .004, .066, .085, .068);
      const b = face("hair", s * .143, .084, .273, .045, .012, .013);
      b.userData.s = s; brows.push(b);
    }
    for (const [x, y, tilt] of [
      [-.208, .17, -.6], [-.077, .193, -.64],
      [.071, .209, -.57], [.213, .17, .46]
    ]) face("hair", x, y, .202, .081, .106, .077, tilt);

    // 머리 모양
    if (hairStyle === "buns") {
      for (const s of [-1, 1]) {
        face("hair", s * .303, .093, -.042, .108, .171, .146, -s * .22);
        face(gold, s * .326, .235, -.101, .104, .088, .106);
        face("hair", s * .363, .316, -.109, .145, .146, .134);
      }
    } else if (hairStyle === "bob") {
      for (const s of [-1, 1]) face("hair", s * .315, -.03, -.05, .115, .27, .19, -s * .08);
      face("hair", 0, -.02, -.2, .33, .28, .14);
    } else if (hairStyle === "pony") {
      for (const s of [-1, 1]) face("hair", s * .318, .06, -.04, .09, .17, .15, -s * .12);
      face(gold, 0, .17, -.33, .075, .06, .06);
      face("hair", 0, -.03, -.39, .105, .25, .1);
    } else if (hairStyle === "long") {
      for (const s of [-1, 1]) face("hair", s * .312, -.1, -.05, .11, .34, .18, -s * .06);
      face("hair", 0, -.13, -.2, .33, .37, .13);
    }
    // 사람만 쓰는 머리 장식
    if (headAcc === "cap") {
      face("acc", 0, .269, -.032, .385, .186, .297);
      face("accD", 0, .24, .182, .342, .041, .192);
      face(gold, 0, .446, -.031, .034, .022, .028);
      face(cream, 0, .25, -.319, .082, .012, .012);
    } else if (headAcc === "beanie") {
      face("acc", 0, .272, -.03, .392, .2, .302);
      face("accD", 0, .19, -.02, .398, .062, .312);
      face(cream, 0, .49, -.03, .065, .065, .065);
    } else if (headAcc === "sunhat") {
      face("acc", 0, .3, -.01, .58, .028, .52);
      face("acc", 0, .37, -.02, .33, .13, .27);
      face("accD", 0, .325, -.02, .338, .032, .278);
      topY = .46;
    } else if (headAcc === "band") {
      face("acc", 0, .075, .035, .398, .338, .034);
      face(gold, .23, .345, .05, .04, .04, .03);
    }
  } else if (id === "bunny") {
    for (const s of [-1, 1]) {
      face("skin", s * .165, .412, 0, .093, .253, .081, -s * .16);
      face(0xf1a4ac, s * .165, .431, .058, .046, .175, .027, -s * .16);
    }
  } else if (id === "bear") {
    for (const s of [-1, 1]) {
      face("skin", s * .302, .249, 0, .132, .132, .083);
      face(0xebba94, s * .302, .249, .061, .075, .074, .03);
    }
    face(0xffdfb1, 0, -.073, .268, .116, .087, .055);
  } else if (id === "frog") {
    topY = .35;
    for (const s of [-1, 1]) {
      face("skin", s * .208, .248, .07, .14, .148, .127);
      face(cream, s * .208, .262, .163, .091, .095, .052);
      if (headAcc === "none" || headAcc === "ribbon") face(0x609963, s * .043, .361, -.043, .037, .085, .03, -s * .69);
    }
  } else {
    face(cream, 0, -.025, .145, .308, .267, .195);
    if (headAcc === "none" || headAcc === "ribbon") {
      for (const s of [-1, 1]) face(gold, s * .044, .314, -.025, .045, .08, .05, -s * .55);
    }
  }
  // 모든 캐릭터가 쓰는 머리 장식: 리본, 왕관, 고깔모자. 종마다 귀와 머리 모양에 맞춰 자리를 잡는다
  if (headAcc === "ribbon") {
    const [rx, ry, rz] = id === "bunny" ? [.19, .355, .076] : id === "bear" ? [.2, .3, .12]
      : id === "frog" ? [.0, .4, -.03] : id === "penguin" ? [.2, .28, .06] : [.2, .345, .09];
    for (const s of [-1, 1]) face("acc", rx + s * .056, ry, rz, .07, .046, .038, s * .42);
    face(gold, rx, ry, rz + .03, .03, .03, .021);
  } else if (headAcc === "crown") {
    const y = topY - .035, z = student ? -.03 : id === "frog" ? -.06 : 0;
    face(gold, 0, y, z, .17, .04, .17);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      face(gold, .13 * Math.sin(a), y + .06, z + .13 * Math.cos(a), .04, .075, .04);
    }
    face("acc", 0, y + .02, z + .165, .03, .03, .02);
  } else if (headAcc === "party") {
    const y = topY - .03, z = student ? -.03 : id === "frog" ? -.06 : 0;
    face("acc", 0, y + .03, z, .125, .075, .125);
    face("accD", 0, y + .1, z, .092, .07, .092);
    face("acc", 0, y + .17, z, .06, .065, .06);
    face(cream, 0, y + .245, z, .042, .042, .042);
  }

  // 눈: 깜빡임과 표정에 맞춰 움직이도록 따로 묶는다
  const frog = id === "frog";
  const eyeY = frog ? .264 : .018;
  const eyeZ = frog ? .211 : id === "penguin" ? .32 : .278;
  const eyesG = joint(head, 0, eyeY, 0);
  const eyes = [], cheeks = [];
  const big = look === "big" ? 1.28 : 1;
  for (const s of [-1, 1]) {
    const x = s * (frog ? .208 : .137);
    const e = oval(eyesG, ink, x, 0, eyeZ, .031 * big, .044 * big, .021);
    const hl = oval(eyesG, 0xffffff, x - .007 * big, .014 * big, eyeZ + .018, .009 * big, .011 * big, .006);
    e.userData.w = .031 * big; e.userData.h = .044 * big; eyes.push({ e, hl });
    if (look === "lash") {
      oval(eyesG, ink, x + s * .03, .034, eyeZ + .002, .017, .006, .006, s * .7);
      oval(eyesG, ink, x + s * .037, .018, eyeZ + .002, .015, .005, .006, s * .35);
    }
    const ck = face(0xef9fa4, s * .208, -.068, id === "penguin" ? .278 : .246,
      .047, .022, .018);
    ck.userData.w = .047; ck.userData.h = .022; cheeks.push(ck);
    if (look === "freckle" && student) {
      for (const [dx, dy] of [[-.03, .012], [0, .026], [.03, .012]]) {
        face(0xc48a68, s * .2 + dx, -.04 + dy, .266 - Math.abs(dx) * .12, .008, .007, .005);
      }
    }
    if (glasses) {
      // 안경: 눈 앞에 뜬 둥근 테(고리)와 귀로 가는 다리. 테는 얼굴 곡면을 따라 바깥쪽이 살짝 뒤로 돈다
      const gz = eyeZ + .034;
      const r = new THREE.Mesh(ringGeo(), mat(ink));
      r.position.set(x, eyeY, gz); r.scale.set(.064, .058, .06); r.rotation.y = s * .3;
      head.add(r);
      const t = face(ink, s * .28, eyeY + .004, gz / 2 - .004, .009, .008, .165);
      t.rotation.y = -s * .5;
    }
  }
  if (glasses) face(ink, 0, eyeY + .008, eyeZ + .05, .082, .008, .008);

  // 입: 작은 점 일곱 개를 줄지어 놓아 표정에 따라 모양을 바꾼다
  const mouth = [];
  const mz = id === "bear" ? .322 : .29;
  if (id === "penguin") {
    face(gold, 0, -.062, .337, .065, .035, .045);
  } else {
    if (id !== "frog") {
      face(student ? "skin" : ink, 0, -.036, id === "bear" ? .324 : .296,
        .031, .024, .023);
    }
    for (let i = -3; i <= 3; i++) {
      const m = face(ink, i * .015, -.092 + i * i * .0013, mz - i * i * .0005,
        .012, .008, .007);
      m.userData.i = i; mouth.push(m);
    }
  }
  // 얼굴 모양을 표정에 맞춘다(입, 눈썹, 볼). 가벼운 모델은 굽기 전에 한 번만 맞춘다
  function shapeFace(f) {
    for (const m of mouth) {
      const i = m.userData.i;
      if (f.o) {
        const a = (i + 3) / 7 * Math.PI * 2;
        m.position.set(.021 * Math.sin(a), -.1 + .019 * Math.cos(a), mz - .001);
      } else {
        m.position.set(i * .015 * f.mw, -.092 + f.my + i * i * f.k, mz - i * i * .0005);
      }
    }
    for (const b of brows) {
      b.position.y = .084 + f.brow;
      b.rotation.z = -b.userData.s * f.bt;
    }
    for (const c of cheeks) c.scale.set(c.userData.w * f.cheek, c.userData.h * f.cheek, .018);
  }
  let mood = FACES[opts.face] ? opts.face : "normal";
  shapeFace(FACES[mood]);

  // 목 장식: 목도리, 나비넥타이
  if (neck === "scarf") {
    coat("neck", 0, .925, .01, .225, .06, .2);
    coat("neck", .1, .81, .18, .05, .11, .035, -.15);
  } else if (neck === "bowtie") {
    for (const s of [-1, 1]) coat("neck", s * .052, .9, .205, .05, .036, .026, s * .3);
    coat(gold, 0, .9, .222, .02, .02, .016);
  }
  if (adult) {
    // 선생님: 책가방 대신 앞섶과 이름표 줄
    coat(cream, 0, .72, .2, .045, .2, .03);
    coat(gold, .12, .74, .2, .04, .028, .02);
    if (id === "teacherW" && bottom !== "skirt") coat("pants", 0, .40, 0, .30, .15, .22);
  }
  // 가방: 책가방은 뒤따라가는 카메라에서 잘 보이는 등 쪽에, 크로스백은 어깨에서 허리로
  if (bagType === "backpack") {
    coat("bag", 0, .69, -.212, .23, .215, .117);
    coat("bag", 0, .75, -.293, .208, .117, .05);
    coat(cream, 0, .606, -.31, .134, .017, .016);
    const auto = badge === "auto";
    if (auto && (id === "bunny" || id === "frog")) {
      for (const s of [-1, 1]) {
        coat(id === "frog" ? 0xcbe9a4 : cream, s * .043, .749, -.341,
          .039, .066, .021, -s * .8);
      }
      if (id === "bunny") coat(gold, 0, .745, -.357, .025, .029, .014);
    } else if (badge === "heart") {
      for (const s of [-1, 1]) coat(0xef7f8f, s * .02, .757, -.343, .028, .042, .018, -s * .55);
      coat(0xef7f8f, 0, .737, -.343, .026, .03, .018);
    } else if (badge !== "none") {
      const flower = auto ? (id === "girl" || id === "bear") : badge === "flower";
      for (let i = 0; i < 5; i++) {
        const t = i * Math.PI * 2 / 5;
        coat(flower ? cream : gold, .04 * Math.sin(t), .75 + .04 * Math.cos(t),
          -.341, flower ? .034 : .025, flower ? .034 : .053, .018, -t);
      }
      if (flower) coat(gold, 0, .75, -.359, .031, .031, .014);
    }
  } else if (bagType === "cross") {
    coat("bag", 0, .7, .2, .028, .3, .03, -.72);
    coat("bag", 0, .7, -.205, .028, .3, .03, .72);
    coat("bag", -.3, .47, .03, .1, .105, .1);
    coat(cream, -.3, .5, .115, .07, .03, .02);
  }
  if (id === "bunny") coat(cream, 0, .427, -.183, .093, .09, .10);

  // 몸통, 팔 둘, 다리 둘, 두 눈을 각각 한 덩어리로 굽는다. 모양·색·재질은 그대로이고 그리는 횟수만 70번쯤에서 7번으로 준다(40판)
  const baked = [];
  if (bakeOn) {
    const liteMat = lite ? new THREE.MeshLambertMaterial({ vertexColors: true })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 });
    materials.set("lite", liteMat);
    const stop = new Set([...arms, ...legs, eyesG]);
    const bake = (group) => {
      const pos = [], nor = [], col = [], idx = [], drop = [];
      const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
      const walk = (obj, m0) => {
        for (const ch of obj.children) {
          if (ch !== group && stop.has(ch)) continue;
          ch.updateMatrix();
          const m = new THREE.Matrix4().multiplyMatrices(m0, ch.matrix);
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
    bake(eyesG);
    bake(body);
  }

  let time = 0, blend = 0;
  // 표정: 평소 기분(mood)을 바탕으로, 행동할 때는 잠깐 다른 표정이 된다. 눈은 몇 초마다 깜빡인다
  let shown = mood, blinkAt = 1.5 + Math.random() * 3, blinkT = 9, lastBk = -1;
  function faceTick(dt, want) {
    blinkAt -= dt;
    if (blinkAt <= 0) { blinkT = 0; blinkAt = 2.4 + Math.random() * 3.2; }
    blinkT += dt;
    const bk = blinkT < .16 ? Math.sin(Math.PI * blinkT / .16) : 0;
    if (want === shown && bk === lastBk) return;
    const f = FACES[want];
    if (want !== shown) { shown = want; if (!bakeOn) shapeFace(f); }
    lastBk = bk;
    const eh = f.eh * (1 - .9 * bk);
    if (bakeOn) { eyesG.scale.set(lite ? f.ew : 1, eh, 1); return; }
    for (const { e, hl } of eyes) {
      e.scale.set(e.userData.w * f.ew, e.userData.h * eh, .021);
      hl.visible = !f.noHl && bk < .5;
    }
  }
  // 행동: jump(점프), wave(손 흔들기), bow(허리 숙여 인사) 는 한 번 하고 끝나고, sit(앉기)은 켜고 끈다
  let act = null, actT = 0, sit = false, sitK = 0;
  const DUR = { jump: .62, wave: 1.9, bow: 1.6 };
  const ease = (t, d, e) => Math.min(1, t / e, (d - t) / e);
  const ROLE = { skin: "skin", shirt: "shirt", pants: "pants", bag: "bag", hair: "hair", shoeColor: "shoe", accColor: "acc", neckColor: "neck" };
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
      faceTick(dt, act === "jump" ? "happy" : act === "wave" || act === "bow" ? "smile" : sit && mood === "normal" ? "smile" : mood);
      body.position.y = by;
      rig.position.y = ry;
    },
    // 행동 시작. sit 은 누를 때마다 앉았다 일어난다. on 을 주면 그 상태로 맞춘다
    act(name, on) {
      if (name === "sit") { sit = on === undefined ? !sit : !!on; return sit; }
      if (!DUR[name]) return false;
      act = name; actT = 0; return true;
    },
    // 평소 표정 바꾸기: normal, smile, happy, surprise, worry
    mood(name) { if (FACES[name]) mood = name; return mood; },
    // 색만 바꾸기: 다시 만들지 않고 재질 색만 바꾼다. key 는 꾸미기 항목 이름(shirt, skin, shoeColor ...)
    recolor(key, color) {
      const role = ROLE[key];
      if (!role || bakeOn) return false;
      const set = (r, c) => { C[r] = c; const m = materials.get(r); if (m) m.color.setHex(c); };
      set(role, color);
      if (role === "shirt") { set("shirtD", shade(color, .78)); if (followShoe) { set("shoe", color); set("shoeD", shade(color, .6)); } }
      if (role === "acc") set("accD", shade(color, .7));
      if (role === "shoe") set("shoeD", shade(color, .6));
      if (role === "skin" && followPants && top !== "overall") set("pants", color);
      return true;
    },
    get sitting() { return sit; },
    get acting() { return act; },
    dispose() {
      if (root.parent) root.parent.remove(root);
      geometry.dispose();
      if (ringG) ringG.dispose();
      for (const g of baked) g.dispose();
      for (const material of materials.values()) material.dispose();
    }
  };
}

window.SchoolAvatars={createSchoolAvatar,avatarNames,avatarDefaults,faceNames};
})();
