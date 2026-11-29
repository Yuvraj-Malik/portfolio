import { useEffect, useRef, useState } from "react";

const TAGLINE = "engineering thoughtful digital systems";

let shouldShowPreloader;

function revealBody(instant = false) {
  document.body.classList.remove("ready", "ready-instant");
  document.body.classList.add(instant ? "ready-instant" : "ready");
}

function isFirstVisit() {
  if (typeof shouldShowPreloader === "boolean") return shouldShowPreloader;

  // Show the intro every time the link is opened, but not on reloads or
  // back/forward, and never for people who prefer reduced motion.
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    shouldShowPreloader = !(
      reducedMotion ||
      (nav && (nav.type === "reload" || nav.type === "back_forward"))
    );
  } catch {
    shouldShowPreloader = false;
  }

  return shouldShowPreloader;
}

// Same intro as before, but every animation is pure CSS (opacity/transform),
// so it stays smooth while the rest of the site loads underneath it.
// JavaScript only decides whether to show it and when to remove it.
const TOTAL_MS = 1750; // whole intro
const EXIT_AT = 1350; // fade-out starts

export default function Preloader({ onDone = () => {} }) {
  const [show] = useState(() => isFirstVisit());
  const [dark] = useState(() => document.documentElement.classList.contains("dark"));
  const [skipping, setSkipping] = useState(false);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      onDoneRef.current();
    };
    if (!show) {
      revealBody(true);
      finish();
      return undefined;
    }
    const reveal = setTimeout(() => revealBody(false), EXIT_AT);
    const end = setTimeout(finish, TOTAL_MS);
    // Any click or key skips the intro (quick CSS fade, then remove).
    const skip = () => {
      setSkipping(true);
      revealBody(false);
      clearTimeout(end);
      setTimeout(finish, 280);
    };
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      clearTimeout(reveal);
      clearTimeout(end);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [show]);

  if (!show) return null;

  const bg = dark ? "#060606" : "#f8f7f5";
  const fg = dark ? "#e8e8e8" : "#0a0a0a";
  const dim = dark ? "rgba(232,232,232,0.18)" : "rgba(10,10,10,0.18)";
  const dim2 = dark ? "rgba(232,232,232,0.35)" : "rgba(10,10,10,0.35)";
  const tagTone = dark ? "rgba(232,232,232,0.92)" : "rgba(10,10,10,0.85)";
  const nameTone = tagTone;
  const grid = dark ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.035)";
  const line = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const brak = dark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)";
  const TYPE_START = 360;
  const TYPE_STEP = 14;
  const typedAt = TYPE_START + TAGLINE.length * TYPE_STEP;

  return (
    <>
      <style>{`
        .pl-root { position: fixed; inset: 0; z-index: 9999; display: flex; align-items: center; justify-content: center;
          background: ${bg}; animation: pl-out 400ms ease ${EXIT_AT}ms forwards; will-change: opacity; }
        .pl-root.pl-skip { animation: pl-out 260ms ease 0ms forwards; }
        .pl-grid { position: absolute; inset: 0; pointer-events: none;
          background-image: radial-gradient(circle, ${grid} 1px, transparent 1px); background-size: 28px 28px; }
        .pl-scan { position: absolute; left: 0; right: 0; height: 1px; background: ${line}; transform-origin: left;
          transform: scaleX(0); opacity: 0; animation: pl-scan 600ms cubic-bezier(0.16,1,0.3,1) both; }
        .pl-bracket { position: absolute; width: 14px; height: 14px; border-color: ${brak}; border-style: solid;
          opacity: 0; animation: pl-fade 400ms ease both; }
        .pl-tl { top: 28px; left: 28px; border-width: 1px 0 0 1px; }
        .pl-tr { top: 28px; right: 28px; border-width: 1px 1px 0 0; }
        .pl-bl { bottom: 28px; left: 28px; border-width: 0 0 1px 1px; }
        .pl-br { bottom: 28px; right: 28px; border-width: 0 1px 1px 0; }
        .pl-mark { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center;
          animation: pl-lift 600ms cubic-bezier(0.16,1,0.3,1) ${EXIT_AT}ms forwards; }
        .pl-skip .pl-mark { animation: pl-lift 260ms ease 0ms forwards; }
        .pl-y, .pl-m { font-family: 'Instrument Serif', Georgia, serif; font-size: 80px; font-weight: 400;
          letter-spacing: -0.06em; line-height: 1; display: inline-block; opacity: 0;
          animation: pl-up 500ms cubic-bezier(0.16,1,0.3,1) both; }
        .pl-y { color: ${fg}; animation-delay: 90ms; }
        .pl-m { color: ${dim2}; font-style: italic; animation-delay: 150ms; }
        .pl-rule { height: 1px; width: 110px; background: ${dim}; margin: 16px 0 14px; transform: scaleX(0);
          animation: pl-rule 550ms cubic-bezier(0.16,1,0.3,1) 240ms both; }
        .pl-name { font-family: 'DM Mono', monospace; font-size: 13px; letter-spacing: 0.22em; text-transform: uppercase;
          color: ${nameTone}; opacity: 0; animation: pl-fade 400ms ease 310ms both; }
        .pl-tag { font-family: 'DM Mono', monospace; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase;
          color: ${tagTone}; margin-top: 10px; min-height: 16px; white-space: pre; }
        .pl-tag span { opacity: 0; animation: pl-on 1ms linear both; }
        .pl-tag .pl-cursor { display: inline-block; opacity: 1; width: 1px; height: 13px; background: ${tagTone}; vertical-align: middle;
          margin-left: 2px; animation: pl-blink 0.85s step-start infinite, pl-gone 1ms linear ${typedAt}ms forwards; }
        @keyframes pl-out { to { opacity: 0; visibility: hidden; } }
        @keyframes pl-lift { to { opacity: 0; transform: translateY(-18px); filter: blur(4px); } }
        @keyframes pl-scan { 0% { transform: scaleX(0); opacity: 0; } 30% { opacity: 1; } 60% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(1); opacity: 0; } }
        @keyframes pl-fade { to { opacity: 1; } }
        @keyframes pl-up { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes pl-rule { to { transform: scaleX(1); } }
        @keyframes pl-on { to { opacity: 1; } }
        @keyframes pl-blink { 50% { opacity: 0; } }
        @keyframes pl-gone { to { opacity: 0; visibility: hidden; } }
      `}</style>

      <div className={`pl-root${skipping ? " pl-skip" : ""}`} aria-hidden="true">
        <div className="pl-grid" />
        {[25, 50, 75].map((top, i) => (
          <div key={top} className="pl-scan" style={{ top: `${top}%`, animationDelay: `${30 + i * 100}ms` }} />
        ))}
        {["pl-tl", "pl-tr", "pl-bl", "pl-br"].map((c, i) => (
          <div key={c} className={`pl-bracket ${c}`} style={{ animationDelay: `${60 + i * 60}ms` }} />
        ))}
        <div className="pl-mark">
          <div style={{ lineHeight: 1 }}>
            <span className="pl-y">Y</span>
            <span className="pl-m">M</span>
          </div>
          <div className="pl-rule" />
          <div className="pl-name">Yuvraj Malik</div>
          <div className="pl-tag">
            {TAGLINE.split("").map((ch, i) => (
              <span key={i} style={{ animationDelay: `${TYPE_START + i * TYPE_STEP}ms` }}>{ch}</span>
            ))}
            <span className="pl-cursor" />
          </div>
        </div>
      </div>
    </>
  );
}
