import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// ─────────────────────────────────────────────────────────────────────────────
// A 3D study desk. Every object can be dragged; the layout is saved per visitor
// in localStorage and restored on their next visit. Lamp = theme switch,
// laptop = projects, wall cards = journey, sticky notes = easter eggs.
// ─────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "desk-layout-v7";
const DESK = { w: 4.6, d: 2.0, y: 1.5 }; // desk top size + height
const WALL_Z = -1.55; // the plane the wall items float on
const BOARD = { x: -1.3, y: 3.38, w: 2.7, h: 1.8 }; // blackboard on the wall
const BOARD_Z = WALL_Z + 0.03;

// Default positions. Desk items: [x, z, rotY]. Wall + board items: [x, y].
const DEFAULTS = {
  laptop: [-1.15, 0.1, 0.45],
  mug: [0.3, 0.5, 0],
  lamp: [1.65, -0.5, 0],
  books: [1.05, 0.55, 0.12],
  controller: [-0.3, 0.68, -0.25],
  cardLead: [1.2, 3.85],
  cardAura: [1.2, 3.25],
  cardSkill: [1.2, 2.65],
  n1: [-2.15, 3.72],
  n2: [-1.3, 3.74],
  n3: [-0.45, 3.7],
  n4: [-2.15, 2.92],
  n5: [-1.3, 2.94],
  reset: [-0.45, 2.92],
};

// Sticky notes on the blackboard: [label on the note, message when clicked, colour]
const NOTES = {
  n1: ["works on|my machine", "It works on my machine. And now, apparently, on yours too.", "#fde68a"],
  n2: ["99 bugs|in the code", "99 little bugs in the code. Patched one. 127 little bugs in the code.", "#fbcfe8"],
  n3: ["TODO:|sleep", "TODO: sleep. Priority: low. Status: won’t fix.", "#bfdbfe"],
  n4: ["git push|--force", "Relax, it was my own branch. Probably.", "#fed7aa"],
  n5: ["don’t|touch this", "Nobody knows why this works. Including me. Shipped anyway.", "#e9d5ff"],
};

function loadLayout() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") return raw;
  } catch {
    /* storage blocked or corrupt */
  }
  return null;
}

function canvasTexture(draw, w = 1024, h = 640) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function themeColors(dark) {
  return dark
    ? {
        deskTop: 0x15181e, deskLeg: 0x101317, edge: 0xe5e7eb, edgeI: 0.55,
        cardBg: "rgba(14,17,22,0.92)", cardText: "#f2f2f2", cardSub: "#9ca3af", cardLine: "rgba(255,255,255,0.14)",
        shadow: 0.7, amb: 0.35, key: 0.9, wall: 0x151a21, board: 0x1d2a24, frame: 0x2b313b,
      }
    : {
        deskTop: 0xf3f1ec, deskLeg: 0xd9d5cc, edge: 0x111111, edgeI: 0.0,
        cardBg: "rgba(255,255,255,0.96)", cardText: "#0a0a0a", cardSub: "#6b6b6b", cardLine: "rgba(0,0,0,0.1)",
        shadow: 0.22, amb: 0.9, key: 1.6, wall: 0xe6e1d7, board: 0x2c3a33, frame: 0xb9b2a5,
      };
}

function roleCard(title, sub, accent, t) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = t.cardBg;
    g.beginPath();
    g.roundRect(4, 4, w - 8, h - 8, 28);
    g.fill();
    g.strokeStyle = t.cardLine;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = accent;
    g.beginPath();
    g.arc(70, 84, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = t.cardSub;
    g.font = "500 34px 'DM Mono', monospace";
    g.fillText(sub.toUpperCase(), 100, 96);
    g.fillStyle = t.cardText;
    g.font = "400 78px 'Instrument Serif', Georgia, serif";
    g.fillText(title, 56, 205);
    g.fillStyle = t.cardSub;
    g.font = "400 30px 'DM Mono', monospace";
    g.fillText("journey →", w - 230, 262);
  }, 1024, 300);
}

function laptopScreen() {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#07090c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(0, 0, w, 54);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(34 + i * 30, 27, 9, 0, 7);
      g.fill();
    });
    g.font = "500 30px 'DM Mono', monospace";
    g.fillStyle = "#8a8f98";
    g.fillText("yuvraj@portfolio ~/projects", 150, 37);
    g.font = "400 66px 'Instrument Serif', Georgia, serif";
    g.fillStyle = "#f2f2f2";
    g.fillText("10 projects.", 56, 170);
    g.fillStyle = "#8a8f98";
    g.fillText("All with numbers.", 56, 245);
    g.font = "400 34px 'DM Mono', monospace";
    g.fillStyle = "#b9bec6";
    ["git-mind      14/14", "gauntlet      48% → 4%", "zelo          <1 ms"].forEach((l, i) =>
      g.fillText(l, 56, 340 + i * 54),
    );
    g.fillStyle = "#4ade80";
    g.fillText("open projects →", 56, 560);
  });
}

function stickyNote(text, color) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = color;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,0.07)";
    g.fillRect(0, 0, w, 46);
    const lines = text.split("|");
    // Largest font that fits the widest line, so every note is readable at a glance.
    let size = 104;
    g.font = `700 ${size}px 'Segoe UI', system-ui, -apple-system, sans-serif`;
    const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
    while (widest() > w - 56 && size > 48) {
      size -= 4;
      g.font = `700 ${size}px 'Segoe UI', system-ui, -apple-system, sans-serif`;
    }
    g.fillStyle = "#111";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lh = size * 1.12;
    const top = h / 2 + 18 - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => g.fillText(l, w / 2, top + i * lh));
  }, 512, 512);
}

// Gaming-laptop keyboard: dark keys with a soft white backlight.
function keyboardTexture() {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#0c0d10";
    g.fillRect(0, 0, w, h);
    const rows = [14, 14, 13, 12, 11];
    const kh = (h - 70) / 6;
    rows.forEach((n, r) => {
      const kw = (w - 60) / n;
      for (let i = 0; i < n; i += 1) {
        const x = 30 + i * kw;
        const y = 24 + r * (kh + 6);
        g.shadowColor = "rgba(220,235,255,0.9)";
        g.shadowBlur = 10;
        g.fillStyle = "#1b1d22";
        g.beginPath();
        g.roundRect(x + 4, y, kw - 8, kh, 6);
        g.fill();
        g.shadowBlur = 0;
        g.fillStyle = "rgba(225,238,255,0.55)";
        g.fillRect(x + kw / 2 - 6, y + kh / 2 - 2, 12, 4);
      }
    });
    // space bar row
    const y = 24 + 5 * (kh + 6);
    g.shadowColor = "rgba(220,235,255,0.9)";
    g.shadowBlur = 10;
    g.fillStyle = "#1b1d22";
    g.beginPath();
    g.roundRect(w * 0.28, y, w * 0.44, kh, 6);
    g.fill();
  }, 1024, 440);
}

// Original "wizard academy" mug wrap: deep maroon, gold bands, a star-and-crescent crest.
function mugWrapTexture() {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#5a1414";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c9a227";
    g.fillRect(0, 18, w, 10);
    g.fillRect(0, h - 28, w, 10);
    g.fillStyle = "rgba(201,162,39,0.35)";
    g.fillRect(0, 34, w, 3);
    g.fillRect(0, h - 37, w, 3);
    // Yuvraj's YM monogram (as in the preloader): upright Y, italic M.
    const ym = (cx) => {
      const cy = h / 2 + 34;
      g.textBaseline = "alphabetic";
      g.textAlign = "right";
      g.fillStyle = "#e3c14f";
      g.font = "400 150px 'Instrument Serif', Georgia, serif";
      g.fillText("Y", cx + 4, cy);
      g.textAlign = "left";
      g.fillStyle = "rgba(227,193,79,0.62)";
      g.font = "italic 400 150px 'Instrument Serif', Georgia, serif";
      g.fillText("M", cx - 8, cy);
    };
    ym(w * 0.25);
    ym(w * 0.75);
    g.textAlign = "center";
    g.fillStyle = "rgba(216,180,64,0.85)";
    g.font = "italic 400 30px 'Instrument Serif', Georgia, serif";
    g.fillText("mischief compiled", w / 2, h - 50);
  }, 1024, 340);
}

// Full-screen message on the laptop (used when a sticky note is clicked).
function laptopMessage(label, msg) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#07090c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,255,255,0.06)";
    g.fillRect(0, 0, w, 54);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(34 + i * 30, 27, 9, 0, 7);
      g.fill();
    });
    g.font = "500 30px 'DM Mono', monospace";
    g.fillStyle = "#8a8f98";
    g.fillText(`note: ${label.replace("|", " ")}`, 150, 37);
    // word-wrap the message in a big serif
    let size = 96;
    const wrap = () => {
      g.font = `400 ${size}px 'Instrument Serif', Georgia, serif`;
      const words = msg.split(" ");
      const out = [];
      let line = "";
      words.forEach((wd) => {
        const test = line ? `${line} ${wd}` : wd;
        if (g.measureText(test).width > w - 112) {
          out.push(line);
          line = wd;
        } else line = test;
      });
      if (line) out.push(line);
      return out;
    };
    let lines = wrap();
    while (lines.length * size * 1.15 > h - 170 && size > 48) {
      size -= 4;
      lines = wrap();
    }
    g.fillStyle = "#f2f2f2";
    const lh = size * 1.18;
    const top = 54 + (h - 54 - 70) / 2 - ((lines.length - 1) * lh) / 2 + size * 0.35;
    lines.forEach((l, i) => g.fillText(l, 56, top + i * lh));
    g.font = "400 28px 'DM Mono', monospace";
    g.fillStyle = "#4ade80";
    g.fillText("back to projects in a moment…", 56, h - 40);
  });
}

export default function DeskScene({ dark, setDark, onReady }) {
  const mountRef = useRef(null);
  const apiRef = useRef(null);
  const [toast, setToast] = useState("");
  const [ready, setReady] = useState(false);
  const toastTimer = useRef(null);
  const darkRef = useRef(dark);
  const setDarkRef = useRef(setDark);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    darkRef.current = dark;
    setDarkRef.current = setDark;
    apiRef.current?.applyTheme(dark);
  }, [dark, setDark]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const say = (msg) => {
      setToast(msg);
      clearTimeout(toastTimer.current);
      clearTimeout(screenTimer);
      toastTimer.current = setTimeout(() => setToast(""), 3200);
    };

    // ── Renderer / scene / camera ────────────────────────────────────────────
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

    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 60);
    const camBase = new THREE.Vector3(5.0, 4.0, 6.4);
    const lookAt = new THREE.Vector3(0.35, 1.82, -0.3);

    const amb = new THREE.AmbientLight(0xa3b1c9, 0.35);
    const key = new THREE.DirectionalLight(0xffffff, 0.9);
    key.position.set(4, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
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

    // Soft contact shadow under the desk (a blurred radial texture, so the
    // site's own background shows through and there are no hard edges).
    const shadowTex = canvasTexture((g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, "rgba(0,0,0,0.85)");
      grd.addColorStop(0.55, "rgba(0,0,0,0.35)");
      grd.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }, 256, 256);
    const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), shadowMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.002;
    scene.add(ground);

    // ── Desk ─────────────────────────────────────────────────────────────────
    const deskTopMat = std(0x15181e, { metalness: 0.7, roughness: 0.28 });
    const deskLegMat = std(0x101317, { metalness: 0.8, roughness: 0.3 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0xe5e7eb, emissiveIntensity: 0.55 });
    // RGB, dark mode only: desk edge strip, a soft glow under the desk, the
    // keyboard backlight and a halo behind the blackboard, all on one slow cycle.
    const rgbColor = new THREE.Color();
    edgeMat.toneMapped = false; // keep the strip's colour saturated
    // soft coloured pool of light on the floor under the desk
    const floorGlowTex = canvasTexture((g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      grd.addColorStop(0, "rgba(255,255,255,0.85)");
      grd.addColorStop(0.5, "rgba(255,255,255,0.3)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }, 256, 256);
    const underGlow = new THREE.MeshBasicMaterial({ map: floorGlowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.8), underGlow);
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, 0.004, 0.1);
    scene.add(floorGlow);
    const top = mesh(new RoundedBoxGeometry(DESK.w, 0.09, DESK.d, 4, 0.035), deskTopMat);
    top.position.set(0, DESK.y, 0);
    const edge = mesh(new RoundedBoxGeometry(DESK.w + 0.02, 0.018, DESK.d + 0.02, 2, 0.009), edgeMat);
    edge.position.set(0, DESK.y - 0.05, 0);
    edge.castShadow = false;
    [-1, 1].forEach((s) => {
      const leg = mesh(new RoundedBoxGeometry(0.1, DESK.y - 0.05, DESK.d - 0.25, 3, 0.03), deskLegMat);
      leg.position.set(s * (DESK.w / 2 - 0.25), (DESK.y - 0.05) / 2, 0);
    });
    const bar = mesh(new THREE.BoxGeometry(DESK.w - 0.5, 0.05, 0.05), deskLegMat);
    bar.position.set(0, 0.35, -DESK.d / 2 + 0.25);

    // ── Draggable objects ────────────────────────────────────────────────────
    const items = {}; // id -> { group, kind: 'desk'|'wall', onClick }
    // `half` keeps an item inside its surface; `shape` stops items overlapping.
    // Desk items use circles on the x/z plane; wall items use boxes on x/y.
    const register = (id, group, kind, onClick, half = 0.2, shape = null) => {
      group.userData.itemId = id;
      items[id] = { group, kind, onClick, half, shape: shape || { r: half } };
    };

    let keyboardMat = null;

    // Laptop
    const laptop = new THREE.Group();
    // Black gaming-laptop chassis (thicker base, angular rear vents, backlit keys)
    const alu = std(0x17191d, { metalness: 0.75, roughness: 0.32 });
    const base = mesh(new RoundedBoxGeometry(1.24, 0.05, 0.84, 3, 0.012), alu, laptop);
    base.position.y = 0.026;
    const vent = mesh(new THREE.BoxGeometry(1.0, 0.03, 0.04), std(0x0b0c0e, { metalness: 0.4, roughness: 0.6 }), laptop);
    vent.position.set(0, 0.03, -0.42);
    const keys = mesh(new THREE.PlaneGeometry(1.04, 0.44), new THREE.MeshStandardMaterial({ map: keyboardTexture(), emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0, roughness: 0.7 }), laptop);
    keys.material.emissiveMap = keys.material.map;
    keys.rotation.x = -Math.PI / 2;
    keys.position.set(0, 0.052, -0.02);
    const pad = mesh(new THREE.PlaneGeometry(0.36, 0.2), std(0x101215, { metalness: 0.5, roughness: 0.4 }), laptop);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.052, 0.3);
    keyboardMat = keys.material;
    const lid = new THREE.Group();
    lid.position.set(0, 0.04, -0.4);
    lid.rotation.x = -0.26;
    laptop.add(lid);
    mesh(new RoundedBoxGeometry(1.24, 0.8, 0.024, 3, 0.01), alu, lid).position.y = 0.39;
    const projectsTex = laptopScreen();
    const screenMat = new THREE.MeshBasicMaterial({ map: projectsTex, toneMapped: false });
    const screen = mesh(new THREE.PlaneGeometry(1.12, 0.7), screenMat, lid);
    let screenTimer = null;
    let msgTex = null;
    const showOnLaptop = (label, msg) => {
      clearTimeout(screenTimer);
      msgTex?.dispose();
      msgTex = laptopMessage(label, msg);
      screenMat.map = msgTex;
      screenMat.needsUpdate = true;
      // enough time to read it comfortably
      screenTimer = setTimeout(() => {
        screenMat.map = projectsTex;
        screenMat.needsUpdate = true;
      }, 4500 + msg.length * 45);
    };
    screen.position.set(0, 0.4, 0.0145);
    screen.castShadow = false;
    laptop.scale.setScalar(1.3);
    scene.add(laptop);
    register("laptop", laptop, "desk", () => {
      say("Opening projects…");
      document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
    }, 0.78, { box: { hx: 0.8, hz: 0.68, oz: -0.12 } });

    // Mug + steam
    const mug = new THREE.Group();
    const ceramic = std(0x5a1414, { metalness: 0.05, roughness: 0.35 });
    const wrap = new THREE.MeshStandardMaterial({ map: mugWrapTexture(), metalness: 0.1, roughness: 0.35 });
    const body = mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.34, 64, 1, true), wrap, mug);
    body.position.y = 0.17;
    body.rotation.y = Math.PI / 2;
    mesh(new THREE.CircleGeometry(0.135, 48), ceramic, mug).rotation.x = Math.PI / 2;
    const gold = std(0xc9a227, { metalness: 1, roughness: 0.25 });
    const rimRing = mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 64), gold, mug);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.34;
    const inner = mesh(new THREE.CylinderGeometry(0.142, 0.13, 0.33, 48, 1, true), std(0xf3ead8, { metalness: 0, roughness: 0.5, side: THREE.BackSide }), mug);
    inner.position.y = 0.175;
    const handle = mesh(new THREE.TorusGeometry(0.08, 0.022, 12, 32), gold, mug);
    handle.position.set(0.19, 0.18, 0);
    const coffee = mesh(new THREE.CircleGeometry(0.135, 32), std(0x3b2414, { metalness: 0, roughness: 0.15 }), mug);
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.3;
    const steam = [];
    for (let i = 0; i < 4; i += 1) {
      const s = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xc7d0db, transparent: true, opacity: 0.2, depthWrite: false }),
      );
      mug.add(s);
      steam.push(s);
    }
    scene.add(mug);
    let cups = 3;
    register("mug", mug, "desk", () => {
      cups += 1;
      showOnLaptop("coffee", `Coffee #${cups}. Refilled. Productivity up 12%, hands slightly shakier.`);
    }, 0.2, { r: 0.24 });

    // Lamp (theme switch)
    const lamp = new THREE.Group();
    const lampMat = std(0x2b313b, { metalness: 0.9, roughness: 0.25 });
    mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.05, 48), lampMat, lamp).position.y = 0.03;
    const rod = (a, b) => {
      const d = new THREE.Vector3().subVectors(b, a);
      const m = mesh(new THREE.CylinderGeometry(0.02, 0.02, d.length(), 16), lampMat, lamp);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    };
    const J0 = new THREE.Vector3(0, 0.05, 0);
    const J1 = new THREE.Vector3(0.18, 1.1, 0.05);
    const J2 = new THREE.Vector3(-0.52, 1.2, 0.25);
    rod(J0, J1);
    rod(J1, J2);
    mesh(new THREE.SphereGeometry(0.04, 16, 16), lampMat, lamp).position.copy(J1);
    const shade = mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.22, 48, 1, true), std(0x2b313b, { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide }), lamp);
    shade.position.set(J2.x, J2.y - 0.08, J2.z);
    shade.rotation.z = -0.35;
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0x3a4250, emissive: 0xfff0c8, emissiveIntensity: 0 });
    const bulb = mesh(new THREE.SphereGeometry(0.062, 24, 24), bulbMat, lamp);
    bulb.position.set(J2.x - 0.03, J2.y - 0.17, J2.z);
    const spot = new THREE.SpotLight(0xffe2a8, 0, 7, 0.85, 0.6, 1.3);
    spot.position.set(J2.x, J2.y - 0.15, J2.z);
    spot.castShadow = true;
    spot.shadow.mapSize.set(512, 512);
    lamp.add(spot);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(-1.0, -1.3, 0.6);
    lamp.add(spotTarget);
    spot.target = spotTarget;
    scene.add(lamp);
    register("lamp", lamp, "desk", () => {
      const next = !darkRef.current;
      setDarkRef.current?.(next);
      showOnLaptop("lamp", next ? "Lamp on. Night mode. The best bugs get fixed after midnight." : "Lamp off. Daylight mode. Briefly touching grass.");
    }, 0.25, { r: 0.3 });

    // Game controller
    const pad3 = new THREE.Group();
    const padMat = std(0x0e0f12, { metalness: 0.45, roughness: 0.35 });
    const shell = mesh(new RoundedBoxGeometry(0.44, 0.07, 0.22, 4, 0.03), padMat, pad3);
    shell.position.y = 0.05;
    [-1, 1].forEach((sx) => {
      const grip = mesh(new THREE.SphereGeometry(0.1, 24, 16), padMat, pad3);
      grip.scale.set(0.9, 0.55, 1.35);
      grip.position.set(sx * 0.19, 0.045, 0.08);
      grip.rotation.y = sx * 0.35;
    });
    const stickMat = std(0xc9a227, { metalness: 1, roughness: 0.3 });
    [[-0.09, 0.04], [0.08, 0.06]].forEach(([x, z]) => {
      const st = mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.035, 20), stickMat, pad3);
      st.position.set(x, 0.1, z);
    });
    const dpadMat = std(0xc9a227, { metalness: 1, roughness: 0.3 });
    const d1 = mesh(new THREE.BoxGeometry(0.075, 0.012, 0.025), dpadMat, pad3);
    d1.position.set(-0.14, 0.088, -0.03);
    const d2 = mesh(new THREE.BoxGeometry(0.025, 0.012, 0.075), dpadMat, pad3);
    d2.position.set(-0.14, 0.088, -0.03);
    [[0.15, -0.065, 0x5eead4], [0.185, -0.03, 0xf87171], [0.115, -0.03, 0x60a5fa], [0.15, 0.005, 0xfbbf24]].forEach(([x, z, c]) => {
      const b = mesh(new THREE.SphereGeometry(0.014, 12, 12), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.4 }), pad3);
      b.position.set(x, 0.09, z);
    });
    const lightBar = mesh(new THREE.BoxGeometry(0.22, 0.006, 0.01), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.6 }), pad3);
    // "Wanted level" decal: five stars across the top of the controller
    const wanted = mesh(
      new THREE.PlaneGeometry(0.26, 0.065),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        map: canvasTexture((g, w, h) => {
          g.font = "700 96px Georgia, serif";
          g.textAlign = "center";
          g.textBaseline = "middle";
          for (let i = 0; i < 5; i += 1) {
            g.fillStyle = i < 5 ? "#f5d061" : "#555";
            g.strokeStyle = "#000";
            g.lineWidth = 6;
            g.strokeText("★", (w / 5) * (i + 0.5), h / 2 + 4);
            g.fillText("★", (w / 5) * (i + 0.5), h / 2 + 4);
          }
        }, 512, 128),
      }),
      pad3,
    );
    wanted.rotation.x = -Math.PI / 2;
    wanted.position.set(0, 0.09, -0.068);
    wanted.renderOrder = 2;
    wanted.castShadow = false;
    lightBar.position.set(0, 0.07, -0.112);
    lightBar.castShadow = false;
    pad3.scale.setScalar(1.4);
    scene.add(pad3);
    const GG = [
      "Wanted level: ★★★★★. Five recruiters in pursuit. Not even trying to lose them.",
      "Mission passed. Respect +. Pull request merged.",
      "Here we go again… one more side project, then I’ll sleep. Probably.",
      "Wasted? Nah. Just a failing build. Respawning with a fix.",
    ];
    let ggIdx = 0;
    register("controller", pad3, "desk", () => {
      showOnLaptop("controller", GG[ggIdx % GG.length]);
      ggIdx += 1;
    }, 0.36, { r: 0.36 });

    // Books
    const books = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.72, 0.085, 0.48, 2, 0.01), std(0x7f1d1d, { metalness: 0.05, roughness: 0.75 }), books).position.y = 0.045;
    const b2 = mesh(new RoundedBoxGeometry(0.66, 0.08, 0.44, 2, 0.01), std(0x1e3a5f, { metalness: 0.05, roughness: 0.75 }), books);
    b2.position.y = 0.13;
    b2.rotation.y = 0.14;
    scene.add(books);
    register("books", books, "desk", () => showOnLaptop("books", "Clean Code and a DSA book. Both well-thumbed. One a lot more than the other."), 0.36, { r: 0.42 });

    // Wall items (float on a plane behind the desk)
    const wallPlane = (w, h, mat) => {
      const g = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      g.add(m);
      scene.add(g);
      return { g, m };
    };
    const t0 = themeColors(darkRef.current);
    const cardDefs = [
      ["cardLead", "Technical Secretary", "LEAD Society · 2026", "#4ade80"],
      ["cardAura", "AI/ML Intern", "Auraflo · 2025", "#a78bfa"],
      ["cardSkill", "Web Dev Intern", "SkillCraft · 2026", "#60a5fa"],
    ];
    const cardMeshes = {};
    cardDefs.forEach(([id, title, sub, accent]) => {
      const { g, m } = wallPlane(1.85, 0.54, new THREE.MeshBasicMaterial({ map: roleCard(title, sub, accent, t0), transparent: true, toneMapped: false }));
      cardMeshes[id] = { m, title, sub, accent };
      register(id, g, "wall", () => {
        say(`${title} — more in Journey.`);
        document.getElementById("journey")?.scrollIntoView({ behavior: "smooth" });
      }, 0.93, { hx: 0.95, hy: 0.29 });
    });

    // Wall + blackboard
    const t1 = themeColors(darkRef.current);
    // The wall fades out at its edges so it melts into the page background.
    const fade = canvasTexture((g, w, h) => {
      const gx = g.createLinearGradient(0, 0, w, 0);
      gx.addColorStop(0, "#000");
      gx.addColorStop(0.14, "#fff");
      gx.addColorStop(0.8, "#fff");
      gx.addColorStop(1, "#000");
      g.fillStyle = gx;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "multiply";
      const gy = g.createLinearGradient(0, 0, 0, h);
      gy.addColorStop(0, "#000");
      gy.addColorStop(0.22, "#fff");
      gy.addColorStop(1, "#fff");
      g.fillStyle = gy;
      g.fillRect(0, 0, w, h);
    }, 256, 256);
    fade.colorSpace = THREE.NoColorSpace;
    const wallMat = new THREE.MeshStandardMaterial({ color: t1.wall, roughness: 0.95, metalness: 0, alphaMap: fade, transparent: true, depthWrite: false });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 4.6), wallMat);
    wall.position.set(-0.35, 2.3, WALL_Z - 0.06);
    wall.receiveShadow = true;
    scene.add(wall);
    const frameMat = std(t1.frame, { metalness: 0.6, roughness: 0.4 });
    const boardMat = new THREE.MeshStandardMaterial({ color: t1.board, roughness: 0.92, metalness: 0 });
    const frameM = mesh(new RoundedBoxGeometry(BOARD.w + 0.12, BOARD.h + 0.12, 0.05, 2, 0.02), frameMat);
    frameM.position.set(BOARD.x, BOARD.y, WALL_Z - 0.02);
    const haloTex = canvasTexture((g, w, h) => {
      const grd = g.createRadialGradient(w / 2, h / 2, w * 0.18, w / 2, h / 2, w / 2);
      grd.addColorStop(0, "rgba(255,255,255,0.9)");
      grd.addColorStop(0.45, "rgba(255,255,255,0.35)");
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }, 256, 256);
    const haloMat = new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(BOARD.w + 1.3, BOARD.h + 1.1), haloMat);
    halo.position.set(BOARD.x, BOARD.y, WALL_Z - 0.045);
    scene.add(halo);
    const boardM = mesh(new THREE.PlaneGeometry(BOARD.w, BOARD.h), boardMat);
    boardM.position.set(BOARD.x, BOARD.y, WALL_Z + 0.008);
    const tray = mesh(new THREE.BoxGeometry(BOARD.w * 0.9, 0.04, 0.08), frameMat);
    tray.position.set(BOARD.x, BOARD.y - BOARD.h / 2 - 0.09, WALL_Z + 0.03);

    // Sticky notes pinned on the board (draggable within the board)
    const boardNote = (text, color) => {
      const g = new THREE.Group();
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshStandardMaterial({ map: stickyNote(text, color), roughness: 0.9 }));
      n.castShadow = true;
      g.add(n);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), std(0xe11d48, { metalness: 0.3 }));
      pin.position.set(0, 0.28, 0.02);
      g.add(pin);
      scene.add(g);
      return g;
    };
    Object.entries(NOTES).forEach(([id, [label, msg, color]], i) => {
      const g = boardNote(label, color);
      g.rotation.z = [0.05, -0.04, 0.03, -0.05, 0.04][i];
      register(id, g, "board", () => showOnLaptop(label, msg), 0.31, { hx: 0.34, hy: 0.34 });
    });
    const resetNote = boardNote("↺ reset|desk", "#bbf7d0");
    resetNote.rotation.z = -0.03;
    register("reset", resetNote, "board", () => apiRef.current?.reset(), 0.31, { hx: 0.34, hy: 0.34 });

    // ── Layout: apply / save / reset ─────────────────────────────────────────
    const deskBound = { x: DESK.w / 2, z: DESK.d / 2 };
    const wallBound = { x: 3.2, yMin: DESK.y + 0.55, yMax: 4.5 };
    const clampItem = (it, p) => {
      if (it.kind === "desk") {
        p.x = THREE.MathUtils.clamp(p.x, -deskBound.x + it.half, deskBound.x - it.half);
        p.z = THREE.MathUtils.clamp(p.z, -deskBound.z + it.half, deskBound.z - it.half);
        p.y = DESK.y + 0.045;
      } else if (it.kind === "board") {
        p.x = THREE.MathUtils.clamp(p.x, BOARD.x - BOARD.w / 2 + it.half, BOARD.x + BOARD.w / 2 - it.half);
        p.y = THREE.MathUtils.clamp(p.y, BOARD.y - BOARD.h / 2 + it.half, BOARD.y + BOARD.h / 2 - it.half);
        p.z = BOARD_Z;
      } else {
        p.x = THREE.MathUtils.clamp(p.x, -wallBound.x + it.half, wallBound.x - it.half);
        p.y = THREE.MathUtils.clamp(p.y, wallBound.yMin, wallBound.yMax);
        p.z = WALL_Z;
      }
      return p;
    };
    // Push the dragged item out of anything it overlaps (same surface only).
    // Desk: circles, plus an oriented box for the laptop. Wall/board: boxes.
    // Wall cards also treat the blackboard as a solid obstacle.
    const boardObstacle = { hx: BOARD.w / 2 + 0.08, hy: BOARD.h / 2 + 0.08 };
    const toLocal = (dx, dz, a) => [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
    const toWorld = (lx, lz, a) => [lx * Math.cos(a) + lz * Math.sin(a), -lx * Math.sin(a) + lz * Math.cos(a)];
    // How far (and which way) a circle must move to leave an oriented box.
    const circleOutOfBox = (cx, cz, r, o) => {
      const a = o.rot;
      const [lx0, lz0] = toLocal(cx - o.x, cz - o.z, a);
      const lz = lz0 - o.box.oz;
      const qx = THREE.MathUtils.clamp(lx0, -o.box.hx, o.box.hx);
      const qz = THREE.MathUtils.clamp(lz, -o.box.hz, o.box.hz);
      let dx = lx0 - qx;
      let dz = lz - qz;
      let d = Math.hypot(dx, dz);
      if (d >= r) return null;
      if (d < 1e-4) {
        // centre is inside the box: leave by the nearest side
        const ex = o.box.hx - Math.abs(lx0);
        const ez = o.box.hz - Math.abs(lz);
        if (ex < ez) { dx = Math.sign(lx0 || 1); dz = 0; d = 0; return toWorld(dx * (ex + r), 0, a); }
        return toWorld(0, Math.sign(lz || 1) * (ez + r), a);
      }
      return toWorld((dx / d) * (r - d), (dz / d) * (r - d), a);
    };
    const resolve = (id, p) => {
      const it = items[id];
      const surface = it.kind;
      let x = p.x;
      let y = surface === "desk" ? p.z : p.y;
      const others = Object.entries(items)
        .filter(([oid, o]) => oid !== id && o.kind === surface)
        .map(([, o]) => ({
          shape: o.shape,
          x: o.group.position.x,
          y: surface === "desk" ? o.group.position.z : o.group.position.y,
          z: o.group.position.z,
          rot: o.group.rotation.y,
          box: o.shape.box,
        }));
      if (surface === "wall") others.push({ shape: boardObstacle, x: BOARD.x, y: BOARD.y });
      const selfRot = it.group.rotation.y;
      for (let pass = 0; pass < 6; pass += 1) {
        others.forEach((o) => {
          if (surface === "desk") {
            if (it.shape.box && o.shape.r != null) {
              // dragging the laptop into a round item: move the laptop away
              const push = circleOutOfBox(o.x, o.y, o.shape.r, { x, z: y, rot: selfRot, box: it.shape.box });
              if (push) { x -= push[0]; y -= push[1]; }
            } else if (it.shape.r != null && o.box) {
              const push = circleOutOfBox(x, y, it.shape.r, { x: o.x, z: o.y, rot: o.rot, box: o.box });
              if (push) { x += push[0]; y += push[1]; }
            } else if (it.shape.r != null && o.shape.r != null) {
              const dx = x - o.x;
              const dy = y - o.y;
              const d = Math.hypot(dx, dy) || 0.0001;
              const min = it.shape.r + o.shape.r;
              if (d < min) { x = o.x + (dx / d) * min; y = o.y + (dy / d) * min; }
            }
            return;
          }
          const hx = it.shape.hx + o.shape.hx;
          const hy = it.shape.hy + o.shape.hy;
          const dx = x - o.x;
          const dy = y - o.y;
          const px = hx - Math.abs(dx);
          const py = hy - Math.abs(dy);
          if (px > 0 && py > 0) {
            if (px < py) x += Math.sign(dx || 1) * px;
            else y += Math.sign(dy || 1) * py;
          }
        });
        p.x = x;
        if (surface === "desk") p.z = y; else p.y = y;
        clampItem(it, p);
        x = p.x;
        y = surface === "desk" ? p.z : p.y;
      }
      return p;
    };

    // True if item `id` placed at p would overlap anything on its surface.
    const overlaps = (id, p) => {
      const it = items[id];
      const surface = it.kind;
      const x = p.x;
      const y = surface === "desk" ? p.z : p.y;
      const selfRot = it.group.rotation.y;
      const others = Object.entries(items).filter(([oid, o]) => oid !== id && o.kind === surface).map(([, o]) => o);
      for (const o of others) {
        const ox = o.group.position.x;
        const oy = surface === "desk" ? o.group.position.z : o.group.position.y;
        if (surface === "desk") {
          if (it.shape.box && o.shape.r != null) {
            if (circleOutOfBox(ox, oy, o.shape.r - 0.01, { x, z: y, rot: selfRot, box: it.shape.box })) return true;
          } else if (it.shape.r != null && o.shape.box) {
            if (circleOutOfBox(x, y, it.shape.r - 0.01, { x: ox, z: oy, rot: o.group.rotation.y, box: o.shape.box })) return true;
          } else if (it.shape.r != null && o.shape.r != null) {
            if (Math.hypot(x - ox, y - oy) < it.shape.r + o.shape.r - 0.01) return true;
          }
        } else if (Math.abs(x - ox) < it.shape.hx + o.shape.hx - 0.01 && Math.abs(y - oy) < it.shape.hy + o.shape.hy - 0.01) {
          return true;
        }
      }
      if (surface === "wall" && Math.abs(x - BOARD.x) < it.shape.hx + boardObstacle.hx - 0.01 && Math.abs(y - BOARD.y) < it.shape.hy + boardObstacle.hy - 0.01) return true;
      return false;
    };

    const place = (id, v) => {
      const it = items[id];
      if (!it || !v) return;
      if (it.kind === "desk") {
        it.group.position.set(v[0], DESK.y + 0.045, v[1]);
        it.group.rotation.y = v[2] || 0;
      } else {
        it.group.position.set(v[0], v[1], it.kind === "board" ? BOARD_Z : WALL_Z);
      }
      clampItem(it, it.group.position);
    };
    const applyLayout = (layout) => {
      Object.keys(items).forEach((id) => place(id, (layout && layout[id]) || DEFAULTS[id]));
    };
    const snapshot = () => {
      const out = {};
      Object.entries(items).forEach(([id, it]) => {
        const p = it.group.position;
        out[id] = it.kind === "desk"
          ? [+p.x.toFixed(3), +p.z.toFixed(3), +it.group.rotation.y.toFixed(3)]
          : [+p.x.toFixed(3), +p.y.toFixed(3)];
      });
      return out;
    };
    const save = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot()));
      } catch {
        /* storage blocked: layout lasts for this visit only */
      }
    };
    applyLayout(loadLayout());

    // ── Theme ────────────────────────────────────────────────────────────────
    const applyTheme = (isDark) => {
      const t = themeColors(isDark);
      deskTopMat.color.set(t.deskTop);
      deskLegMat.color.set(t.deskLeg);
      edgeMat.color.set(t.edge);
      edgeMat.emissive.set(t.edge);
      edgeMat.emissiveIntensity = t.edgeI;
      shadowMat.opacity = t.shadow;
      wallMat.color.set(t.wall);
      boardMat.color.set(t.board);
      frameMat.color.set(t.frame);
      amb.intensity = t.amb;
      key.intensity = t.key;
      // Night study: the lamp is ON in dark mode, off in daylight.
      bulbMat.emissiveIntensity = isDark ? 3.2 : 0;
      bulbMat.color.set(isDark ? 0xfff6e0 : 0x3a4250);
      spot.intensity = isDark ? 22 : 0;
      if (keyboardMat) keyboardMat.emissiveIntensity = isDark ? 0.6 : 0.08;
      if (!isDark && keyboardMat) keyboardMat.emissive.set(0xffffff);
      underGlow.opacity = isDark ? 0.32 : 0;
      haloMat.opacity = isDark ? 0.38 : 0;
      edgeMat.emissiveIntensity = isDark ? 0.75 : 0;
      Object.values(cardMeshes).forEach((c) => {
        c.m.material.map?.dispose();
        c.m.material.map = roleCard(c.title, c.sub, c.accent, t);
        c.m.material.needsUpdate = true;
      });
    };
    applyTheme(darkRef.current);

    // ── Sizing ───────────────────────────────────────────────────────────────
    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      // pull the camera back on narrow screens so the whole desk fits
      camera.fov = w < 520 ? 44 : 36;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    // ── Pointer: hover, drag, click ──────────────────────────────────────────
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(DESK.y + 0.045));
    const wallPlaneMath = new THREE.Plane(new THREE.Vector3(0, 0, 1), -WALL_Z);
    const hitPoint = new THREE.Vector3();
    const pickables = () => Object.values(items).map((i) => i.group);
    let drag = null; // { id, offset, startX, startY, moved }
    let hoverId = null;

    const setNdc = (e) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    };
    const pick = () => {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(pickables(), true)[0];
      if (!hit) return null;
      let o = hit.object;
      while (o && !o.userData.itemId) o = o.parent;
      return o?.userData.itemId || null;
    };
    const boardPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -BOARD_Z);
    const planeFor = (id) => (items[id].kind === "desk" ? deskPlane : items[id].kind === "board" ? boardPlane : wallPlaneMath);

    const onDown = (e) => {
      setNdc(e);
      const id = pick();
      if (!id) return;
      ray.ray.intersectPlane(planeFor(id), hitPoint);
      drag = {
        lastValid: items[id].group.position.clone(),
        id,
        offset: items[id].group.position.clone().sub(hitPoint),
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        pointerId: e.pointerId,
      };
      renderer.domElement.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    const onMove = (e) => {
      setNdc(e);
      if (drag) {
        if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) drag.moved = true;
        if (drag.moved) {
          ray.setFromCamera(ndc, camera);
          if (ray.ray.intersectPlane(planeFor(drag.id), hitPoint)) {
            const it = items[drag.id];
            const p = hitPoint.add(drag.offset);
            clampItem(it, p);
            resolve(drag.id, p);
            // If there's no room here (resolving still moves it), stay at the last free spot.
            if (!overlaps(drag.id, p)) drag.lastValid = p.clone();
            it.group.position.copy(drag.lastValid);
            it.group.position.y += it.kind === "desk" ? 0.06 : 0; // lifted while held
          }
        }
        return;
      }
      const id = pick();
      if (id !== hoverId) {
        hoverId = id;
        renderer.domElement.style.cursor = id ? "grab" : "default";
      }
    };
    const onUp = () => {
      if (!drag) return;
      const it = items[drag.id];
      if (drag.moved) {
        it.group.position.copy(drag.lastValid);
        clampItem(it, it.group.position);
        save();
      } else {
        it.onClick?.();
      }
      try {
        renderer.domElement.releasePointerCapture(drag.pointerId);
      } catch {
        /* already released */
      }
      drag = null;
    };
    const el = renderer.domElement;
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);

    // ── Loop (paused when off-screen or tab hidden) ──────────────────────────
    let visible = true;
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
    });
    io.observe(mount);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let raf;
    // ~30fps is plenty for steam and dragging, and halves GPU/CPU work.
    let lastFrame = 0;
    const tick = (now = 0) => {
      raf = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      if (!drag && now - lastFrame < 33) return;
      lastFrame = now;
      const t = clock.getElapsedTime();
      if (!reduced) {
        if (darkRef.current) {
          // one slow hue cycle (~14s), shared by every RGB element
          rgbColor.setHSL((t / 14) % 1, 0.9, 0.5);
          edgeMat.color.copy(rgbColor);
          edgeMat.emissive.copy(rgbColor);
          underGlow.color.copy(rgbColor);
          haloMat.color.copy(rgbColor);
          if (keyboardMat) keyboardMat.emissive.copy(rgbColor).lerp(new THREE.Color(0xffffff), 0.35);
        }
        steam.forEach((s, i) => {
          const p = (t * 0.45 + i / steam.length) % 1;
          s.position.set(Math.sin(t * 1.7 + i) * 0.035, 0.36 + p * 0.55, 0);
          s.scale.setScalar(0.7 + p * 0.9);
          s.material.opacity = 0.1 * (1 - p) * (1 - p);
        });
      }
      renderer.render(scene, camera);
    };
    camera.position.copy(camBase);
    camera.lookAt(lookAt);
    tick();
    const readyId = requestAnimationFrame(() => {
      setReady(true);
      onReadyRef.current?.();
    });

    apiRef.current = {
      applyTheme,
      reset: () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        applyLayout(null);
        showOnLaptop("reset", "Desk reset. Everything’s back exactly where it started. Go on, mess it up again.");
      },
    };

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(readyId);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      clearTimeout(toastTimer.current);
      clearTimeout(screenTimer);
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

  const ui = {
    pill: dark ? "rgba(14,17,22,0.78)" : "rgba(255,255,255,0.85)",
    border: dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
    text: dark ? "#d4d4d4" : "#333",
    dim: dark ? "#7a7a7a" : "#8a8a8a",
  };

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 820, aspectRatio: "1 / 1", minWidth: 0 }}>
      <div ref={mountRef} style={{ position: "absolute", inset: 0, opacity: ready ? 1 : 0, transition: "opacity 600ms ease" }} aria-label="Interactive 3D desk. Drag objects to rearrange; click the lamp, laptop, mug, notes or cards. The green note resets the layout." role="img" />

      {/* Toast */}
      <div
        aria-live="polite"
        style={{
          position: "absolute", left: "50%", top: 6, transform: `translate(-50%, ${toast ? 0 : -6}px)`, opacity: toast ? 1 : 0,
          transition: "opacity 220ms ease, transform 220ms ease", pointerEvents: "none",
          maxWidth: "90%", textAlign: "center", fontSize: 12.5, lineHeight: 1.45, color: ui.text,
          background: ui.pill, border: `1px solid ${ui.border}`, borderRadius: 12, padding: "8px 14px", backdropFilter: "blur(10px)",
        }}
      >
        {toast}
      </div>
    </div>
  );
}
