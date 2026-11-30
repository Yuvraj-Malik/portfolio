import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// ─────────────────────────────────────────────────────────────────────────────
// Skills as floating shelves in the same room as the hero desk. Data:
//   book thickness = projects using that language
//   spine colour = category, ×N on the spine = project count
// Hover = spotlight + a card in the desk's role-card style.
// Click = pin the card; its project chips jump to the project.
// ─────────────────────────────────────────────────────────────────────────────

const PROJECTS = {
  "git-mind": ["Git-Mind", "When CI fails, an AI writes the fix, proves it with your tests and opens a PR."],
  gauntlet: ["Gauntlet", "Red-team benchmark and runtime guard for AI agents that move money via PayPal."],
  "code-vault": ["Code Vault", "Team-based coding arena for high-energy campus competitions."],
  "ich-segmentation-gan": ["ICH GAN", "Raw CT scans to hemorrhage masks with a custom Pix2Pix pipeline."],
  resrvit: ["ResrvIt", "Campus room and lab booking with approval chains and QR check-out."],
  "acute-pancreatitis": ["AP Platform", "A mortality-risk model turned into explainable per-patient assessments."],
  "spatial-console": ["Spatial Console", "Build in 3D using just your hands."],
  spotlight: ["Zelo", "macOS Spotlight rebuilt for Windows, with a private on-device AI."],
  "pose-detection": ["Pose Detection", "Real-time exercise trackers: high-knee form and squat depth."],
  jarvis: ["Jarvis", "Voice desktop agent that sees your screen and finishes multi-step tasks."],
};
const TOTAL = Object.keys(PROJECTS).length;

// Every skill is a book. Spine colour = category, thickness = projects using it.
const ROWS = [
  {
    label: "Languages",
    color: "#172a44",
    accent: "#60a5fa",
    y: 4.45,
    books: [
      { name: "Python", used: ["gauntlet", "ich-segmentation-gan", "acute-pancreatitis", "pose-detection", "jarvis"] },
      { name: "TypeScript", used: ["git-mind", "code-vault", "acute-pancreatitis", "spatial-console", "spotlight"] },
      { name: "Java", used: ["resrvit"] },
      { name: "SQL", used: ["resrvit", "acute-pancreatitis"] },
      { name: "Rust", used: ["spotlight"] },
      { name: "Scala", used: ["resrvit"] },
      { name: "C++", used: [], note: "DSA & coursework" },
    ],
  },
  {
    label: "Frameworks",
    color: "#173322",
    accent: "#4ade80",
    y: 2.85,
    books: [
      { name: "React", used: ["git-mind", "code-vault", "acute-pancreatitis", "spatial-console", "spotlight"] },
      { name: "Node.js", used: ["git-mind", "code-vault"] },
      { name: "WebSockets", used: ["git-mind", "resrvit"] },
      { name: "FastAPI", used: ["acute-pancreatitis"] },
      { name: "Spring Boot", used: ["resrvit"] },
      { name: "Tauri", used: ["spotlight"] },
      { name: "Three.js", used: ["spatial-console"] },
    ],
  },
  {
    label: "AI & Data",
    color: "#5a1414",
    accent: "#a78bfa",
    y: 1.25,
    books: [
      { name: "LLM Agents", used: ["git-mind", "gauntlet", "jarvis", "spotlight"] },
      { name: "OpenCV", used: ["pose-detection", "jarvis"] },
      { name: "MongoDB", used: ["git-mind", "code-vault"] },
      { name: "PyTorch", used: ["ich-segmentation-gan"] },
      { name: "MediaPipe", used: ["spatial-console"] },
      { name: "scikit-learn", used: ["acute-pancreatitis"] },
      { name: "PostgreSQL", used: ["resrvit"] },
      { name: "Redis", used: ["git-mind"] },
    ],
  },
];

function tex(draw, w = 512, h = 512, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function bookSpine(name, color, count) {
  return tex((g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    const shade = g.createLinearGradient(0, 0, w, 0);
    shade.addColorStop(0, "rgba(0,0,0,0.28)");
    shade.addColorStop(0.5, "rgba(255,255,255,0.05)");
    shade.addColorStop(1, "rgba(0,0,0,0.28)");
    g.fillStyle = shade;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(0, 34, w, 2);
    g.fillRect(0, h - 36, w, 2);
    g.save();
    g.translate(w / 2, h / 2 - 20);
    g.rotate(-Math.PI / 2);
    g.fillStyle = "#f2f2f2";
    let size = 84;
    g.font = `400 ${size}px 'Instrument Serif', Georgia, serif`;
    while (g.measureText(name).width > h - 200 && size > 40) {
      size -= 2;
      g.font = `400 ${size}px 'Instrument Serif', Georgia, serif`;
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, 0, 4);
    g.restore();
    g.fillStyle = "rgba(242,242,242,0.85)";
    g.font = "500 44px 'DM Mono', monospace";
    g.textAlign = "center";
    g.fillText(count ? `×${count}` : "—", w / 2, h - 66);
  }, 160, 640);
}


function label(text, bg = "#f4efe4", fg = "#222", w = 320, h = 96, font = "600 40px system-ui, sans-serif") {
  return tex((g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 2);
  }, w, h);
}

export default function SkillsShelf({ dark, compact = false }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const darkRef = useRef(dark);
  const [card, setCard] = useState(null); // hover tooltip { data, kind, x, y, w }
  const [open, setOpen] = useState(null); // opened item { data, kind, fx, fy, cw, ch }
  const [phase, setPhase] = useState("fly"); // fly → closed → open → closing → fly
  const [filter, setFilter] = useState(null); // project id or null
  const [cubeMsg, setCubeMsg] = useState("");
  const [spread, setSpread] = useState(0); // which two-page spread is showing
  const [turning, setTurning] = useState(null); // { dir: 1 | -1, from }
  const filterRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    darkRef.current = dark;
    apiRef.current?.applyTheme(dark);
  }, [dark]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = "pan-y";

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Same three-quarter view as the hero desk, so it reads as the same room.
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
    const camEnd = new THREE.Vector3(4.8, 3.6, 9.8);
    const camStart = new THREE.Vector3(5.7, 4.2, 11.6);
    const lookAt = new THREE.Vector3(0.15, 2.95, -0.2);
    camera.position.copy(camStart);
    camera.lookAt(lookAt);

    const amb = new THREE.AmbientLight(0xa3b1c9, 0.35);
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -1 });
    key.shadow.radius = 6;
    const rim = new THREE.DirectionalLight(0x9fb4ff, 0.5);
    rim.position.set(-5, 5, -4);
    scene.add(amb, key, rim);

    const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.5, ...o });
    const mesh = (geo, mat, parent = scene) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // ── Floating shelves: desk-top material, desk edge strip ───────────────
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.7, roughness: 0.28 });
    const stripMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0xe5e7eb, emissiveIntensity: 0.75, toneMapped: false });
    const bracketMat = std(0x2b313b, { metalness: 0.9, roughness: 0.25 });
    const SHELVES = [4.45, 2.85, 1.25];
    SHELVES.forEach((y) => {
      const sm = mesh(new RoundedBoxGeometry(5.6, 0.12, 0.9, 3, 0.03), shelfMat);
      sm.position.set(0, y - 0.015, -0.18);
      const strip = mesh(new THREE.BoxGeometry(5.62, 0.022, 0.022), stripMat);
      strip.position.set(0, y - 0.015, 0.275);
      strip.castShadow = false;
      [-2.2, 2.2].forEach((x) => {
        const b = mesh(new THREE.BoxGeometry(0.05, 0.32, 0.05), bracketMat);
        b.position.set(x, y - 0.22, -0.6);
        const arm = mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), bracketMat);
        arm.position.set(x, y - 0.1, -0.42);
      });
    });

    // Soft shadow on the page below the stack, like the one under the desk.
    const shadowTex = tex((g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, "rgba(0,0,0,0.85)");
      grd.addColorStop(0.55, "rgba(0,0,0,0.35)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }, 256, 256);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.45 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.4), shadowMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0.2, -0.2);
    scene.add(ground);

    const items = []; // { group, data, kind, base, hoverOffset, row, col, mats, dim }
    const register = (group, data, kind, hoverOffset, row = -1, col = -1) => {
      group.userData.item = items.length;
      const mats = [];
      group.traverse((o) => {
        const list = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        list.forEach((m) => { if (m.color && !mats.find((x) => x.m === m)) mats.push({ m, c: m.color.clone() }); });
      });
      items.push({ group, data, kind, base: group.position.clone(), hoverOffset, row, col, mats, dim: 1 });
    };

    // ── Books on all three shelves ──────────────────────────────────────
    ROWS.forEach((row, ri) => {
      const START = -2.68;
      const END = 1.35; // leave room on the right for one decor item
      const raw = row.books.map((B) => 0.26 + B.used.length * 0.04);
      const gap = 0.02;
      const scale = (END - START - gap * raw.length - 0.08) / raw.reduce((a, b) => a + b, 0);
      let bx = START;
      row.books.forEach((B, i) => {
        const w = raw[i] * scale;
        const h = 1.12 + ((i * 37) % 3) * 0.07;
        const cloth = std(row.color, { roughness: 0.9, metalness: 0 });
        const pages = std(0xefe6d2, { roughness: 0.9, metalness: 0 });
        const spine = new THREE.MeshStandardMaterial({ map: bookSpine(B.name, row.color, B.used.length), roughness: 0.85, metalness: 0 });
        const g = new THREE.Group();
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.62), [cloth, cloth, pages, cloth, spine, cloth]);
        b.castShadow = b.receiveShadow = true;
        b.position.y = h / 2;
        g.add(b);
        g.position.set(bx + w / 2, row.y + 0.05, -0.2);
        scene.add(g);
        register(g, { ...B, color: row.accent, cloth: row.color }, row.label, new THREE.Vector3(0, 0.02, 0.3), ri, i);
        bx += w + 0.02;
      });
      const be = mesh(new THREE.BoxGeometry(0.035, 0.55, 0.5), bracketMat);
      be.position.set(bx + 0.03, row.y + 0.32, -0.2);
    });

    // Achievement trophy: 500+ DSA (top shelf, right)
    const gold = std(0xd4a52a, { metalness: 1, roughness: 0.22 });
    const trophy = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.44, 0.1, 0.34, 2, 0.02), std(0x151515, { metalness: 0.5 }), trophy).position.y = 0.05;
    mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.22, 16), gold, trophy).position.y = 0.21;
    const cup = mesh(new THREE.SphereGeometry(0.19, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd4a52a, { metalness: 1, roughness: 0.22, side: THREE.DoubleSide }), trophy);
    cup.rotation.x = Math.PI;
    cup.position.y = 0.52;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.075), new THREE.MeshBasicMaterial({ map: label("500+ SOLVED", "#151515", "#e2c25a", 320, 64, "600 30px 'DM Mono', monospace"), toneMapped: false }));
    plaque.position.set(0, 0.05, 0.171);
    trophy.add(plaque);
    trophy.position.set(2.1, 4.5, -0.12);
    trophy.scale.setScalar(1.35);
    scene.add(trophy);
    register(trophy, { name: "500+ solved", used: [], note: "500+ DSA problems across LeetCode and Code360. The reps behind everything else on this shelf.", special: "achievement", link: ["open LeetCode", "https://leetcode.com/u/Yuvraj-Malik/"] }, "Achievement", new THREE.Vector3(0, 0.05, 0.1));

    // Gaming headset on a stand (middle shelf, right)
    const headset = new THREE.Group();
    const hsMat = std(0x16181d, { metalness: 0.5, roughness: 0.35 });
    mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 32), hsMat, headset).position.y = 0.015;
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 12), hsMat, headset).position.y = 0.3;
    const band = mesh(new THREE.TorusGeometry(0.19, 0.028, 12, 32, Math.PI), hsMat, headset);
    band.position.y = 0.58;
    headset.userData.rings = [];
    [-1, 1].forEach((sx) => {
      const cupH = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 24), hsMat, headset);
      cupH.rotation.z = Math.PI / 2;
      cupH.position.set(sx * 0.19, 0.53, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 8, 24), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x4ade80, emissiveIntensity: 1.4, toneMapped: false }));
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx * 0.23, 0.53, 0);
      headset.add(ring);
      headset.userData.rings.push(ring);
    });
    headset.position.set(2.1, 2.9, -0.15);
    headset.scale.setScalar(1.3);
    scene.add(headset);
    register(headset, { name: "Gamer mode", used: [], note: "Off-duty: ranked matches, open-world chaos and one more game. Okay, two.", special: "gamer" }, "Loadout", new THREE.Vector3(0, 0.06, 0.1));

    // Mini Rubik's cube (bottom shelf, right)
    const rubik = new THREE.Group();
    // Standard scheme, one colour per side (box face order: +x, -x, +y, -y, +z, -z).
    const faces = [0xd62828, 0xf77f00, 0xf5f5f5, 0xfcbf49, 0x2a9d8f, 0x1d4ed8];
    const plastic = std(0x0d0d0f, { metalness: 0.2, roughness: 0.5 });
    const sticker = faces.map((c) => std(c, { metalness: 0.1, roughness: 0.35 }));
    for (let x = -1; x <= 1; x += 1) for (let y = -1; y <= 1; y += 1) for (let z = -1; z <= 1; z += 1) {
      const out = [x === 1, x === -1, y === 1, y === -1, z === 1, z === -1];
      const mats = out.map((o, k) => (o ? sticker[k] : plastic));
      const cubie = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.1, 0.1, 2, 0.015), mats);
      cubie.position.set(x * 0.105, y * 0.105, z * 0.105);
      cubie.castShadow = true;
      rubik.add(cubie);
    }
    const cubies = rubik.children.slice();
    const STEP = 0.105;
    const cube = { queue: [], cur: null };
    const AX = ["x", "y", "z"];
    const scrambleCube = () => {
      if (cube.cur || cube.queue.length) return;
      const moves = [];
      for (let k = 0; k < 8; k += 1) {
        let m;
        do m = { axis: AX[Math.floor(Math.random() * 3)], layer: Math.floor(Math.random() * 3) - 1, dir: Math.random() < 0.5 ? 1 : -1, dur: 150 };
        while (moves.length && moves[moves.length - 1].axis === m.axis && moves[moves.length - 1].layer === m.layer);
        moves.push(m);
      }
      cube.queue = [...moves, { pause: 550, msg: "solving…" }, ...moves.slice().reverse().map((m) => ({ ...m, dir: -m.dir, dur: 190 })), { done: true }];
      setCubeMsg("scrambled.");
    };
    const stepCube = (now) => {
      if (!cube.cur) {
        if (!cube.queue.length) return;
        const m = cube.queue.shift();
        if (m.done) {
          setCubeMsg("solved. debugging is the same skill, just slower.");
          setTimeout(() => setCubeMsg(""), 2600);
          return;
        }
        if (m.msg) setCubeMsg(m.msg);
        cube.cur = { ...m, start: now };
        if (!m.pause) {
          const pivot = new THREE.Group();
          rubik.add(pivot);
          cubies.filter((c) => Math.round(c.position[m.axis] / STEP) === m.layer).forEach((c) => pivot.attach(c));
          cube.cur.pivot = pivot;
        }
      }
      const c = cube.cur;
      const k = Math.min(1, (now - c.start) / (c.pause || c.dur));
      if (c.pivot) c.pivot.rotation[c.axis] = c.dir * (Math.PI / 2) * (1 - Math.pow(1 - k, 3));
      if (k >= 1) {
        if (c.pivot) {
          c.pivot.children.slice().forEach((ch) => {
            rubik.attach(ch);
            ch.position.set(Math.round(ch.position.x / STEP) * STEP, Math.round(ch.position.y / STEP) * STEP, Math.round(ch.position.z / STEP) * STEP);
            const e = new THREE.Euler().setFromQuaternion(ch.quaternion);
            const snap = (a) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
            ch.rotation.set(snap(e.x), snap(e.y), snap(e.z));
          });
          rubik.remove(c.pivot);
        }
        cube.cur = null;
      }
    };
    rubik.position.set(2.15, 1.42, -0.1);
    rubik.rotation.set(0.15, 0.6, 0.05);
    rubik.scale.setScalar(1.35);
    scene.add(rubik);
    register(rubik, { name: "3×3 cube", used: [], note: "click to scramble", special: "cube" }, "Desk toy", new THREE.Vector3(0, 0.08, 0.1));

    // ── Hover spotlight ─────────────────────────────────────────────────────
    const focus = new THREE.SpotLight(0xffffff, 0, 4, 0.32, 0.6, 1.5);
    focus.position.set(0, 5, 2.5);
    scene.add(focus, focus.target);

    // ── Theme ───────────────────────────────────────────────────────────────
    const applyTheme = (isDark) => {
      amb.intensity = isDark ? 0.35 : 0.9;
      key.intensity = isDark ? 0.9 : 1.6;
      shelfMat.color.set(isDark ? 0x15181e : 0xf3f1ec);
      stripMat.emissiveIntensity = isDark ? 0.75 : 0;
      if (!isDark) { stripMat.color.set(0x111111); stripMat.emissive.set(0x111111); }
      shadowMat.opacity = isDark ? 0.5 : 0.22;
    };
    applyTheme(darkRef.current);

    // ── Sizing ──────────────────────────────────────────────────────────────
    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      const asp = w / h;
      camera.fov = asp < 0.95 ? 40 / Math.max(asp, 0.6) : 34;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    // ── Pointer ─────────────────────────────────────────────────────────────
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let hovered = -1;
    let opened = -1;
    const groups = items.map((i) => i.group);
    const pick = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(groups, true)[0];
      if (!hit) return -1;
      let o = hit.object;
      while (o && o.userData.item == null) o = o.parent;
      return o ? o.userData.item : -1;
    };
    const onMove = (e) => {
      if (opened >= 0) return;
      const idx = pick(e);
      if (idx !== hovered) {
        hovered = idx;
        renderer.domElement.style.cursor = idx >= 0 ? "pointer" : "default";
      }
      if (idx >= 0) {
        const r = renderer.domElement.getBoundingClientRect();
        setCard({ data: items[idx].data, kind: items[idx].kind, x: e.clientX - r.left, y: e.clientY - r.top, w: r.width });
      } else setCard(null);
    };
    const onLeave = () => {
      if (opened >= 0) return;
      hovered = -1;
      setCard(null);
    };
    const close = () => {
      if (opened >= 0) items[opened].group.visible = true;
      opened = -1;
      hovered = -1;
      setOpen(null);
    };
    const onClick = (e) => {
      const idx = pick(e);
      if (idx < 0) return undefined;
      if (items[idx].data.special === "cube") {
        setCard(null);
        hovered = -1;
        scrambleCube();
        return undefined;
      }
      const r = renderer.domElement.getBoundingClientRect();
      const v = items[idx].group.position.clone();
      v.y += 0.6;
      v.project(camera);
      opened = idx;
      hovered = -1;
      setCard(null);
      setPhase("fly");
      setSpread(0);
      setTurning(null);
      setOpen({
        data: items[idx].data,
        kind: items[idx].kind,
        fx: ((v.x + 1) / 2) * r.width - r.width / 2,
        fy: ((1 - v.y) / 2) * r.height - r.height / 2,
        cw: r.width,
        ch: r.height,
      });
      // the shelf copy hides once the paper copy has taken off from it
      if (!items[idx].data.special) setTimeout(() => { if (opened === idx) items[idx].group.visible = false; }, 60);
      return undefined;
    };
    const el = renderer.domElement;
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("click", onClick);

    const PULL = new THREE.Vector3(0, 0.25, 0.75);
    // ── Loop ────────────────────────────────────────────────────────────────
    let visible = true;
    let introStart = null;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && introStart == null) introStart = performance.now();
    });
    io.observe(mount);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) camera.position.copy(camEnd);
    const clock = new THREE.Clock();
    const rgb = new THREE.Color();
    let raf;
    let last = 0;
    const tick = (now = 0) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      if (now - last < 33) return;
      last = now;
      const t = clock.getElapsedTime();
      const isDark = darkRef.current;

      // one-time camera ease-in, then still
      if (!reduced && introStart != null) {
        const k = Math.min(1, (now - introStart) / 1400);
        const e = 1 - Math.pow(1 - k, 3);
        camera.position.lerpVectors(camStart, camEnd, e);
        camera.lookAt(lookAt);
      }

      // hover/pin: lift the item, aim the spotlight at it
      const active = opened >= 0 ? opened : hovered;
      const act = active >= 0 ? items[active] : null;
      const proj = filterRef.current;
      items.forEach((it, i) => {
        const target = it.base.clone();
        let rotY = 0;
        const inProj = proj && it.data.used.includes(proj);
        if (i === opened && !it.data.special) {
          target.add(PULL);
          rotY = -0.55;
        } else if (i === active) target.add(it.hoverOffset);
        else if (inProj) target.z += 0.16;
        // neighbours on the same shelf lean out of the way
        if (act && act.row >= 0 && it.row === act.row && i !== active) target.x += it.col < act.col ? -0.035 : 0.035;
        it.group.position.lerp(target, 0.18);
        if (!it.data.special) it.group.rotation.y += (rotY - it.group.rotation.y) * 0.18;
        const want = proj && !inProj ? 0.22 : 1;
        if (Math.abs(want - it.dim) > 0.002) {
          it.dim += (want - it.dim) * 0.2;
          it.mats.forEach(({ m, c }) => m.color.copy(c).multiplyScalar(it.dim));
        }
      });
      stepCube(now);
      if (active >= 0) {
        const p = items[active].group.position;
        focus.target.position.copy(p);
        focus.position.set(p.x + 0.3, p.y + 2.2, 2.2);
        focus.intensity += ((isDark ? 14 : 8) - focus.intensity) * 0.25;
        if (items[active].data.special === "achievement") trophy.rotation.y += 0.04;
      } else {
        focus.intensity *= 0.75;
        trophy.rotation.y *= 0.9;
      }

      if (!reduced) {
        // edge strips: same slow RGB as the desk in dark mode
        if (isDark) {
          rgb.setHSL((t / 14) % 1, 0.9, 0.5);
          stripMat.emissive.copy(rgb);
          stripMat.color.copy(stripMat.emissive);
        }
        (headset.userData.rings || []).forEach((r) => { if (isDark) { r.material.emissive.copy(rgb); r.material.color.copy(rgb); } r.material.emissiveIntensity = isDark ? 1.2 : 0.2; });
      }
      renderer.render(scene, camera);
    };
    tick();
    const readyId = requestAnimationFrame(() => setReady(true));

    apiRef.current = { applyTheme, close };

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(readyId);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onClick);
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        mats.forEach((m) => {
          m.map?.dispose?.();
          m.dispose?.();
        });
      });
      pmrem.dispose();
      renderer.dispose();
      mount.removeChild(el);
      apiRef.current = null;
    };
  }, []);

  useEffect(() => { filterRef.current = filter; }, [filter]);

  // Book choreography: take off from the shelf → cover faces you → opens.
  useEffect(() => {
    if (!open) return undefined;
    if (open.data.special) return undefined;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let t2;
    const r1 = requestAnimationFrame(() => requestAnimationFrame(() => {
      if (reduced) { setPhase("open"); return; }
      setPhase("closed");
      t2 = setTimeout(() => setPhase("open"), 480);
    }));
    return () => { cancelAnimationFrame(r1); clearTimeout(t2); };
  }, [open]);

  const closeBook = () => {
    if (!open || phase === "closing") return;
    if (open.data.special) { apiRef.current?.close(); return; }
    setTurning(null);
    setPhase("closing");
    setTimeout(() => setPhase("fly"), 760);
    setTimeout(() => apiRef.current?.close(), 1180);
  };
  const closeRef = useRef(closeBook);
  const turnRef = useRef(() => {});
  useEffect(() => { closeRef.current = closeBook; });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key === "ArrowRight") turnRef.current(1);
      if (e.key === "ArrowLeft") turnRef.current(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ui = {
    bg: dark ? "rgba(12,14,18,0.94)" : "rgba(255,255,255,0.97)",
    page: dark ? "#12151b" : "#fbf8f2",
    text: dark ? "#e9e9e9" : "#141414",
    dim: dark ? "#8b8f97" : "#6b6b6b",
    line: dark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.09)",
    chip: dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
  };
  const colorOf = (d) => (d.special === "achievement" ? "#f5b942" : d.special ? "#4ade80" : d.color);
  const mono = "'DM Mono', monospace";
  const serif = "'Instrument Serif', Georgia, serif";
  const goTo = (id) => {
    closeBook();
    window.location.assign(`#${id}`);
    document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
  };

  // Book geometry (px) — sized to the panel so it works on phones too.
  const pageW = open ? Math.min(270, Math.floor((open.cw - 16) / 2)) : 0;
  const pageH = open ? Math.min(360, Math.floor(open.ch - 70), Math.floor(pageW * 1.36)) : 0;
  const isOpen = phase === "open";
  const bookT = !open ? "" :
    phase === "fly" ? `translate(${open.fx}px, ${open.fy}px) translateX(${-pageW / 2}px) scale(0.18) rotateY(-35deg)` :
    phase === "closed" || phase === "closing" ? `translateX(${-pageW / 2}px) rotateX(8deg) rotateY(-14deg)` :
    "translateX(0) rotateX(10deg)";
  // leaves flip one after another on open, and in reverse on close
  const LEAVES = 3;
  const leafDelay = (k) => (isOpen ? 90 + k * 110 : (LEAVES - k) * 70);
  const projOf = filter ? PROJECTS[filter] : null;

  // Pages: 0 = about the skill, then up to 3 projects per page, then a closing page.
  const perPage = pageH < 260 ? 1 : pageH < 320 ? 2 : 3;
  const used = open && !open.data.special ? open.data.used : [];
  const chunks = [];
  for (let k = 0; k < used.length; k += perPage) chunks.push(used.slice(k, k + perPage));
  if (!chunks.length) chunks.push([]);
  const pageCount = 1 + chunks.length;
  const spreads = Math.ceil(pageCount / 2);
  const canNext = spread < spreads - 1;
  const canPrev = spread > 0;
  const turnPage = (dir) => {
    if (!isOpen || turning) return;
    if (dir > 0 && !canNext) return;
    if (dir < 0 && !canPrev) return;
    setTurning({ dir, from: spread });
  };
  useEffect(() => { turnRef.current = turnPage; });
  const endTurn = () => {
    if (!turning) return;
    setSpread(turning.from + turning.dir);
    setTurning(null);
  };
  // What each static half shows while a page is mid-turn
  const leftN = turning?.dir < 0 ? 2 * (turning.from - 1) : 2 * spread;
  const rightN = turning?.dir > 0 ? 2 * (turning.from + 1) + 1 : 2 * spread + 1;
  // The turning leaf: front = a right-hand page, back = a left-hand page
  const leafFront = turning ? (turning.dir > 0 ? 2 * turning.from + 1 : 2 * (turning.from - 1) + 1) : 0;
  const leafBack = turning ? (turning.dir > 0 ? 2 * (turning.from + 1) : 2 * turning.from) : 0;

  const renderPage = (n, side) => {
    const ink = "#1d1b17", dim = "#5d5547", faint = "#7a705f";
    const num = <div style={{ position: "absolute", bottom: 5, left: 0, right: 0, textAlign: "center", fontFamily: serif, fontStyle: "italic", fontSize: 11, color: "#9a8f7a" }}>{n + 1}</div>;
    const corner = side === "r" && canNext && n === 2 * spread + 1 && !turning;
    const back = side === "l" && canPrev && n === 2 * spread && !turning;
    let body;
    if (n === 0) {
      body = (
        <>
          <div style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: faint }}>{open.kind}</div>
          <div style={{ fontFamily: serif, fontSize: Math.min(42, pageW / 6), lineHeight: 1.02, margin: "10px 0 14px", color: ink }}>{open.data.name}</div>
          <div style={{ width: 28, height: 2, background: open.data.cloth, marginBottom: 14 }} />
          {used.length > 0 ? (
            <>
              <div style={{ fontFamily: serif, fontSize: 46, lineHeight: 1, color: ink }}>{used.length}<span style={{ fontSize: 20, color: faint }}> / {TOTAL}</span></div>
              <div style={{ fontSize: 12, color: dim, marginTop: 4 }}>featured projects use it</div>
              {chunks.length > 1 && pageH >= 260 && <div style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: "0.1em", color: faint, marginTop: 12 }}>{chunks.length} pages →</div>}
            </>
          ) : (
            <div style={{ fontSize: 12.5, color: dim, lineHeight: 1.5 }}>{open.data.note}</div>
          )}
          <button onClick={closeBook} style={{ position: "absolute", left: 22, bottom: 24, background: "none", border: 0, padding: 0, cursor: "pointer", fontFamily: mono, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase", color: faint }}>× close · esc</button>
        </>
      );
    } else if (n <= chunks.length) {
      const list = chunks[n - 1];
      body = (
        <>
          <div style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: "0.16em", textTransform: "uppercase", color: faint, marginBottom: 6 }}>
            {n === 1 ? (used.length ? "Where I used it" : "Where I use it") : "Where I used it, cont."}
          </div>
          {list.length === 0 && <p style={{ fontSize: 13, lineHeight: 1.55, color: dim }}>Not in a featured project yet. {open.data.note}</p>}
          {list.map((id) => (
            <a key={id} href={`#${id}`} className="bk-proj" onClick={(e) => { e.preventDefault(); goTo(id); }}>
              <span className="bk-pn" style={{ fontFamily: serif, fontSize: 18, color: ink }}>{PROJECTS[id][0]} <span style={{ fontFamily: mono, fontSize: 11, color: faint }}>↗</span></span>
              <span style={{ display: "block", fontSize: 12, lineHeight: 1.45, color: dim, marginTop: 2 }}>{PROJECTS[id][1]}</span>
            </a>
          ))}
        </>
      );
    } else {
      body = (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 22, color: faint }}>fin.</div>
          <button onClick={closeBook} style={{ background: "none", border: 0, cursor: "pointer", fontFamily: mono, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase", color: faint }}>close book · esc</button>
        </div>
      );
    }
    return (
      <div style={{ position: "absolute", inset: 0, padding: side === "r" ? "18px 18px 44px 22px" : "20px 22px 44px 20px", overflow: "hidden" }}>
        {body}
        {num}
        {corner && (
          <>
            <button className="bk-corner" aria-label="Turn the page" onClick={() => turnPage(1)} />
            <button onClick={() => turnPage(1)} style={{ position: "absolute", right: 34, bottom: 24, background: "none", border: 0, padding: 0, cursor: "pointer", fontFamily: mono, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase", color: faint }}>turn page →</button>
          </>
        )}
        {back && (
          <button onClick={() => turnPage(-1)} aria-label="Previous page" style={{ position: "absolute", left: 20, bottom: 24, background: "none", border: 0, padding: 0, cursor: "pointer", fontFamily: mono, fontSize: 9.5, letterSpacing: "0.12em", textTransform: "uppercase", color: faint }}>← back</button>
        )}
      </div>
    );
  };

  return (
    <div style={{ position: "relative", width: "100%", ...(compact ? { position: "absolute", inset: 0 } : { aspectRatio: "16 / 9", minHeight: 360 }) }}>
      <style>{`
        .bk-face { position:absolute; inset:0; backface-visibility:hidden; -webkit-backface-visibility:hidden; overflow:hidden; }
        .bk-paper { background: linear-gradient(90deg, #e8dfcb 0%, #f4eddd 9%, #f6f0e2 100%); color:#1d1b17; }
        .bk-paper-l { background: linear-gradient(270deg, #e3d9c3 0%, #f2ebdb 9%, #f6f0e2 100%); color:#1d1b17; }
        .bk-proj { display:block; text-decoration:none; padding:8px 0; border-top:1px solid rgba(60,50,30,0.14); }
        .bk-proj:hover .bk-pn { text-decoration: underline; text-underline-offset: 3px; }
        .bk-corner { position:absolute; right:0; bottom:0; width:30px; height:30px; border:0; padding:0; cursor:pointer;
          background: linear-gradient(315deg, transparent 50%, #e2d7bf 50%, #f8f3e8 72%, #d9cdb2 100%);
          box-shadow: -2px -2px 5px rgba(60,40,10,0.18); border-top-left-radius: 2px; transition: width 220ms cubic-bezier(.16,1,.3,1), height 220ms cubic-bezier(.16,1,.3,1); }
        .bk-corner:hover, .bk-corner:focus-visible { width:44px; height:44px; outline:none; }
        @keyframes bk-turn-f { from { transform: translateZ(9px) rotateY(0deg); } to { transform: translateZ(9px) rotateY(-180deg); } }
        @keyframes bk-turn-b { from { transform: translateZ(9px) rotateY(-180deg); } to { transform: translateZ(9px) rotateY(0deg); } }
        @keyframes bk-shade { 0% { opacity: 0 } 50% { opacity: .55 } 100% { opacity: 0 } }
        .bk-turn { animation: 720ms cubic-bezier(.45,.05,.25,1) both; }
        .bk-turn-shade { animation: bk-shade 720ms ease both; }
        @media (prefers-reduced-motion: reduce) { .bk-turn, .bk-turn-shade { animation-duration: 1ms; } }
        .sk-pills { display:flex; gap:6px; overflow-x:auto; scrollbar-width:none; padding:1px; }
        .sk-pills::-webkit-scrollbar { display:none; }
        .sk-pill { flex:0 0 auto; font-family:${mono}; font-size:10px; letter-spacing:.12em; text-transform:uppercase; padding:6px 10px; border-radius:6px; cursor:pointer;
          border:1px solid ${ui.line}; background:${dark ? "rgba(14,17,22,0.6)" : "rgba(255,255,255,0.7)"}; color:${ui.dim}; transition: color 160ms, border-color 160ms, background 160ms; }
        .sk-pill:hover { color:${ui.text}; }
        .sk-pill[aria-pressed="true"] { color:${ui.text}; border-color:${dark ? "#4ade80" : "#16a34a"}; background:${dark ? "rgba(74,222,128,0.08)" : "rgba(22,163,74,0.07)"}; }
      `}</style>
      <div
        ref={mountRef}
        role="img"
        aria-label="Floating shelves of skill books: languages, frameworks, and AI and data tools, plus a DSA trophy, a gaming headset and a Rubik's cube. Pick a project to light up its stack, or click a book to open it and see the projects that use it."
        style={{ position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 500ms ease" }}
      />

      {/* Plain-text version for screen readers and search engines */}
      <ul style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
        {ROWS.map((row) => (
          <li key={row.label}>{row.label}: {row.books.map((bk) => `${bk.name}${bk.used.length ? ` (${bk.used.length} projects)` : ""}`).join(", ")}</li>
        ))}
      </ul>

      {/* Project filter */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 2 }}>
        <div className="sk-pills" role="toolbar" aria-label="Show the stack of a project">
          <button type="button" className="sk-pill" aria-pressed={!filter} onClick={() => setFilter(null)}>All</button>
          {Object.entries(PROJECTS).map(([id, [name]]) => (
            <button key={id} type="button" className="sk-pill" aria-pressed={filter === id} onClick={() => setFilter(filter === id ? null : id)}>{name}</button>
          ))}
        </div>
        <div style={{ minHeight: 18, marginTop: 8, fontSize: 12.5, color: ui.dim, display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
          {projOf && (
            <>
              <span>{projOf[1]}</span>
              <a href={`#${filter}`} onClick={(e) => { e.preventDefault(); goTo(filter); }} style={{ fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", textTransform: "uppercase", color: dark ? "#4ade80" : "#16a34a", textDecoration: "none", whiteSpace: "nowrap" }}>open project ↗</a>
            </>
          )}
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, bottom: 4, display: "flex", gap: 16, flexWrap: "wrap", fontFamily: mono, fontSize: 10, letterSpacing: "0.14em", textTransform: "uppercase", color: dark ? "#6f6f6f" : "#8a8a8a", pointerEvents: "none" }}>
        {ROWS.map((row) => (
          <span key={row.label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <i style={{ width: 8, height: 8, borderRadius: 2, background: row.color, outline: `1px solid ${row.accent}55`, display: "inline-block" }} />
            {row.label}
          </span>
        ))}
        <span>×N = projects</span>
      </div>

      {cubeMsg && (
        <div style={{ position: "absolute", right: 0, bottom: 28, zIndex: 3, fontFamily: mono, fontSize: 10.5, letterSpacing: "0.1em", color: dark ? "#4ade80" : "#16a34a", pointerEvents: "none" }}>
          ● {cubeMsg}
        </div>
      )}

      {card && !open && (
        <div style={{
          position: "absolute", left: Math.max(8, Math.min(card.x + 16, card.w - 250)), top: Math.max(card.y - 48, 52), zIndex: 3, whiteSpace: "nowrap",
          background: ui.bg, color: ui.text, borderRadius: 8, padding: "7px 11px", pointerEvents: "none",
          border: `1px solid ${colorOf(card.data)}66`, boxShadow: "0 10px 24px rgba(0,0,0,0.3)", backdropFilter: "blur(10px)",
        }}>
          <span style={{ fontFamily: serif, fontSize: 18 }}>{card.data.name}</span>
          <span style={{ fontFamily: mono, fontSize: 10, letterSpacing: "0.12em", textTransform: "uppercase", color: colorOf(card.data), marginLeft: 8 }}>
            {card.data.special === "cube" ? "click to scramble" : card.data.special ? "click" : `×${card.data.used.length} · click to open`}
          </span>
        </div>
      )}

      {open && (
        <div
          onClick={closeBook}
          style={{ position: "absolute", inset: 0, zIndex: 4, background: dark ? "rgba(8,10,14,0.5)" : "rgba(255,253,249,0.5)", backdropFilter: "blur(2px)",
            opacity: phase === "fly" && !open.data.special ? 0 : 1, transition: "opacity 380ms ease" }}
        />
      )}

      {/* Trophy / headset: a small note card */}
      {open && open.data.special && (
        <div role="dialog" aria-label={open.data.name} style={{
          position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 5, width: "min(300px, 90%)",
          background: ui.bg, color: ui.text, borderRadius: 10, padding: "18px 18px 14px", border: `1px solid ${colorOf(open.data)}66`,
          boxShadow: "0 24px 50px rgba(0,0,0,0.4)", fontFamily: "'Instrument Sans', system-ui, sans-serif",
        }}>
          <div style={{ fontFamily: mono, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: colorOf(open.data) }}>
            {open.data.special === "achievement" ? "Achievement" : "Off-duty"}
          </div>
          <div style={{ fontFamily: serif, fontSize: 30, margin: "6px 0 8px" }}>{open.data.name}</div>
          <p style={{ fontSize: 13, lineHeight: 1.55, color: ui.dim, margin: 0 }}>{open.data.note}</p>
          {open.data.link && (
            <a href={open.data.link[1]} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", marginTop: 12, fontFamily: mono, fontSize: 10.5, letterSpacing: "0.12em", textTransform: "uppercase", color: colorOf(open.data), textDecoration: "none" }}>
              {open.data.link[0]} ↗
            </a>
          )}
          <button onClick={closeBook} aria-label="Close" style={{ position: "absolute", top: 8, right: 10, background: "none", border: 0, color: ui.dim, fontSize: 18, cursor: "pointer" }}>×</button>
        </div>
      )}

      {/* The book */}
      {open && !open.data.special && (
        <div style={{ position: "absolute", inset: 0, zIndex: 5, perspective: 1700, pointerEvents: "none" }}>
          <div
            role="dialog"
            aria-label={`${open.data.name}: projects that use it`}
            style={{
              position: "absolute", left: "50%", top: "50%", width: pageW * 2, height: pageH, marginLeft: -pageW, marginTop: -pageH / 2 + 10,
              transformStyle: "preserve-3d", transform: bookT, pointerEvents: "auto",
              opacity: phase === "fly" ? 0 : 1,
              transition: phase === "fly"
                ? "transform 420ms cubic-bezier(.5,0,.75,0), opacity 300ms ease 120ms"
                : "transform 560ms cubic-bezier(.16,1,.3,1), opacity 160ms ease",
              fontFamily: "'Instrument Sans', system-ui, sans-serif",
            }}
          >
            {/* shadow the open book casts */}
            <div style={{ position: "absolute", left: isOpen ? "2%" : "52%", right: "2%", bottom: -22, height: 26, borderRadius: "50%", background: "rgba(0,0,0,0.45)", filter: "blur(14px)", transform: "translateZ(-2px)", transition: "left 700ms cubic-bezier(.16,1,.3,1)" }} />

            {/* back cover, peeking out round the pages */}
            <div style={{ position: "absolute", left: isOpen ? -6 : pageW - 2, right: -6, top: -6, bottom: -6, borderRadius: isOpen ? 6 : "2px 6px 6px 2px", background: open.data.cloth, transform: "translateZ(-1px)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)", transition: "left 700ms cubic-bezier(.16,1,.3,1)" }} />

            {/* right page: the projects */}
            <div className="bk-paper" style={{ position: "absolute", left: pageW, top: 0, width: pageW, height: pageH, borderRadius: "0 3px 3px 0", transform: "translateZ(0px)",
              boxShadow: "1px 0 0 #e2d8c2, 2px 0 0 #d4c9b0, 3px 0 0 #e2d8c2, 4px 1px 0 #cfc3a8, inset 16px 0 18px -14px rgba(60,40,10,0.35)" }}>
              {renderPage(rightN, "r")}
            </div>

            {/* leaves: blank ones flutter past, the last one carries the left page */}
            {Array.from({ length: LEAVES }).map((_, k) => {
              const last = k === LEAVES - 1;
              const z = LEAVES - k; // 3,2,1 → stacked under the cover when closed
              return (
                <div key={k} style={{
                  position: "absolute", left: pageW, top: 0, width: pageW, height: pageH, transformOrigin: "left center", transformStyle: "preserve-3d",
                  transform: `rotateY(${isOpen ? -180 : 0}deg) translateZ(${z * 0.6}px)`,
                  transition: `transform ${isOpen ? 640 : 420}ms cubic-bezier(.45,.05,.25,1) ${leafDelay(k)}ms`,
                }}>
                  <div className="bk-face bk-paper" style={{ borderRadius: "0 3px 3px 0" }} />
                  <div className="bk-face bk-paper-l" style={{ transform: "rotateY(180deg)", borderRadius: "3px 0 0 3px", boxShadow: "inset -16px 0 18px -14px rgba(60,40,10,0.35)" }}>
                    {last && renderPage(0, "l")}
                  </div>
                </div>
              );
            })}

            {/* left page on later spreads (sits over the first left page) */}
            {isOpen && leftN > 0 && (
              <div className="bk-paper-l" style={{ position: "absolute", left: 0, top: 0, width: pageW, height: pageH, borderRadius: "3px 0 0 3px", transform: "translateZ(6px)", boxShadow: "inset -16px 0 18px -14px rgba(60,40,10,0.35)" }}>
                {renderPage(leftN, "l")}
              </div>
            )}

            {/* the page being turned */}
            {isOpen && turning && (
              <div
                className="bk-turn"
                onAnimationEnd={(e) => { if (e.target === e.currentTarget) endTurn(); }}
                style={{ position: "absolute", left: pageW, top: 0, width: pageW, height: pageH, transformOrigin: "left center", transformStyle: "preserve-3d",
                  animationName: turning.dir > 0 ? "bk-turn-f" : "bk-turn-b" }}
              >
                <div className="bk-face bk-paper" style={{ borderRadius: "0 3px 3px 0", boxShadow: "inset 16px 0 18px -14px rgba(60,40,10,0.35)" }}>
                  {renderPage(leafFront, "r")}
                  <div className="bk-turn-shade" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(40,25,5,0.0), rgba(40,25,5,0.35))", pointerEvents: "none" }} />
                </div>
                <div className="bk-face bk-paper-l" style={{ transform: "rotateY(180deg)", borderRadius: "3px 0 0 3px", boxShadow: "inset -16px 0 18px -14px rgba(60,40,10,0.35)" }}>
                  {renderPage(leafBack, "l")}
                  <div className="bk-turn-shade" style={{ position: "absolute", inset: 0, background: "linear-gradient(270deg, rgba(40,25,5,0.0), rgba(40,25,5,0.35))", pointerEvents: "none" }} />
                </div>
              </div>
            )}

            {/* front cover */}
            <div style={{
              position: "absolute", left: pageW - 2, top: -6, width: pageW + 8, height: pageH + 12, transformOrigin: "2px center", transformStyle: "preserve-3d",
              transform: `rotateY(${isOpen ? -180 : 0}deg) translateZ(${(LEAVES + 1) * 0.6}px)`,
              transition: `transform ${isOpen ? 760 : 520}ms cubic-bezier(.45,.05,.25,1) ${isOpen ? 0 : LEAVES * 70 + 120}ms`,
            }}>
              <div className="bk-face" style={{
                borderRadius: "2px 6px 6px 2px", background: `linear-gradient(90deg, rgba(0,0,0,0.35) 0, rgba(255,255,255,0.08) 10px, rgba(0,0,0,0.12) 16px, transparent 24px), ${open.data.cloth}`,
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08), inset 0 0 40px rgba(0,0,0,0.35)", color: "#f2f2f2",
              }}>
                <div style={{ position: "absolute", inset: "14px 14px 14px 30px", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 3, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 12 }}>
                  <div style={{ fontFamily: mono, fontSize: 9.5, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.65 }}>{open.kind}</div>
                  <div style={{ fontFamily: serif, fontSize: Math.min(46, pageW / 5.2), lineHeight: 1.02, margin: "14px 0" }}>{open.data.name}</div>
                  <div style={{ width: 26, height: 1, background: "rgba(255,255,255,0.4)", marginBottom: 12 }} />
                  <div style={{ fontFamily: mono, fontSize: 11, letterSpacing: "0.12em", opacity: 0.75 }}>{open.data.used.length ? `×${open.data.used.length}` : "—"}</div>
                  <div style={{ position: "absolute", bottom: 10, fontFamily: mono, fontSize: 8.5, letterSpacing: "0.2em", textTransform: "uppercase", opacity: 0.45 }}>Y. Malik</div>
                </div>
              </div>
              {/* inside of the cover (endpaper) */}
              <div className="bk-face" style={{ transform: "rotateY(180deg)", borderRadius: "6px 2px 2px 6px", background: open.data.cloth, boxShadow: "inset 0 0 0 6px rgba(0,0,0,0.0)" }}>
                <div style={{ position: "absolute", inset: 6, background: "#e9e0cb", borderRadius: 2 }} />
              </div>
            </div>

            {/* spine shadow down the gutter */}
            <div style={{ position: "absolute", left: pageW - 10, width: 20, top: 0, bottom: 0, background: "linear-gradient(90deg, transparent, rgba(40,25,5,0.28), transparent)", transform: "translateZ(3px)", opacity: isOpen ? 1 : 0, transition: "opacity 300ms ease 500ms", pointerEvents: "none" }} />
          </div>
        </div>
      )}
    </div>
  );
}
