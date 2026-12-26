// @ts-nocheck — procedural three.js scene; every model and texture is built in code.
// Loaded with a dynamic import so three.js never reaches any other page's bundle.
import * as T from "three";

// Positions of the seven places on the miniature map: [_, _, x, z]
const PL = [
  [0, 0, -0.15, -3],
  [0, 0, 0.62, -2.05],
  [0, 0, -0.5, -1.2],
  [0, 0, 0.5, -0.35],
  [0, 0, -0.8, 0.5],
  [0, 0, 0.55, 1.35],
  [0, 0, -0.1, 2.85],
];

export type SceneState = {
  screen: "court" | "map" | "battle" | "end" | "ranks";
  hero: number; // 0 Vandiyathevan, 1 Kundavai, 2 Arulmozhi
  turn: number; // carousel position, unbounded
  lost: boolean;
  place: number; // today's place on the map
};
export type BossScene = {
  enter: () => void;
  attack: (special: boolean, kill: boolean) => void;
  strike: () => void;
  destroy: () => void;
};

export function createBossScene(canvas: HTMLCanvasElement, ui: HTMLElement, state: SceneState): BossScene {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let ro;
  const V = (x, y, z) => new T.Vector3(x, y, z),
    P2 = (a) => a.map((p) => new T.Vector2(p[0], p[1]));
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFSoftShadowMap;
  const cv = (w, h, f) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  /* reflections that make brass and lacquer read as real material */
  {
    const e = new T.Scene();
    e.background = new T.Color("#1b0d12");
    const q = (c, i, x, y, z, w, h) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      e.add(m);
    };
    q("#ffc27a", 9, -5, 3, 4, 1.4, 5);
    q("#ffb060", 7, 5, 2, 3, 1, 5);
    q("#ffe2b0", 7, 0, 6, 1, 5, 1.5);
    q("#4fa3b8", 4, 0, 2, -7, 7, 5);
    q("#7a2a1c", 1.5, 0, -5, 0, 9, 9);
    q("#ffd9a0", 5, 3, 1, 6, 0.6, 3);
    var ENV = new T.PMREMGenerator(R).fromScene(e, 0.03).texture;
  }
  const std = (c, r = 0.6, m = 0, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: 0.5, ...x });
  const lac = (c, x = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.28, envMapIntensity: 0.42, ...x });
  const gold = std("#e2a43a", 0.27, 1, { envMapIntensity: 1.25 }),
    dgold = std("#a8742a", 0.42, 1),
    ivory = lac("#f4e6cb"),
    black = lac("#1a1012"),
    red = lac("#b3221b"),
    gem = lac("#c3123a", { emissive: "#40000c" });
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p && p.add(o);
    return o;
  };
  const lathe = (a, m, s = 40, p, y = 0) => mesh(new T.LatheGeometry(P2(a), s), m, 0, y, 0, p);
  const tube = (a, r, m, p, s = 24) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(a.map((q) => V(...q))), s, r, 10), m, 0, 0, 0, p);
  const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1) => {
    const o = mesh(new T.SphereGeometry(r, 28, 20), m, x, y, z, p);
    o.scale.set(sx, sy, sz);
    return o;
  };
  const ring = (r, t, m, y, p, sz = 1, tilt = 0) => {
    const o = mesh(new T.TorusGeometry(r, t, 10, 44), m, 0, y, 0, p);
    o.rotation.x = Math.PI / 2 + tilt;
    o.scale.y = sz;
    return o;
  };
  const glowT = cv(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(255,205,120,.55)");
    g.addColorStop(1, "rgba(255,150,50,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const glow = (s, x, y, z, p, o = 0.8, c = "#ffb45a") => {
    const g = new T.Sprite(
      new T.SpriteMaterial({ map: glowT, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: o, fog: false }),
    );
    g.scale.setScalar(s);
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };
  const flameM = new T.MeshBasicMaterial({ color: new T.Color("#ffd27a").multiplyScalar(2.2), fog: false });

  /* hall */
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  scene.environment = ENV;
  scene.background = new T.Color("#170A12");
  scene.fog = new T.Fog("#2a1016", 9, 30);
  const hall = new T.Group();
  root.add(hall);
  const stoneT = cv(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = (150 + Math.random() * 105) | 0;
      c.fillStyle = `rgba(${v},${v - 8},${v - 16},.35)`;
      c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  });
  stoneT.wrapS = stoneT.wrapT = 1000;
  const stone = std("#8a6f5e", 0.7, 0, { map: stoneT, envMapIntensity: 0.28 }),
    stone2 = std("#5e3630", 0.75, 0, { map: stoneT, envMapIntensity: 0.22 });
  const ZS = [3.4, 0.6, -2.2, -5, -7.8, -10.6],
    PX = 2.35,
    H = 5.2;
  const inst = (g, m) => {
    const o = new T.InstancedMesh(g, m, ZS.length * 2),
      q = new T.Matrix4();
    let i = 0;
    for (const z of ZS) for (const x of [-PX, PX]) o.setMatrixAt(i++, q.makeTranslation(x, 0, z));
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    hall.add(o);
  };
  const box = (w, h, y) => {
    const g = new T.BoxGeometry(w, h, w);
    g.translate(0, y, 0);
    return g;
  };
  const lg = (a, s) => {
    const g = new T.LatheGeometry(P2(a), s);
    if (s < 20) {
      g.rotateY(Math.PI / s);
      const n = g.toNonIndexed();
      n.computeVertexNormals();
      return n;
    }
    return g;
  };
  inst(box(0.86, 0.24, 0.12), stone);
  inst(box(0.7, 0.62, 0.55), stone);
  inst(
    lg(
      [
        [0.33, 0.86],
        [0.36, 0.92],
        [0.33, 1],
        [0.27, 1.06],
        [0.27, 2],
        [0.31, 2.06],
        [0.31, 2.14],
        [0.26, 2.2],
      ],
      8,
    ),
    stone,
  );
  inst(
    lg(
      [
        [0.25, 2.2],
        [0.24, 3.2],
        [0.27, 3.3],
      ],
      16,
    ),
    stone,
  );
  inst(
    lg(
      [
        [0.24, 3.3],
        [0.38, 3.42],
        [0.42, 3.5],
        [0.3, 3.6],
        [0.24, 3.68],
        [0.36, 3.86],
        [0.44, 3.94],
        [0.4, 4],
      ],
      32,
    ),
    stone,
  );
  inst(box(0.92, 0.12, 4.06), stone);
  inst(box(0.6, 0.3, 4.27), stone);
  for (const y of [0.9, 2.1, 3.26, 3.66]) {
    const g = new T.TorusGeometry(y > 3.6 ? 0.27 : y > 3 ? 0.275 : 0.325, 0.032, 8, 32);
    g.rotateX(Math.PI / 2);
    g.translate(0, y, 0);
    inst(g, gold);
  }
  /* carved medallion on each pillar base, facing the nave */
  {
    const g = new T.TorusGeometry(0.17, 0.022, 8, 28);
    g.translate(0, 0.56, 0.36);
    inst(g, gold);
    const h = new T.SphereGeometry(0.07, 14, 10);
    h.scale(1, 1, 0.4);
    h.translate(0, 0.56, 0.36);
    inst(h, gold);
  }
  /* cusped arches across the nave */
  const cusp = (w, h, b) => {
    const p = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI - (i / n) * Math.PI;
      p.push([Math.cos(a) * w, b + Math.sin(a) * h]);
    }
    return p;
  };
  const arcPts = (w, h, b) => {
    const c = cusp(w, h, b),
      o = [];
    for (let i = 0; i < c.length - 1; i++) {
      const [a, d] = [c[i], c[i + 1]],
        mx = (a[0] + d[0]) / 2,
        my = (a[1] + d[1]) / 2,
        l = Math.hypot(mx, my - b) || 1;
      for (let t = 0; t < 8; t++) {
        const u = t / 8,
          k = Math.sin(u * Math.PI) * 0.17;
        o.push([a[0] + (d[0] - a[0]) * u + (mx / l) * k, a[1] + (d[1] - a[1]) * u + ((my - b) / l) * k]);
      }
    }
    o.push(c[c.length - 1]);
    return o;
  };
  {
    const pts = arcPts(1.86, 1.0, 3.75),
      s = new T.Shape();
    s.moveTo(-2.9, 4.0);
    s.lineTo(-2.9, 6.2);
    s.lineTo(2.9, 6.2);
    s.lineTo(2.9, 4.0);
    s.lineTo(1.9, 4.0);
    [...pts].reverse().forEach((p) => s.lineTo(p[0], Math.max(p[1], 3.75)));
    s.lineTo(-1.9, 4.0);
    const g = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }),
      tg = new T.TubeGeometry(
        new T.CatmullRomCurve3(
          pts.map((p) => V(p[0], p[1], 0)),
          false,
          "catmullrom",
          0.1,
        ),
        120,
        0.035,
        8,
      );
    stone2.map = stoneT;
    for (const z of ZS) {
      const a = mesh(g, stone2, 0, 0, z - 0.15, hall);
      a.castShadow = false;
      mesh(tg, gold, 0, 0, z + 0.2, hall).castShadow = false;
      ball(0.13, gold, 0, 5.05, z + 0.2, hall, 1, 1.5, 0.6);
    }
  }
  /* side walls with painted niches */
  const wallT = cv(256, 512, (c, w, h) => {
    c.fillStyle = "#6b1a1c";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#511014";
    c.beginPath();
    c.moveTo(48, h);
    c.lineTo(48, 220);
    c.quadraticCurveTo(52, 130, 128, 96);
    c.quadraticCurveTo(204, 130, 208, 220);
    c.lineTo(208, h);
    c.fill();
    c.strokeStyle = "#d39a3c";
    c.lineWidth = 6;
    c.stroke();
    c.lineWidth = 3;
    for (let y = 20; y < 70; y += 22) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
    for (let x = 8; x < w; x += 30) {
      c.fillStyle = "#d39a3c";
      c.beginPath();
      c.arc(x + 7, 55 - 22, 6, 0, 7);
      c.fill();
    }
    c.translate(128, 300);
    c.fillStyle = "#d39a3c";
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6);
      c.beginPath();
      c.ellipse(0, -34, 8, 20, 0, 0, 7);
      c.fill();
    }
    c.fillStyle = "#8e2a22";
    c.beginPath();
    c.arc(0, 0, 14, 0, 7);
    c.fill();
  });
  wallT.wrapS = 1000;
  wallT.repeat.set(6, 1);
  const wallM = std("#fff", 0.8, 0, { map: wallT, envMapIntensity: 0.3 });
  for (const s of [-1, 1]) {
    const w = mesh(new T.PlaneGeometry(16.8, 5.4), wallM, s * 3.6, 2.7, -3.6, hall);
    w.rotation.y = (-s * Math.PI) / 2;
  }
  /* open end: dusk sky and temple towers */
  const sky = cv(512, 768, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#0c3a4a");
    g.addColorStop(0.4, "#2f7a83");
    g.addColorStop(0.66, "#e59a62");
    g.addColorStop(0.8, "#f4b970");
    g.addColorStop(1, "#c4543a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#fff3d2";
    c.beginPath();
    c.arc(256, 300, 46, 0, 7);
    c.fill();
    const tw = (x, b, W, H, col) => {
      c.fillStyle = col;
      const n = 9;
      for (let i = 0; i < n; i++) {
        const k = 1 - (i / n) * 0.8,
          ww = W * k,
          hh = H / n;
        c.fillRect(x - ww / 2, b - (i + 1) * hh, ww, hh + 1);
        for (let j = -3; j <= 3; j++) {
          c.beginPath();
          c.arc(x + (j * ww) / 7, b - (i + 1) * hh, ww / 16, 0, 7);
          c.fill();
        }
      }
      c.beginPath();
      c.arc(x, b - H - 6, W * 0.11, 0, 7);
      c.fill();
      c.fillRect(x - 2, b - H - W * 0.3, 4, W * 0.25);
    };
    tw(110, 640, 120, 190, "#7a5160");
    tw(400, 640, 130, 220, "#7a5160");
    tw(256, 680, 210, 360, "#3d2536");
    c.fillStyle = "#2a1626";
    c.fillRect(0, 672, w, 100);
  });
  const skyM = mesh(new T.PlaneGeometry(9, 10), new T.MeshBasicMaterial({ map: sky, fog: false, color: "#d8d0cc" }), 0, 3.4, -15, hall);
  skyM.castShadow = false;
  /* hanging lamps */
  const lampG = new T.Group();
  [
    [0, -0.18],
    [0.12, -0.16],
    [0.3, -0.04],
    [0.34, 0.03],
    [0.3, 0.05],
    [0.06, 0.04],
    [0.04, 0.2],
    [0.09, 0.25],
    [0.03, 0.32],
    [0.02, 0.4],
  ].reduce((a, b) => (a.push(b), a), []);
  const lampPts = [
    [0, -0.2],
    [0.05, -0.17],
    [0.1, -0.13],
    [0.28, -0.04],
    [0.34, 0.03],
    [0.31, 0.05],
    [0.06, 0.04],
    [0.04, 0.2],
    [0.1, 0.26],
    [0.03, 0.33],
    [0.02, 0.42],
  ];
  const flames = [],
    glows = [];
  const lamp = (x, y, z, s, p) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    lathe(lampPts, gold, 32, g);
    mesh(new T.CylinderGeometry(0.012, 0.012, 3, 6), dgold, 0, 1.9, 0, g);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283,
        f = mesh(new T.ConeGeometry(0.032, 0.15, 8), flameM, Math.cos(a) * 0.27, 0.13, Math.sin(a) * 0.27, g);
      f.castShadow = false;
      flames.push(f);
    }
    glows.push(glow(1.9, 0, 0.14, 0, g, 0.75));
    p.add(g);
    return g;
  };
  for (const z of [2, -0.8, -3.6, -6.4, -9.2]) for (const s of [-1, 1]) lamp(s * 1.75, 3.35, z, 0.8, hall);
  /* floor: polished granite with an ivory kolam and live reflection */
  const kol = cv(1024, 1024, (c, w) => {
    c.fillStyle = "#46262a";
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${(120 + Math.random() * 80) | 0},70,66,.13)`;
      c.fillRect(Math.random() * w, Math.random() * w, 2, 2);
    }
    c.strokeStyle = "#22100f";
    c.lineWidth = 4;
    for (let i = 0; i <= 8; i++) {
      c.beginPath();
      c.moveTo(i * 128, 0);
      c.lineTo(i * 128, w);
      c.moveTo(0, i * 128);
      c.lineTo(w, i * 128);
      c.stroke();
    }
    c.translate(w / 2, w / 2);
    c.strokeStyle = "#ecd2a2";
    c.lineWidth = 7;
    for (const [n, r, e] of [
      [8, 130, 64],
      [16, 270, 58],
      [24, 400, 48],
    ])
      for (let i = 0; i < n; i++) {
        c.save();
        c.rotate((i / n) * 6.283);
        c.beginPath();
        c.ellipse(0, -r, e * 0.55, e, 0, 0, 7);
        c.stroke();
        c.fillStyle = "#d8963a";
        c.beginPath();
        c.arc(0, -r, 9, 0, 7);
        c.fill();
        c.restore();
      }
    for (const r of [62, 200, 335, 455]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.stroke();
    }
  });
  const RT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }),
    fu = { tR: { value: RT.texture }, rs: { value: new T.Vector2(1, 1) }, rk: { value: 0.5 } };
  const fMat = std("#fff", 0.42, 0, { map: kol, envMapIntensity: 0.25 });
  kol.wrapS = kol.wrapT = 1000;
  fMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, fu);
    s.fragmentShader =
      "uniform sampler2D tR;uniform vec2 rs;uniform float rk;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `vec2 ru=gl_FragCoord.xy/rs;vec3 rc=texture2D(tR,ru).rgb*.3;for(int i=1;i<4;i++){float o=float(i)*.0035;rc+=(texture2D(tR,ru+vec2(o*.6,o)).rgb+texture2D(tR,ru-vec2(o*.6,o)).rgb)*.115;}
outgoingLight+=min(rc,vec3(3.))*rk;\n#include <opaque_fragment>`,
      );
  };
  const fg = new T.PlaneGeometry(7.2, 21.6);
  {
    const u = fg.attributes.uv,
      p = fg.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 4.4 + 0.5, (p.getY(i) - 3.6) / 4.4 + 0.5);
  }
  const floor = mesh(fg, fMat, 0, 0, -3.6);
  floor.rotation.x = -Math.PI / 2;
  floor.castShadow = false;
  scene.add(floor);
  /* lights */
  root.add(new T.HemisphereLight("#ffd9b0", "#2a0c14", 0.28));
  const key = new T.SpotLight("#ffe0b8", 150, 24, 0.42, 0.85, 1.7);
  key.position.set(-1.7, 5.0, 5.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  root.add(key, key.target);
  const rim = new T.DirectionalLight("#6fc3d6", 0.75);
  rim.position.set(2.5, 5, -9);
  root.add(rim);
  const w1 = new T.PointLight("#ff9c4a", 16, 9, 1.7);
  w1.position.set(0, 3.2, -1.4);
  const w2 = new T.PointLight("#ff8a3a", 26, 11, 1.7);
  w2.position.set(0, 3.4, -7);
  root.add(w1, w2);

  /* painted wooden dolls */
  const cloth = (a, b, motif) =>
    cv(1024, 512, (c, w, h) => {
      c.fillStyle = a;
      c.fillRect(0, 0, w, h);
      c.fillStyle = motif;
      for (let y = 40; y < 330; y += 58)
        for (let x = (((y / 58) | 0) % 2) * 32; x < w; x += 64) {
          c.beginPath();
          c.ellipse(x, y, 5, 9, 0, 0, 7);
          c.fill();
          c.beginPath();
          c.ellipse(x, y, 11, 3, 0, 0, 7);
          c.fill();
        }
      c.fillStyle = b;
      c.fillRect(0, 372, w, 140);
      c.fillStyle = "#eab64f";
      c.fillRect(0, 372, w, 8);
      c.fillRect(0, 490, w, 14);
      c.fillRect(0, 440, w, 7);
      for (let x = 0; x < w; x += 32) {
        c.beginPath();
        c.moveTo(x, 372);
        c.lineTo(x + 16, 336);
        c.lineTo(x + 32, 372);
        c.fill();
        c.beginPath();
        c.arc(x + 16, 411, 10, 0, 7);
        c.fill();
        c.beginPath();
        c.arc(x + 16, 468, 7, 0, 7);
        c.fill();
      }
    });
  const face = (skin, f) =>
    cv(1024, 512, (c, w, h) => {
      c.fillStyle = "#160d0f";
      c.fillRect(0, 0, w, h);
      const X = 256;
      c.fillStyle = skin;
      c.beginPath();
      c.moveTo(X - 150, 512);
      c.lineTo(X - 138, 215);
      c.quadraticCurveTo(X - 120, 150, X, 140);
      c.quadraticCurveTo(X + 120, 150, X + 138, 215);
      c.lineTo(X + 150, 512);
      c.fill();
      const blush = (x) => {
        const g = c.createRadialGradient(x, 318, 2, x, 318, 34);
        g.addColorStop(0, "rgba(200,60,40,.35)");
        g.addColorStop(1, "rgba(200,60,40,0)");
        c.fillStyle = g;
        c.fillRect(x - 40, 278, 80, 80);
      };
      blush(X - 74);
      blush(X + 74);
      for (const s of [-1, 1]) {
        const x = X + s * 52;
        c.fillStyle = "#fffaf0";
        c.beginPath();
        c.moveTo(x - 32, 262);
        c.quadraticCurveTo(x, 232, x + 32, 260);
        c.quadraticCurveTo(x, 286, x - 32, 262);
        c.fill();
        c.fillStyle = "#1c0e0c";
        c.beginPath();
        c.arc(x, 259, 14, 0, 7);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(x + 5, 253, 4.5, 0, 7);
        c.fill();
        c.strokeStyle = "#1c0e0c";
        c.lineCap = "round";
        c.lineWidth = 6.5;
        c.beginPath();
        c.moveTo(x - 34 * s, 265);
        c.quadraticCurveTo(x, 228, x + 36 * s, 258);
        c.lineTo(x + 48 * s, 250);
        c.stroke();
        c.lineWidth = f.f ? 6 : 9;
        c.beginPath();
        c.moveTo(x - 28 * s, 222);
        c.quadraticCurveTo(x + 4 * s, f.f ? 196 : 200, x + 42 * s, 220);
        c.stroke();
      }
      c.strokeStyle = "rgba(90,35,20,.55)";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(X - 13, 303);
      c.quadraticCurveTo(X, 313, X + 13, 303);
      c.stroke();
      c.fillStyle = "#a8201f";
      c.beginPath();
      c.moveTo(X - 27, 340);
      c.quadraticCurveTo(X - 9, 327, X, 334);
      c.quadraticCurveTo(X + 9, 327, X + 27, 340);
      c.quadraticCurveTo(X, 364, X - 27, 340);
      c.fill();
      c.strokeStyle = "#6d0f12";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(X - 27, 340);
      c.quadraticCurveTo(X, 346, X + 27, 340);
      c.stroke();
      if (!f.f) {
        c.strokeStyle = "#1c0e0c";
        for (const s of [-1, 1]) {
          c.lineWidth = 11;
          c.beginPath();
          c.moveTo(X + s * 2, 322);
          c.quadraticCurveTo(X + s * 34, 318, X + s * 50, 330);
          c.stroke();
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(X + s * 50, 330);
          c.quadraticCurveTo(X + s * 66, 332, X + s * 64, f.curl);
          c.stroke();
        }
      }
      c.fillStyle = "#c3161c";
      c.beginPath();
      f.f ? c.arc(X, 212, 9, 0, 7) : c.ellipse(X, 206, 5, 20, 0, 0, 7);
      c.fill();
      if (!f.f) {
        c.strokeStyle = "#f3cf7a";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(X - 13, 186);
        c.quadraticCurveTo(X - 12, 226, X, 228);
        c.quadraticCurveTo(X + 12, 226, X + 13, 186);
        c.stroke();
      }
    });
  const doll = (k) => {
    const g = new T.Group(),
      up = new T.Group(),
      f = k === 1,
      skin = ["#b5703f", "#cf8d58", "#c07c49"][k],
      sk = lac(skin);
    const cl = cloth(
      ...[
        ["#1c6b52", "#b3221b", "#eab64f"],
        ["#7a1450", "#0f6a72", "#f0c86a"],
        ["#f0e2c2", "#7d1420", "#c98f35"],
      ][k],
    );
    /* skirt or dhoti, pleated */
    const lp = f
      ? [
          [0.52, 0.02],
          [0.54, 0.05],
          [0.5, 0.2],
          [0.43, 0.45],
          [0.35, 0.7],
          [0.27, 0.9],
          [0.23, 1],
        ]
      : [
          [0.4, 0.08],
          [0.42, 0.11],
          [0.4, 0.3],
          [0.37, 0.55],
          [0.33, 0.8],
          [0.27, 0.96],
          [0.25, 1],
        ];
    const pg = new T.LatheGeometry(P2(lp), 96);
    {
      const p = pg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          a = Math.atan2(x, z),
          q = 1 + 0.045 * Math.sin(a * 18) * (1 - y);
        p.setX(i, x * q);
        p.setZ(i, z * q * 0.86);
      }
      pg.computeVertexNormals();
    }
    mesh(pg, lac("#fff", { map: cl, roughness: 0.6, clearcoat: 0.35, side: 2 }), 0, 0, 0, g);
    for (const s of [-1, 1]) {
      ball(0.12, sk, s * 0.15, 0.07, 0.3, g, 0.85, 0.55, 1.5);
    }
    /* front fall of cloth and belt */
    const fall = mesh(new T.BoxGeometry(0.17, 0.62, 0.03), lac(f ? "#0f6a72" : "#b3221b"), 0, 0.66, f ? 0.37 : 0.335, g);
    fall.rotation.x = f ? -0.2 : -0.09;
    mesh(new T.BoxGeometry(0.17, 0.05, 0.035), gold, 0, -0.29, 0.002, fall);
    mesh(new T.BoxGeometry(0.03, 0.56, 0.034), gold, 0, 0.02, 0.002, fall);
    ring(0.255, 0.035, gold, 1, g, 0.86);
    ring(0.27, 0.022, gold, 0.94, g, 0.86);
    ball(0.055, gem, 0, 1, 0.235, g, 1, 1, 0.6);
    /* torso */
    g.add(up);
    const tor = lathe(
      f
        ? [
            [0.22, 0.98],
            [0.2, 1.08],
            [0.24, 1.2],
            [0.29, 1.33],
            [0.27, 1.44],
            [0.15, 1.52],
            [0.085, 1.55],
            [0.08, 1.68],
          ]
        : [
            [0.24, 0.98],
            [0.235, 1.08],
            [0.29, 1.24],
            [0.34, 1.38],
            [0.3, 1.48],
            [0.16, 1.55],
            [0.1, 1.58],
            [0.095, 1.7],
          ],
      f ? lac("#0f6a72") : sk,
      44,
      up,
    );
    tor.scale.z = 0.74;
    if (f) {
      const nk = lathe(
        [
          [0.24, 1.462],
          [0.16, 1.522],
          [0.088, 1.555],
          [0.083, 1.7],
        ],
        sk,
        40,
        up,
      );
      nk.scale.set(1.01, 1, 0.76);
    }
    for (const [r, y, t] of f
      ? [
          [0.13, 1.55, 0.02],
          [0.19, 1.49, 0.024],
        ]
      : [
          [0.14, 1.575, 0.022],
          [0.21, 1.52, 0.028],
        ])
      ring(r, t, gold, y, up, 0.8, 0.22);
    /* long pendant chain */
    tube(
      [
        [-0.17, 1.5, 0.13],
        [-0.12, 1.32, 0.24],
        [0, 1.2, 0.27],
        [0.12, 1.32, 0.24],
        [0.17, 1.5, 0.13],
      ],
      0.014,
      gold,
      up,
    );
    ball(0.045, gem, 0, 1.2, 0.275, up, 1, 1.2, 0.6);
    if (f) {
      /* sari drape */ tube(
        [
          [0.24, 1.02, 0.12],
          [0.1, 1.2, 0.24],
          [-0.1, 1.38, 0.24],
          [-0.24, 1.49, 0.06],
          [-0.24, 1.42, -0.16],
        ],
        0.055,
        lac("#a81c5e"),
        up,
        40,
      );
    } else
      tube(
        [
          [0.3, 1.45, 0.1],
          [0.12, 1.28, 0.27],
          [-0.08, 1.12, 0.26],
          [-0.25, 1.02, 0.1],
        ],
        0.03,
        lac(k ? "#7d1420" : "#eab64f"),
        up,
        40,
      );
    /* cape */
    if (!f) {
      const c = mesh(
        new T.LatheGeometry(
          P2([
            [0.58, 0.14],
            [0.5, 0.5],
            [0.42, 0.95],
            [0.37, 1.3],
            [0.3, 1.5],
          ]),
          40,
          Math.PI - 1.05,
          2.1,
        ),
        lac(k ? "#7d1420" : "#b3221b", { side: 2, map: null, roughness: 0.6, clearcoat: 0.3 }),
        0,
        0,
        0,
        up,
      );
      c.scale.z = 0.8;
      const b = mesh(
        new T.LatheGeometry(
          P2([
            [0.595, 0.14],
            [0.575, 0.24],
          ]),
          40,
          Math.PI - 1.05,
          2.1,
        ),
        dgold,
        0,
        0,
        0,
        up,
      );
      b.scale.z = 0.8;
      for (const s of [-1, 1]) ball(0.085, gold, s * 0.27, 1.48, 0.02, up, 1, 0.8, 1);
    }
    /* head */
    const hd = new T.Group();
    hd.position.y = 1.7;
    up.add(hd);
    ball(0.27, lac("#fff", { map: face(skin, { f, curl: k ? 300 : 290 }), roughness: 0.5, clearcoat: 0.6 }), 0, 0.2, 0, hd, 0.95, 1.06, 0.97);
    ball(0.028, sk, 0, 0.165, 0.262, hd, 0.9, 1.4, 1);
    for (const s of [-1, 1]) {
      ball(0.05, sk, s * 0.255, 0.17, 0, hd, 0.6, 1.2, 1);
      ball(0.035, gold, s * 0.275, 0.09, 0.01, hd);
      ball(0.022, gem, s * 0.278, 0.045, 0.01, hd);
    }
    if (k === 0) {
      for (let i = 0; i < 4; i++) {
        const t = ring(0.255 - i * 0.035, 0.062, i % 2 ? gold : red, 0.33 + i * 0.065, hd, 1, 0.08 * (i % 2 ? 1 : -1));
        t.scale.set(1, 1, 1.1);
      }
      ball(0.15, red, 0, 0.56, 0, hd, 1, 0.75, 1);
      ball(0.055, gem, 0, 0.38, 0.3, hd);
      const pl = tube(
        [
          [0, 0.42, 0.28],
          [0.02, 0.65, 0.25],
          [0.05, 0.84, 0.12],
          [0.1, 0.92, -0.04],
        ],
        0.018,
        ivory,
        hd,
      );
      for (let i = 0; i < 11; i++) {
        const u = i / 10,
          q = pl.geometry.parameters.path.getPoint(0.3 + u * 0.7),
          b = ball(0.035 + 0.025 * Math.sin(u * 3), i > 8 ? lac("#14606e") : ivory, q.x, q.y, q.z, hd, 0.35, 1, 1);
        b.rotation.x = -u * 1.4;
      }
      ball(0.17, black, 0, 0.08, -0.16, hd, 1.25, 1.2, 0.7);
    }
    if (k === 1) {
      ball(0.2, black, 0.0, 0.2, -0.24, hd, 1, 1, 0.9);
      ball(0.13, black, 0, 0.5, -0.1, hd, 1.1, 0.9, 1);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.283;
        ball(0.026, ivory, Math.cos(a) * 0.14, 0.45 + Math.sin(a) * 0.02, -0.1 + Math.sin(a) * 0.14, hd);
      }
      tube(
        [
          [-0.24, 0.33, 0.09],
          [-0.14, 0.42, 0.2],
          [0, 0.45, 0.24],
          [0.14, 0.42, 0.2],
          [0.24, 0.33, 0.09],
        ],
        0.022,
        gold,
        hd,
      );
      ball(0.035, gem, 0, 0.375, 0.262, hd, 1, 1.3, 0.6);
      ball(0.022, gold, 0, 0.43, 0.25, hd);
      tube(
        [
          [0, 0.2, -0.36],
          [0, -0.1, -0.33],
          [0, -0.45, -0.3],
          [0, -0.75, -0.33],
        ],
        0.055,
        black,
        hd,
      );
      for (let i = 0; i < 4; i++) {
        const r = ring(0.058, 0.016, gold, -0.1 - i * 0.18, hd);
        r.position.z = -0.325;
      }
    }
    if (k === 2) {
      lathe(
        [
          [0.265, 0],
          [0.3, 0.02],
          [0.3, 0.08],
          [0.26, 0.1],
          [0.25, 0.2],
          [0.265, 0.23],
          [0.22, 0.27],
          [0.2, 0.38],
          [0.21, 0.41],
          [0.15, 0.46],
          [0.1, 0.54],
          [0.12, 0.57],
          [0.05, 0.62],
          [0.03, 0.7],
          [0, 0.74],
        ],
        gold,
        44,
        hd,
        0.32,
      );
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        ball(0.026, i % 2 ? gem : lac("#0f7a58"), Math.sin(a) * 0.302, 0.37, Math.cos(a) * 0.302, hd);
      }
      const pk = mesh(new T.ConeGeometry(0.09, 0.22, 4), gold, 0, 0.5, 0.25, hd);
      pk.scale.z = 0.35;
      ball(0.035, gem, 0, 0.48, 0.29, hd);
      ball(0.17, black, 0, 0.06, -0.16, hd, 1.2, 1.1, 0.7);
    }
    /* arms */
    const arm = (s, pts) => {
      const a = new T.Group();
      a.position.set(s * (f ? 0.27 : 0.32), 1.42, 0);
      tube([[0, 0, 0], ...pts], f ? 0.052 : 0.066, sk, a);
      const e = pts[pts.length - 1],
        m = pts[0];
      ball(f ? 0.07 : 0.09, f ? lac("#0f6a72") : sk, 0, 0, 0, a);
      ball(0.068, sk, ...e, a, 1, 1.1, 0.9);
      const am = ring(f ? 0.066 : 0.082, 0.02, gold, 0, a);
      am.position.set(m[0] * 0.7, m[1] * 0.7, m[2] * 0.7);
      for (const q of [0.72, 0.8]) {
        const b = ring(f ? 0.062 : 0.074, 0.014, gold, 0, a);
        const p = pts[pts.length - 2];
        b.position.set(p[0] + (e[0] - p[0]) * q, p[1] + (e[1] - p[1]) * q, p[2] + (e[2] - p[2]) * q);
        b.lookAt(a.localToWorld(V(...e)));
      }
      up.add(a);
      return a;
    };
    const rA = arm(
        -1,
        f
          ? [
              [-0.1, -0.2, 0.04],
              [-0.08, -0.28, 0.2],
              [0.02, -0.16, 0.33],
            ]
          : [
              [-0.13, -0.2, 0.02],
              [-0.17, -0.36, 0.14],
              [-0.15, -0.33, 0.32],
            ],
      ),
      lA = arm(
        1,
        f
          ? [
              [0.09, -0.22, 0.02],
              [0.1, -0.42, 0.1],
              [0.06, -0.56, 0.2],
            ]
          : [
              [0.11, -0.22, 0.02],
              [0.12, -0.42, 0.06],
              [-0.02, -0.46, 0.2],
            ],
      );
    if (k === 0) {
      const s = new T.Group();
      s.position.set(-0.15, -0.33, 0.34);
      mesh(new T.CylinderGeometry(0.018, 0.022, 2.2, 12), lac("#5a1d14"), 0, 0.15, 0, s);
      const b = mesh(new T.OctahedronGeometry(0.12), std("#e8eef0", 0.38, 0.55, { envMapIntensity: 1.3 }), 0, 1.42, 0, s);
      b.scale.set(0.7, 1.9, 0.25);
      ring(0.035, 0.018, gold, 1.2, s);
      ball(0.06, red, 0, 1.13, 0, s, 1, 1.4, 1);
      rA.add(s);
    }
    if (k === 1) {
      const s = new T.Group();
      s.position.set(0.02, -0.05, 0.36);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 8; i++) {
          const p = ball(0.06, lac(j ? "#f7b6c4" : "#e0527c"), 0, 0, 0, s, 0.5, 1.5, 0.3);
          p.rotation.set(0.75 - j * 0.4, 0, 0);
          const h = new T.Group();
          h.rotation.y = (i / 8) * 6.283 + j * 0.4;
          p.position.set(0, 0.05, 0.07 - j * 0.03);
          h.add(p);
          s.add(h);
        }
      ball(0.035, gold, 0, 0.07, 0, s);
      mesh(new T.CylinderGeometry(0.01, 0.01, 0.3, 6), lac("#1c6b3a"), 0, -0.13, 0, s);
      rA.add(s);
    }
    if (k === 2) {
      const s = new T.Group();
      s.position.set(-0.15, -0.31, 0.34);
      s.rotation.set(0.35, 0, 0.12);
      const sh = new T.Shape();
      sh.moveTo(-0.035, 0);
      sh.lineTo(0.035, 0);
      sh.quadraticCurveTo(0.06, 0.6, 0.02, 1.0);
      sh.lineTo(-0.03, 0.9);
      sh.quadraticCurveTo(-0.02, 0.5, -0.035, 0);
      mesh(
        new T.ExtrudeGeometry(sh, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006 }),
        std("#e8eef0", 0.38, 0.55, { envMapIntensity: 1.3 }),
        0,
        0.1,
        0,
        s,
      );
      mesh(new T.CylinderGeometry(0.025, 0.025, 0.2, 12), red, 0, 0, 0, s);
      const q = ring(0.08, 0.018, gold, 0.1, s);
      q.scale.y = 0.5;
      ball(0.04, gold, 0, -0.11, 0, s);
      rA.add(s);
    }
    g.userData = { up, hd, rA, lA };
    return g;
  };
  const lotusBase = (r, h, p) => {
    const g = new T.Group();
    lathe(
      [
        [0, 0],
        [r * 1.12, 0],
        [r * 1.14, h * 0.18],
        [r * 0.98, h * 0.3],
        [r * 0.9, h * 0.6],
        [r * 1.02, h * 0.8],
        [r * 1.02, h],
        [0, h],
      ],
      stone,
      48,
      g,
    );
    ring(r * 1.03, 0.022, gold, h * 0.9, g);
    ring(r * 1.12, 0.02, gold, h * 0.12, g);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * 6.283,
        b = ball(0.1, red, Math.sin(a) * r * 0.96, h * 0.46, Math.cos(a) * r * 0.96, g, 0.85, h * 3.0, 0.45);
      b.rotation.y = a;
    }
    p && p.add(g);
    return g;
  };
  const heroes = [0, 1, 2].map(doll);
  const court = new T.Group();
  root.add(court);
  heroes.forEach((h) => court.add(h));
  const bases = heroes.map(() => lotusBase(0.6, 0.3, court));
  /* podium */
  const pod = new T.Group();
  root.add(pod);
  [
    [0, 1.0, 0],
    [-0.82, 0.72, 1],
    [0.82, 0.5, 2],
  ].forEach(([x, h], i) => {
    const b = mesh(new T.CylinderGeometry(0.42, 0.46, h, 8), i ? stone : std("#8c1f22", 0.4, 0, { envMapIntensity: 0.6 }), x, h / 2, 0, pod);
    b.rotation.y = Math.PI / 8;
    for (const y of [0.05, h - 0.04]) {
      const r = ring(0.45, 0.03, gold, y, pod);
      r.position.x = x;
    }
    const c = mesh(
      new T.PlaneGeometry(0.34, 0.34),
      new T.MeshStandardMaterial({
        transparent: true,
        roughness: 0.4,
        map: cv(128, 128, (c) => {
          c.fillStyle = "#ffd98a";
          c.font = "800 112px Georgia,serif";
          c.textAlign = "center";
          c.fillText(i + 1, 64, 102);
        }),
      }),
      x,
      h * 0.5,
      0.425,
      pod,
    );
    c.castShadow = false;
  });
  /* flame-ringed arch (thiruvasi) */
  const vasi = (r, p) => {
    const g = new T.Group();
    for (const [q, t] of [
      [r, 0.07],
      [r * 0.86, 0.035],
    ]) {
      mesh(new T.TorusGeometry(q, t, 14, 90, Math.PI * 1.34), gold, 0, 0, 0, g).rotation.z = -Math.PI * 0.17;
    }
    for (let i = 0; i <= 20; i++) {
      const a = -Math.PI * 0.17 + (i / 20) * Math.PI * 1.34,
        f = mesh(
          new T.ConeGeometry((0.085 * r) / 1.6, (0.36 * r) / 1.6, 8),
          gold,
          Math.cos(a) * (r + (0.2 * r) / 1.6),
          Math.sin(a) * (r + (0.2 * r) / 1.6),
          0,
          g,
        );
      f.rotation.z = a - Math.PI / 2;
      f.scale.z = 0.5;
      ball((0.045 * r) / 1.6, gem, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, 0.05, g);
    }
    p.add(g);
    return g;
  };
  const vic = new T.Group();
  root.add(vic);
  const vv = vasi(1.42, vic);
  vv.position.set(0, 1.5, -0.55);
  for (const s of [-1, 1]) {
    const x = s * 1.42 * Math.cos(Math.PI * 0.17);
    mesh(new T.CylinderGeometry(0.075, 0.095, 0.62, 20), gold, x, 0.43, -0.55, vic);
    mesh(new T.BoxGeometry(0.34, 0.14, 0.34), stone, x, 0.07, -0.55, vic);
    ball(0.12, gold, x, 0.78, -0.55, vic, 1.1, 0.8, 1.1);
  }

  /* the Asura, a giant lacquer doll */
  const asu = new T.Group();
  root.add(asu);
  const skA = lac("#13695f", { emissive: "#ff3a1a", emissiveIntensity: 0 }),
    skD = lac("#0c4a48");
  {
    const th = new T.Group();
    asu.add(th);
    mesh(new T.BoxGeometry(3.4, 0.3, 2.6), stone2, 0, 0.15, -0.1, th);
    mesh(new T.BoxGeometry(2.7, 0.3, 2.2), stone, 0, 0.45, -0.15, th);
    for (const [w, y, z] of [
      [3.42, 0.3, 1.2],
      [2.72, 0.6, 0.95],
    ])
      mesh(new T.BoxGeometry(w, 0.05, 0.05), gold, 0, y, z, th);
    const v = vasi(1.75, th);
    v.position.set(0, 2.35, -0.95);
    const cu = mesh(new T.CylinderGeometry(1.0, 1.05, 0.28, 40), red, 0, 0.72, 0, th);
    cu.scale.z = 0.9;
    ring(1.04, 0.035, gold, 0.72, th, 0.9);
  }
  const aB = new T.Group();
  aB.position.y = 0.8;
  asu.add(aB);
  for (const s of [-1, 1]) {
    const l = ball(0.42, lac("#7d1420"), s * 0.62, 0.28, 0.42, aB, 1.5, 0.75, 0.95);
    l.rotation.y = -s * 0.45;
    ball(0.2, skA, s * 0.28, 0.16, 0.82, aB, 1.5, 0.7, 0.9);
    const an = ring(0.2, 0.045, gold, 0.2, aB);
    an.position.set(s * 0.55, 0.2, 0.8);
    an.rotation.set(0, s * 1.0, 0);
  }
  ball(0.78, skA, 0, 0.72, 0, aB, 1.08, 0.92, 0.92);
  ball(0.72, skA, 0, 1.4, -0.05, aB, 1.22, 0.78, 0.85);
  const abt = ring(0.74, 0.09, gold, 0.42, aB, 0.92, 0.12);
  ball(0.16, gem, 0, 0.4, 0.76, aB, 1, 1, 0.5);
  ring(0.56, 0.05, gold, 1.72, aB, 0.9, 0.45);
  ring(0.7, 0.06, gold, 1.6, aB, 0.85, 0.55);
  for (let i = 0; i < 9; i++) {
    const a = -1.1 + i * 0.275;
    ball(0.07, ivory, Math.sin(a) * 0.76, 1.38 - Math.cos(a) * 0.3, Math.cos(a) * 0.66, aB, 1, 1.25, 0.8);
  }
  const aH = new T.Group();
  aH.position.set(0, 1.98, 0.1);
  aB.add(aH);
  ball(0.66, skA, 0, 0.42, 0, aH, 1.05, 1, 0.95);
  ball(0.44, skA, 0, 0.1, 0.22, aH, 1.15, 0.75, 0.9); /* jaw */
  for (const s of [-1, 1]) {
    const e = ball(0.185, ivory, s * 0.25, 0.56, 0.5, aH, 1.08, 1, 0.75);
    ball(0.085, lac("#c91a12"), 0, 0, 0.145, e);
    ball(0.05, black, 0, 0, 0.2, e);
    const li = ball(0.2, lac("#7d1420"), s * 0.25, 0.62, 0.485, aH, 1.12, 0.82, 0.78);
    li.rotation.z = -s * 0.35;
    tube(
      [
        [s * 0.05, 0.68, 0.66],
        [s * 0.22, 0.8, 0.64],
        [s * 0.42, 0.9, 0.52],
        [s * 0.56, 0.94, 0.34],
      ],
      0.05,
      black,
      aH,
    );
    ball(0.15, skA, s * 0.36, 0.3, 0.5, aH, 1, 0.8, 0.7);
    /* moustache */ tube(
      [
        [s * 0.04, 0.24, 0.7],
        [s * 0.2, 0.17, 0.7],
        [s * 0.42, 0.2, 0.6],
        [s * 0.6, 0.38, 0.46],
        [s * 0.56, 0.52, 0.42],
        [s * 0.48, 0.46, 0.48],
      ],
      0.052,
      black,
      aH,
      40,
    );
    const t = mesh(new T.ConeGeometry(0.055, 0.26, 12), ivory, s * 0.2, 0.1, 0.64, aH);
    t.rotation.set(0.15, 0, s * 0.12);
    tube(
      [
        [s * 0.42, 0.86, 0],
        [s * 0.78, 1.0, 0],
        [s * 0.98, 1.3, 0.05],
        [s * 0.9, 1.62, 0.16],
      ],
      0.1,
      ivory,
      aH,
      30,
    );
    const tip = mesh(new T.ConeGeometry(0.1, 0.34, 14), gold, s * 0.875, 1.74, 0.2, aH);
    tip.rotation.set(0.45, 0, s * 0.32);
    for (let i = 0; i < 2; i++) {
      const r = ring(0.115, 0.025, gold, 0, aH);
      r.position.set(s * (0.62 + i * 0.2), 0.94 + i * 0.12, 0);
      r.rotation.set(0, Math.PI / 2, s * 0.5);
    }
    ball(0.13, skA, s * 0.68, 0.42, 0, aH, 0.6, 1.3, 1);
    const er = mesh(new T.TorusGeometry(0.12, 0.03, 10, 28), gold, s * 0.72, 0.16, 0.02, aH);
    er.rotation.y = 0.6 * s;
  }
  ball(0.12, skD, 0, 0.36, 0.66, aH, 1.35, 0.9, 1);
  const mo = ball(0.24, lac("#5c0a10"), 0, 0.03, 0.52, aH, 1.1, 0.45, 0.6);
  for (let i = -2; i <= 2; i++) mesh(new T.BoxGeometry(0.075, 0.08, 0.04), ivory, i * 0.082, 0.08, 0.665 - Math.abs(i) * 0.018, aH);
  const til = mesh(new T.ConeGeometry(0.06, 0.24, 4), gem, 0, 0.86, 0.55, aH);
  til.scale.z = 0.4;
  til.rotation.x = -0.45;
  lathe(
    [
      [0.6, 0],
      [0.66, 0.04],
      [0.65, 0.16],
      [0.55, 0.2],
      [0.5, 0.36],
      [0.54, 0.42],
      [0.42, 0.48],
      [0.36, 0.66],
      [0.4, 0.7],
      [0.24, 0.8],
      [0.14, 0.96],
      [0.17, 1.0],
      [0.05, 1.1],
      [0, 1.26],
    ],
    gold,
    44,
    aH,
    0.86,
  );
  for (let i = 0; i < 7; i++) {
    const a = -1.2 + i * 0.4,
      p = mesh(new T.ConeGeometry(0.1, 0.36, 4), gold, Math.sin(a) * 0.63, 1.14, Math.cos(a) * 0.63, aH);
    p.rotation.y = a;
    p.scale.z = 0.5;
    ball(0.045, i % 2 ? gem : lac("#0f7a9a"), Math.sin(a) * 0.665, 0.96, Math.cos(a) * 0.665, aH);
  }
  const aArm = (s, pts) => {
    const a = new T.Group();
    a.position.set(s * 0.86, 1.52, 0);
    ball(0.3, skA, 0, 0, 0, a);
    tube([[0, 0, 0], ...pts], 0.18, skA, a, 30);
    const e = pts[pts.length - 1];
    ball(0.22, skA, ...e, a);
    ball(0.24, gold, s * 0.02, 0.08, 0.02, a, 1.15, 0.7, 1.15);
    const b = ring(0.2, 0.05, gold, 0, a);
    b.position.set(...pts[1]).lerp(V(...e), 0.55);
    aB.add(a);
    return a;
  };
  const aL = aArm(1, [
      [0.26, -0.38, 0.08],
      [0.28, -0.8, 0.3],
      [0.02, -1.0, 0.72],
    ]),
    aR = aArm(-1, [
      [-0.3, -0.32, 0.05],
      [-0.42, -0.5, 0.4],
      [-0.3, -0.1, 0.66],
    ]);
  {
    const m = new T.Group();
    m.position.set(-0.3, -0.1, 0.68);
    m.rotation.z = 0.28;
    mesh(new T.CylinderGeometry(0.05, 0.07, 1.9, 14), dgold, 0, 0.4, 0, m);
    ball(0.36, gold, 0, 1.45, 0, m, 1, 1.1, 1);
    for (let i = 0; i < 14; i++) {
      const y = 1 - (2 * (i + 0.5)) / 14,
        a = i * 2.4,
        r = Math.sqrt(1 - y * y),
        d = V(Math.cos(a) * r, y, Math.sin(a) * r),
        c = mesh(new T.ConeGeometry(0.05, 0.18, 8), dgold, d.x * 0.42, 1.45 + d.y * 0.45, d.z * 0.42, m);
      c.quaternion.setFromUnitVectors(V(0, 1, 0), d);
    }
    aR.add(m);
  }

  /* effects */
  const orb = new T.Group();
  root.add(orb);
  const chak = mesh(new T.TorusGeometry(0.2, 0.035, 8, 30), flameM, 0, 0, 0, orb);
  chak.castShadow = false;
  glow(1.3, 0, 0, 0, orb, 1, "#ffd27a");
  orb.visible = false;
  const burst = glow(1, 0, 0, 0, root, 0, "#ffcf70");
  const N = 150,
    sp = [],
    spG = new T.BufferGeometry(),
    spP = new Float32Array(N * 3);
  spG.setAttribute("position", new T.BufferAttribute(spP, 3));
  for (let i = 0; i < N; i++) sp.push({ p: V(0, -9, 0), v: V(0, 0, 0), l: 0 });
  const spk = new T.Points(
    spG,
    new T.PointsMaterial({ size: 0.13, map: glowT, color: "#ffcf70", blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
  );
  spk.frustumCulled = false;
  root.add(spk);
  const PN = 70,
    petM = new T.InstancedMesh(new T.CircleGeometry(0.055, 7), new T.MeshStandardMaterial({ color: "#fff", side: 2, roughness: 0.6 }), PN),
    pet = [];
  for (let i = 0; i < PN; i++) {
    pet.push({ x: (Math.random() - 0.5) * 3.2, y: Math.random() * 4.4, z: (Math.random() - 0.3) * 2.2, s: 0.35 + Math.random() * 0.4, a: Math.random() * 6 });
    petM.setColorAt(i, new T.Color(["#f0a21c", "#c3161c", "#fff0d0"][i % 3]));
  }
  petM.frustumCulled = false;
  root.add(petM);
  const emb = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(
        Float32Array.from({ length: 180 }, (_, i) => (i % 3 === 0 ? (Math.random() - 0.5) * 4.4 : i % 3 === 1 ? Math.random() * 4.4 : 3 - Math.random() * 13)),
        3,
      ),
    ),
    new T.PointsMaterial({ size: 0.045, map: glowT, color: "#ffbf66", blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8 }),
  );
  root.add(emb);

  /* miniature map: a lacquered table model */
  const ms = new T.Scene();
  ms.environment = ENV;
  ms.background = new T.Color("#12353c");
  const mt = new T.Group();
  ms.add(mt);
  {
    const sun = new T.DirectionalLight("#ffe0b0", 3.2);
    sun.position.set(-3.5, 6, 1.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5 });
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.03;
    ms.add(sun, new T.HemisphereLight("#bfe6ea", "#3a2a18", 0.8));
    const seaT = cv(512, 512, (c, w) => {
      c.fillStyle = "#14616b";
      c.fillRect(0, 0, w, w);
      c.strokeStyle = "rgba(180,230,225,.28)";
      c.lineWidth = 3;
      for (let y = 0; y < 17; y++)
        for (let x = -1; x < 17; x++) {
          c.beginPath();
          c.arc(x * 32 + (y % 2) * 16, y * 32, 16, Math.PI, 0);
          c.stroke();
        }
    });
    seaT.wrapS = seaT.wrapT = 1000;
    seaT.repeat.set(6, 6);
    const sea = mesh(new T.PlaneGeometry(16, 16), std("#fff", 0.3, 0.1, { map: seaT, envMapIntensity: 0.6 }), 0, -0.02, 0, mt);
    sea.rotation.x = -Math.PI / 2;
    sea.castShadow = false;
    const land = (pts, c) => {
      const s = new T.Shape();
      s.setFromPoints(
        new T.CatmullRomCurve3(
          pts.map((p) => V(p[0], -p[1], 0)),
          true,
        )
          .getPoints(120)
          .map((p) => new T.Vector2(p.x, p.y)),
      );
      const mk = (k, d, m, y) => {
        const o = mesh(
          new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: k, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 4 }),
          m,
          0,
          y,
          0,
          mt,
        );
        o.rotation.x = -Math.PI / 2;
      };
      mk(0.16, 0.03, std("#e8cf98", 0.8), 0);
      mk(0.03, 0.1, std(c, 0.75, 0, { envMapIntensity: 0.4 }), 0.04);
    };
    land(
      [
        [-6, -7],
        [1.5, -7],
        [1.25, -4],
        [1.4, -2.8],
        [1.3, -1.6],
        [1.2, -0.6],
        [1.1, 0.5],
        [1.05, 1.5],
        [0.6, 1.95],
        [0, 1.75],
        [-0.7, 1.95],
        [-1.6, 2.3],
        [-6, 3.4],
      ],
      "#56733a",
    );
    land(
      [
        [-0.75, 2.65],
        [-0.2, 2.3],
        [0.55, 2.45],
        [0.9, 3.1],
        [0.6, 4.2],
        [-0.4, 4.3],
        [-0.9, 3.5],
      ],
      "#4f8a4a",
    );
    const wat = std("#2f94a0", 0.2, 0.1, { envMapIntensity: 1 });
    const riv = (a, r) => {
      const o = tube(a, r, wat, mt, 80);
      o.scale.y = 0.25;
      o.position.y = 0.155;
      o.castShadow = false;
    };
    riv(
      [
        [-5, 0, -0.6],
        [-2.2, 0, -0.35],
        [-1.3, 0, -0.75],
        [-0.5, 0, -0.68],
        [0.2, 0, -0.95],
        [1.35, 0, -0.8],
      ],
      0.085,
    );
    riv(
      [
        [-1.3, 0, -0.75],
        [-0.6, 0, -1.75],
        [0.4, 0, -1.55],
        [1.4, 0, -1.75],
      ],
      0.055,
    );
    const wh = std("#f2e4c6", 0.7),
      tr = std("#b2452c", 0.7);
    const tower = (x, z, w, h, n, m) => {
      const g = new T.Group();
      g.position.set(x, 0.17, z);
      mesh(new T.BoxGeometry(w * 1.5, 0.06, w * 1.5), wh, 0, 0.03, 0, g);
      for (let i = 0; i < n; i++) {
        const k = 1 - (i / n) * 0.78,
          q = h / n;
        mesh(new T.BoxGeometry(w * k, q * 0.72, w * k), m, 0, 0.06 + i * q + q * 0.36, 0, g);
        mesh(new T.BoxGeometry(w * k * 1.14, q * 0.24, w * k * 1.14), wh, 0, 0.06 + i * q + q * 0.84, 0, g);
      }
      ball(w * 0.17, gold, 0, h + 0.1, 0, g, 1, 0.9, 1);
      mesh(new T.ConeGeometry(0.02, 0.12, 8), gold, 0, h + 0.2, 0, g);
      mt.add(g);
      return g;
    };
    /* 1 lake */ {
      const l = mesh(new T.CylinderGeometry(0.4, 0.4, 0.02, 40), wat, PL[0][2], 0.18, PL[0][3], mt);
      l.scale.z = 0.7;
      const r = ring(0.41, 0.022, std("#e8cf98", 0.8), 0.18, mt, 0.7);
      r.position.set(PL[0][2], 0.18, PL[0][3]);
    }
    /* 2 palace */ {
      const g = new T.Group();
      g.position.set(PL[1][2], 0.17, PL[1][3]);
      mesh(new T.BoxGeometry(0.74, 0.08, 0.5), wh, 0, 0.04, 0, g);
      mesh(new T.BoxGeometry(0.56, 0.24, 0.32), std("#c4543a", 0.6), 0, 0.2, 0, g);
      const rf = mesh(new T.ConeGeometry(0.44, 0.17, 4), tr, 0, 0.4, 0, g);
      rf.rotation.y = Math.PI / 4;
      rf.scale.z = 0.7;
      for (const s of [-1, 1]) {
        mesh(new T.CylinderGeometry(0.075, 0.085, 0.42, 16), wh, s * 0.3, 0.27, 0.12, g);
        ball(0.092, gold, s * 0.3, 0.5, 0.12, g, 1, 0.9, 1);
      }
      for (let i = -2; i <= 2; i++) mesh(new T.CylinderGeometry(0.013, 0.013, 0.22, 8), wh, i * 0.09, 0.19, 0.19, g);
      mt.add(g);
      var nowG = glow(1.5, PL[state.place][2], 0.45, PL[state.place][3], mt, 0.6, "#ffcf70");
    }
    tower(PL[2][2], PL[2][3], 0.27, 0.42, 5, tr);
    tower(PL[2][2] - 0.32, PL[2][3] + 0.08, 0.17, 0.26, 4, wh);
    tower(PL[3][2], PL[3][3], 0.24, 0.34, 4, wh);
    tower(PL[4][2], PL[4][3], 0.4, 0.86, 9, std("#c99a62", 0.7));
    /* 6 lighthouse */ {
      const g = new T.Group();
      g.position.set(PL[5][2], 0.17, PL[5][3]);
      for (let i = 0; i < 4; i++) mesh(new T.CylinderGeometry(0.065 - i * 0.008, 0.075 - i * 0.008, 0.13, 18), i % 2 ? tr : wh, 0, 0.065 + i * 0.13, 0, g);
      ball(0.06, flameM, 0, 0.57, 0, g);
      glow(0.6, 0, 0.57, 0, g, 0.8);
      mt.add(g);
    }
    /* 7 stupa */ {
      ball(0.24, wh, PL[6][2], 0.24, PL[6][3], mt, 1, 0.9, 1);
      mesh(new T.CylinderGeometry(0.3, 0.33, 0.09, 30), wh, PL[6][2], 0.21, PL[6][3], mt);
      mesh(new T.ConeGeometry(0.05, 0.24, 12), gold, PL[6][2], 0.55, PL[6][3], mt);
    }
    /* palms */ {
      const k = [],
        free = (x, z) => PL.every((p) => Math.hypot(p[2] - x, p[3] - z) > 0.42);
      while (k.length < 70) {
        const x = -2.6 + Math.random() * 3.7,
          z = -4.4 + Math.random() * 6,
          a = Math.random();
        if (free(x, z) && x < 1.0 && z < 1.6 && Math.abs(z + 0.7) > 0.28 && Math.abs(z + 1.65) > 0.2) k.push([x, z, 0.7 + a * 0.6]);
      }
      const a = new T.InstancedMesh(new T.CylinderGeometry(0.01, 0.016, 0.24, 6).translate(0, 0.12, 0), std("#7a5432", 0.9), 70),
        b = new T.InstancedMesh(new T.ConeGeometry(0.1, 0.09, 7).translate(0, 0.26, 0), std("#2f6b35", 0.8, 0, { flatShading: true }), 70),
        m = new T.Matrix4();
      k.forEach((p, i) => {
        m.makeScale(p[2], p[2], p[2]).setPosition(p[0], 0.16, p[1]);
        a.setMatrixAt(i, m);
        b.setMatrixAt(i, m);
      });
      for (const o of [a, b]) {
        o.castShadow = true;
        o.frustumCulled = false;
        mt.add(o);
      }
    }
    /* boats */ var boats = [
      [1.0, 2.2],
      [1.75, 0.3],
    ].map(([x, z]) => {
      const g = new T.Group();
      g.position.set(x, 0.05, z);
      const h = ball(0.15, lac("#5a1d14"), 0, 0.02, 0, g, 1.5, 0.35, 0.55);
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.2, 0.15, 0, 0.36);
      const q = mesh(new T.ShapeGeometry(s), std("#f2dcae", 0.8, 0, { side: 2 }), 0, 0.07, 0, g);
      mt.add(g);
      return g;
    });
    /* dotted golden route */ const cu = new T.CatmullRomCurve3(PL.map((p) => V(p[2], 0.2, p[3] + 0.02))),
      dots = new T.InstancedMesh(new T.SphereGeometry(0.026, 10, 8), std("#ffcf5a", 0.3, 0.6, { emissive: "#a85f10" }), 74),
      m4 = new T.Matrix4();
    for (let i = 0; i < 74; i++) {
      const p = cu.getPointAt(i / 73);
      m4.makeTranslation(p.x, p.z > 1.8 && p.z < 2.35 ? 0.07 : 0.19, p.z);
      dots.setMatrixAt(i, m4);
    }
    mt.add(dots);
  }

  /* cameras: position, look-at, fov */
  const cam = new T.PerspectiveCamera(40, 1, 0.1, 60),
    CAM = {
      court: [V(0, 2.15, 8.6), V(0, 1.5, 0), 38],
      battle: [V(0.55, 3.0, 8.4), V(0.1, 2.0, -3), 40],
      end: [V(0, 2.0, 9.6), V(0, 1.65, 0), 40],
      ranks: [V(0, 2.3, 9.4), V(0, 1.75, 0), 40],
      map: [V(0, 8.6, 5.4), V(0.05, 0, 0.1), 44],
    };
  const cur = { p: V(0, 3, 11), l: V(0, 1.5, 0), f: 40, o: 0 },
    mc = new T.PerspectiveCamera(44, 1, 0.1, 60);
  let w = 0,
    h = 0,
    pr = 1,
    q = 2,
    off = 0,
    ang = 0,
    shake = 0,
    A = null,
    K = null,
    dead = 0,
    Tm = 0;
  const size = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    pr = Math.min(window.devicePixelRatio || 1, [1, 1.4, 2][q]);
    R.setPixelRatio(pr);
    R.setSize(w, h, false);
    RT.setSize(Math.ceil(w * pr * 0.5), Math.ceil(h * pr * 0.5));
    fu.rs.value.set(w * pr, h * pr);
    cam.aspect = mc.aspect = w / h;
    measure();
  };
  const measure = () => {
    const p = ui.querySelector("[data-panel]");
    off = p ? Math.min(p.offsetHeight, h * 0.6) * ({ battle: 0.4, end: 0.56 }[state.screen] || 0.46) : 0;
  };
  const spark = (p, n, v) => {
    let c = 0;
    for (const s of sp)
      if (s.l <= 0 && c++ < n) {
        s.p.copy(p);
        s.v.set((Math.random() - 0.5) * v, (Math.random() - 0.2) * v, (Math.random() - 0.3) * v);
        s.l = 0.5 + Math.random() * 0.7;
      }
  };
  const place = (o, x, y, z, ry, s, v = true) => {
    o.position.set(x, y, z);
    o.rotation.set(0, ry, 0);
    o.scale.setScalar(s);
    o.visible = v;
  };
  const pinAt = (el, v, c, side) => {
    const p = v.clone().project(c),
      r = ui.getBoundingClientRect(),
      x = (p.x * 0.5 + 0.5) * w - r.left,
      y = (-p.y * 0.5 + 0.5) * h,
      b = el.offsetWidth;
    // side ±1: beside a map place. side ±2: podium 2nd/3rd, pushed outwards so long names never meet.
    let X = side === 0 ? x - b / 2 : side === -2 ? x - b + 34 : side === 2 ? x - 34 : side < 0 ? x - b - 26 : x + 26;
    X = Math.max(8, Math.min(r.width - b - 8, X));
    el.style.transform = `translate(${X}px,${y - el.offsetHeight / 2}px)`;
  };
  const E = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const W = {
    enter() {
      A = K = null;
      dead = 0;
      orb.visible = false;
      burst.material.opacity = 0;
      shake = 0;
      asu.position.y = 0;
      asu.rotation.set(0, 0, 0);
      ro.disconnect();
      const p = ui.querySelector("[data-panel]");
      p && ro.observe(p);
      measure();
    },
    attack(sp2, kill) {
      A = { t: 0, sp: sp2, kill, hit: false };
    },
    strike() {
      K = { t: 0, hit: false };
    },
  };
  const step = (dt, t) => {
    const rm = reduced.matches,
      sc = state.screen;
    Tm = t;
    const e = rm ? 1 : 1 - Math.exp(-dt * 3.4),
      C = CAM[sc === "map" ? "court" : sc] || CAM.court;
    cur.p.lerp(C[0], e);
    cur.l.lerp(C[1], e);
    cur.f += (C[2] * (h < 720 && (sc === "end" || sc === "ranks") ? 1.22 : 1) - cur.f) * e;
    cur.o += (off - cur.o) * e;
    if (sc === "map") {
      const wide = Math.max(1, w / h / 0.7);
      mc.position.copy(CAM.map[0]);
      mc.position.y *= wide > 1 ? 1 : 1;
      mc.lookAt(CAM.map[1]);
      mc.fov = h < 720 ? 48 : CAM.map[2];
      mc.setViewOffset(w, h, 0, h < 720 ? -h * 0.02 : h * 0.03, w, h);
      mc.updateProjectionMatrix();
      mc.updateMatrixWorld();
      if (!rm) {
        nowG.material.opacity = 0.5 + 0.25 * Math.sin(t * 3);
        boats.forEach((b, i) => {
          b.rotation.z = Math.sin(t * 1.3 + i) * 0.06;
          b.position.y = 0.05 + Math.sin(t * 1.7 + i) * 0.012;
        });
      }
      const el = ui.querySelector("[data-pins]")?.children ?? [];
      PL.forEach((p, i) => el[i] && pinAt(el[i], V(p[2], 0.3, p[3]), mc, p[2] > 0 ? -1 : 1));
      return;
    }
    cam.position.copy(cur.p);
    if (!rm) {
      cam.position.x += Math.sin(t * 0.35) * 0.12;
      cam.position.y += Math.sin(t * 0.5) * 0.04;
      if (shake > 0) {
        shake = Math.max(0, shake - dt * 1.6);
        cam.position.x += Math.sin(t * 71) * shake * 0.14;
        cam.position.y += Math.sin(t * 83) * shake * 0.11;
      }
    }
    cam.lookAt(cur.l);
    cam.fov = cur.f;
    cam.setViewOffset(w, h, 0, cur.o, w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const bat = sc === "battle",
      vi = sc === "end",
      ra = sc === "ranks",
      lost = vi && state.lost;
    asu.visible = bat;
    pod.visible = ra;
    vic.visible = vi;
    petM.visible = vi && !lost;
    const want = state.turn || 0;
    ang += (want - ang) * (rm ? 1 : 1 - Math.exp(-dt * 5));
    heroes.forEach((o, i) => {
      const u = o.userData,
        b = bases[i];
      b.visible = false;
      let tw = t * 1.4 + i * 2;
      if (sc === "court") {
        const a = ((i - ang) * Math.PI * 2) / 3,
          x = Math.sin(a) * 1.12,
          z = Math.cos(a) * 1.25 - 1.1;
        place(o, x, 0.3, z, -a * 0.0 + Math.sin(t * 0.5 + i) * (rm ? 0 : 0.16) + x * -0.25, 1);
        b.visible = true;
        b.position.set(x, 0, z);
      } else if (bat) place(o, -0.3, 0, 1.7, Math.PI - 0.35, 0.74, i === state.hero);
      else if (vi) {
        place(o, 0, 0.3, 0, rm ? 0 : Math.sin(t * 0.6) * 0.22, 1.02, i === state.hero);
        b.visible = i === state.hero;
        b.position.set(0, 0, 0);
      } else {
        const s = [
          [0, 1, 0],
          [-0.82, 0.72, 0],
          [0.82, 0.5, 0],
        ][i];
        place(o, s[0], s[1], s[2], -s[0] * 0.2, 0.66);
      }
      u.up.rotation.set(0, 0, rm ? 0 : Math.sin(tw) * 0.022);
      u.hd.rotation.set(rm ? 0 : Math.sin(tw * 1.1) * 0.05, rm ? 0 : Math.sin(tw * 0.6) * 0.1, rm ? 0 : Math.sin(tw * 0.9) * 0.05);
      u.rA.rotation.set(0, 0, 0);
      u.lA.rotation.set(0, 0, 0);
      if (vi && !lost) u.rA.rotation.x = -0.35 + (rm ? 0 : Math.sin(t * 2) * 0.08);
      if (lost) {
        u.hd.rotation.x = 0.35;
      }
    });
    /* fight choreography */
    if (bat) {
      const me = heroes[state.hero],
        u = me.userData,
        br = rm ? 0 : Math.sin(t * 1.5);
      aB.scale.set(1 + br * 0.008, 1 + br * 0.014, 1 + br * 0.012);
      aH.rotation.set(rm ? 0 : Math.sin(t * 0.9) * 0.05, rm ? 0 : Math.sin(t * 0.6) * 0.12, rm ? 0 : Math.sin(t * 0.8) * 0.04);
      aR.rotation.set(rm ? 0 : Math.sin(t * 1.2) * 0.05, 0, 0);
      aB.rotation.set(0, 0, 0);
      aB.position.z = 0;
      skA.emissiveIntensity *= Math.exp(-dt * 5);
      mo.scale.y = 0.45;
      asu.position.x = 0.3;
      asu.position.z = -2.8;
      asu.scale.setScalar(0.84);
      if (A) {
        A.t += dt;
        const p = A.t;
        u.rA.rotation.x = -1.7 * E(p / 0.28) + 1.9 * E((p - 0.3) / 0.16) - 0.2 * E((p - 0.7) / 0.3);
        u.up.rotation.x = -0.14 * E(p / 0.28) + 0.34 * E((p - 0.3) / 0.16) - 0.2 * E((p - 0.7) / 0.3);
        me.position.z -= 0.35 * E((p - 0.25) / 0.2) - 0.35 * E((p - 0.7) / 0.35);
        const f = (p - 0.42) / 0.34;
        orb.visible = f > 0 && f < 1;
        if (orb.visible) {
          orb.position.set(-0.1 + 0.38 * f, 1.5 + 1.2 * f + Math.sin(f * 3.14) * 0.4, 1.3 - 3.1 * f);
          orb.rotation.set(1, t * 14, 0);
          orb.scale.setScalar(A.sp ? 2.1 : 1);
        }
        if (f >= 1 && !A.hit) {
          A.hit = true;
          burst.position.set(0.28, 2.7, -1.8);
          spark(burst.position, A.sp ? 150 : 60, A.sp ? 6 : 4);
          skA.emissiveIntensity = A.sp ? 0.3 : 0.12;
          if (!rm) shake = A.sp ? 0.8 : 0.35;
        }
        if (A.hit) {
          const r = p - 0.76;
          burst.material.opacity = Math.max(0, 1 - r * 2.2);
          burst.scale.setScalar((A.sp ? 5 : 2.8) * (1 + r * 2));
          const k = Math.exp(-r * 3.4) * Math.sin(Math.min(1, r * 9) * 1.57);
          aB.rotation.x = -0.24 * k * (A.sp ? 1.5 : 1);
          aH.rotation.z += 0.35 * k;
          aH.rotation.y += 0.4 * k;
          if (A.kill) {
            const d = E((r - 0.1) / 0.9);
            asu.rotation.x = -0.5 * d;
            asu.position.y = -1.1 * d;
          } else if (p > 1.8) A = null;
        }
      }
      if (K) {
        K.t += dt;
        const p = K.t,
          lean = E(p / 0.35) - E((p - 0.75) / 0.6);
        aB.rotation.x = 0.26 * lean;
        aB.position.z = 0.35 * lean;
        aR.rotation.x = -0.9 * E(p / 0.35) + 1.9 * E((p - 0.42) / 0.16) - 1.0 * E((p - 0.85) / 0.5);
        mo.scale.y = 0.45 + 0.6 * lean;
        aH.rotation.x = -0.1 * lean;
        if (p > 0.55 && !K.hit) {
          K.hit = true;
          if (!rm) shake = 1;
          spark(V(-0.4, 1.0, 1.6), 50, 3);
        }
        if (K.hit) {
          const r = p - 0.55,
            k = Math.exp(-r * 2.6);
          u.up.rotation.x = 0.4 * k;
          u.up.rotation.z = 0.25 * k * Math.sin(r * 9);
          me.position.z += 0.3 * k;
        }
        if (p > 1.7) K = null;
      }
    } else orb.visible = false;
    if (!rm) {
      flames.forEach((f, i) => {
        const k = 1 + 0.2 * Math.sin(t * 9 + i * 1.9) + 0.1 * Math.sin(t * 17 + i);
        f.scale.set(1, k, 1);
      });
      glows.forEach((g, i) => (g.material.opacity = 0.66 + 0.12 * Math.sin(t * 6 + i * 2.1)));
      w1.intensity = 16 + 1.6 * Math.sin(t * 7.3) + Math.sin(t * 12);
      emb.position.y = ((t * 0.12) % 1.2) - 0.4;
    }
    if (petM.visible) {
      const m = new T.Matrix4(),
        qn = new T.Quaternion(),
        eu = new T.Euler();
      pet.forEach((p, i) => {
        if (!rm) {
          p.y -= p.s * dt;
          if (p.y < 0.02) p.y = 4.4;
        }
        eu.set(p.a + t * p.s * (rm ? 0 : 3), p.a * 2, rm ? 0 : t * p.s);
        m.compose(V(p.x + (rm ? 0 : Math.sin(t + p.a) * 0.15), p.y, p.z), qn.setFromEuler(eu), V(1, 0.7, 1));
        petM.setMatrixAt(i, m);
      });
      petM.instanceMatrix.needsUpdate = true;
    }
    sp.forEach((s, i) => {
      if (s.l > 0) {
        s.l -= dt;
        s.v.y -= 6 * dt;
        s.p.addScaledVector(s.v, dt);
        if (s.l <= 0) s.p.y = -9;
      }
      s.p.toArray(spP, i * 3);
    });
    spG.attributes.position.needsUpdate = true;
    key.target.position.set(0, 1.1, bat ? -1.8 : 0);
    key.intensity = bat ? 210 : 150;
    if (ra) {
      const el = ui.querySelector("[data-pods]")?.children ?? [];
      [
        [0, 2.75],
        [-0.82, 2.3],
        [0.82, 2.2],
      ].forEach((p, i) => el[i] && pinAt(el[i], V(p[0], p[1] + [0.1, 0.05, 0.1][i], 0), cam, [0, -2, 2][i]));
    }
  };
  const draw = () => {
    if (state.screen === "map") {
      R.setRenderTarget(null);
      R.render(ms, mc);
      return;
    }
    if (q > 0) {
      floor.visible = false;
      root.scale.y = -1;
      R.shadowMap.autoUpdate = false;
      R.setRenderTarget(RT);
      R.render(scene, cam);
      R.setRenderTarget(null);
      R.shadowMap.autoUpdate = true;
      root.scale.y = 1;
      floor.visible = true;
    }
    fu.rk.value = q > 0 ? 0.5 : 0;
    R.render(scene, cam);
  };
  let last = 0,
    slow = 0,
    n = 0;
  let raf = 0;
  const loop = (ms2) => {
    raf = requestAnimationFrame(loop);
    const t = ms2 / 1000,
      raw = t - last;
    last = t;
    const dt = Math.min(0.05, raw);
    /* weaker phones: drop resolution first, then the reflection */
    if (!document.hidden && raw < 0.5) {
      n++;
      if (raw > 0.03) slow++;
      if (n > 70) {
        if (slow > 42 && q > 0) {
          q--;
          size();
        }
        n = slow = 0;
      }
    }
    step(dt, t);
    draw();
  };
  ro = new ResizeObserver(() => measure());
  window.addEventListener("resize", size);
  size();
  W.enter();
  raf = requestAnimationFrame(loop);
  W.destroy = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", size);
    ro.disconnect();
    for (const sc of [scene, ms])
      sc.traverse((o) => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) {
          m.map?.dispose();
          m.dispose();
        }
      });
    RT.dispose();
    ENV.dispose();
    R.dispose();
    R.forceContextLoss();
  };
  return W;
}
