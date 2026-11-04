import { useState, useEffect } from "react";

// ─── Dark mode hook ───────────────────────────────────────────────────────────
function useDarkMode() {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark")),
    );
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);
  return dark;
}

// ─── Project data (single source of truth) ───────────────────────────────────
const PROJECTS = [
  {
    id: "spatial-console",
    title: "Spatial Console",
    shortDescription: "Gesture-controlled 3D structural simulation interface.",
    highlights: [
      "3D cube placement engine using React Three Fiber",
      "BFS-based structural stability validation",
      "Draft/Confirm reducer-based state architecture",
      "Gesture-driven pointer emulation via MediaPipe",
    ],
    tech: ["React", "Three.js", "MediaPipe", "Reducer Architecture"],
    type: "ai",
    featured: true,
    status: "active",
  },
  {
    id: "jarvis",
    title: "Jarvis",
    shortDescription: "Modular voice AI assistant for desktop automation.",
    highlights: [
      "Modular brain/router/tool architecture",
      "Multi-LLM fallback system (Groq, Gemini, Mistral)",
      "Hybrid voice + typed interaction loop",
      "Persistent session memory and automation tools",
    ],
    tech: ["Python", "LLM APIs", "SpeechRecognition", "Edge-TTS"],
    type: "ai",
    featured: true,
    status: "shipped",
  },
  {
    id: "code-vault",
    title: "Code Vault",
    shortDescription: "Real-time team-based coding competition platform.",
    highlights: [
      "Drag-and-drop snippet challenge engine",
      "Live leaderboard polling system",
      "Admin moderation panel",
      "Scalable full-stack architecture",
    ],
    tech: ["React", "Node.js", "MongoDB"],
    type: "fullstack",
    featured: true,
    status: "shipped",
  },
  {
    id: "git-mind",
    title: "Git-Mind",
    shortDescription: "AI CI-failure fixer that opens tested pull requests.",
    highlights: [
      "Webhook → queue → AI worker pipeline",
      "Patches committed only if the repo's tests pass",
      "Never auto-merges; a human reviews every PR",
      "14/14 valid benchmark runs passed",
    ],
    tech: ["Node.js", "BullMQ", "Redis", "Gemini", "React"],
    type: "fullstack",
    featured: true,
    status: "shipped",
  },
  {
    id: "gauntlet",
    title: "Gauntlet",
    shortDescription: "Red-team benchmark and guard for AI agents that pay via PayPal.",
    highlights: [
      "Five payment attack classes on real sandbox outcomes",
      "Provenance-based deterministic guard",
      "Attack success cut from 48% to 4%",
      "Zero wanted payments blocked",
    ],
    tech: ["Python", "PayPal Orders v2", "Playwright"],
    type: "ai",
    featured: true,
    status: "active",
  },
];

// ─── Skill data ───────────────────────────────────────────────────────────────
const skillGroups = [
  {
    id: "core",
    label: "Core Stack",
    skills: [
      { name: "Python", context: "AI · agents · FastAPI" },
      { name: "JavaScript / TS", context: "React · Node · Tauri UIs" },
      { name: "Java", context: "Spring Boot · JPA · Security" },
      { name: "React", context: "UIs · SPAs · components" },
      { name: "Node.js", context: "Express · queues · real-time" },
      { name: "FastAPI", context: "ML serving · validation" },
      { name: "SQL", context: "PostgreSQL · MySQL · Flyway" },
      { name: "MongoDB", context: "NoSQL · data modeling" },
    ],
  },
  {
    id: "ai",
    label: "AI & Systems",
    skills: [
      { name: "PyTorch", context: "GANs · training · eval" },
      { name: "TensorFlow", context: "TF Lite · MoveNet" },
      { name: "LLM Agents", context: "tool calling · RAG · guards" },
      { name: "OpenCV", context: "vision · image processing" },
      { name: "MediaPipe", context: "hands · pose tracking" },
      { name: "scikit-learn", context: "ensembles · SHAP" },
      { name: "Rust", context: "Tauri · native desktop" },
      { name: "NumPy / Pandas", context: "numerical · data wrangling" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    skills: [
      { name: "Docker", context: "containers · Render deploys" },
      { name: "Redis + BullMQ", context: "job queues · pub/sub" },
      { name: "Git & GitHub", context: "webhooks · Actions · PRs" },
      { name: "Playwright", context: "browser automation · tests" },
      { name: "C / C++", context: "systems · DSA · low-level" },
      { name: "Data Structures", context: "problem solving · LeetCode" },
      { name: "Arduino", context: "hardware · prototyping" },
      { name: "Postman", context: "API testing · debugging" },
    ],
  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function SkillRow({ skill, dark, index }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "9px 0",
        borderBottom: `1px solid ${
          dark
            ? hovered
              ? "rgba(255,255,255,0.1)"
              : "rgba(255,255,255,0.05)"
            : hovered
              ? "rgba(0,0,0,0.12)"
              : "rgba(0,0,0,0.06)"
        }`,
        transition: "all 0.15s ease",
        cursor: "default",
        animation: `about-fade-up 0.4s cubic-bezier(0.16,1,0.3,1) ${index * 40}ms both`,
      }}
    >
      <span
        style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: 13,
          color: hovered
            ? dark
              ? "#ffffff"
              : "#000000"
            : dark
              ? "#c0c0c0"
              : "#333",
          transition: "color 0.15s ease",
          letterSpacing: "0.02em",
        }}
      >
        {skill.name}
      </span>
      <span
        style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: 11,
          color: hovered
            ? dark
              ? "#c3c3c3"
              : "#060606"
            : dark
              ? "#909090"
              : "#606060",
          letterSpacing: "0.04em",
          transition: "color 0.15s ease",
          textAlign: "right",
        }}
      >
        {skill.context}
      </span>
    </div>
  );
}

function DevelopmentBadge({ dark }) {
  return (
    <span
      style={{
        fontFamily: "'DM Mono', monospace",
        fontSize: 9,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: dark ? "#888" : "#777",
        border: `1px solid ${dark ? "#444" : "#ccc"}`,
        borderRadius: 4,
        padding: "2px 6px",
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      In Active Development
    </span>
  );
}

function ProjectsList({ projects, dark, onSelect }) {
  return (
    <div>
      {projects.map((p, i) => (
        <div
          key={p.id}
          onClick={() => onSelect(p)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "10px 0",
            borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"}`,
            cursor: "pointer",
            transition: "all 0.15s ease",
            animation: `about-fade-up 0.3s cubic-bezier(0.16,1,0.3,1) ${i * 40}ms both`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.querySelector(".proj-title").style.color = dark
              ? "#ffffff"
              : "#000000";
            e.currentTarget.querySelector(".proj-arrow").style.opacity = "1";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.querySelector(".proj-title").style.color = dark
              ? "#c0c0c0"
              : "#333";
            e.currentTarget.querySelector(".proj-arrow").style.opacity = "0";
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              minWidth: 0,
            }}
          >
            <span
              className="proj-title"
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 13,
                color: dark ? "#c0c0c0" : "#333",
                letterSpacing: "0.02em",
                transition: "color 0.15s ease",
                whiteSpace: "normal",
              }}
            >
              {p.title}
            </span>
            {p.status === "active" && <DevelopmentBadge dark={dark} />}
          </div>
          <span
            className="proj-arrow"
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 11,
              color: dark ? "#c0c0c0" : "#333",
              opacity: 0,
              transition: "opacity 0.15s ease",
              flexShrink: 0,
            }}
          >
            →
          </span>
        </div>
      ))}
    </div>
  );
}

function ProjectDetail({ project, dark, c, onBack }) {
  return (
    <div style={{ height: "320px", overflowY: "auto", scrollbarWidth: "none" }}>
      <button
        onClick={onBack}
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          fontFamily: "'DM Mono', monospace",
          fontSize: 11,
          color: dark ? "#999" : "#666",
          letterSpacing: "0.08em",
          padding: "0 0 16px 0",
          display: "flex",
          alignItems: "center",
          gap: 6,
          transition: "color 0.15s ease",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = c.heading)}
        onMouseLeave={(e) =>
          (e.currentTarget.style.color = dark ? "#999" : "#666")
        }
      >
        ← Back
      </button>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 8,
        }}
      >
        <p
          style={{
            margin: 0,
            fontFamily: "'Instrument Serif', Georgia, serif",
            fontSize: 20,
            fontWeight: 400,
            color: c.heading,
            letterSpacing: "0.01em",
            lineHeight: 1.2,
          }}
        >
          {project.title}
        </p>
        {project.status === "active" && <DevelopmentBadge dark={dark} />}
      </div>

      <p
        style={{
          margin: "0 0 16px 0",
          fontFamily: "'DM Mono', monospace",
          fontSize: 12,
          color: dark ? "#aaa" : "#444",
          lineHeight: 1.65,
          letterSpacing: "0.02em",
        }}
      >
        {project.shortDescription}
      </p>

      <div style={{ marginBottom: 16 }}>
        {project.highlights.map((h, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 10,
              padding: "6px 0",
              borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
              animation: `about-fade-up 0.25s ease ${i * 40}ms both`,
            }}
          >
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: dark ? "#555" : "#bbb",
                flexShrink: 0,
                marginTop: 1,
              }}
            >
              —
            </span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11.5,
                color: dark ? "#b0b0b0" : "#444",
                lineHeight: 1.6,
                letterSpacing: "0.02em",
              }}
            >
              {h}
            </span>
          </div>
        ))}
      </div>

      <div
        style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}
      >
        {project.tech.map((t) => (
          <span
            key={t}
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 10.5,
              color: dark ? "#e0e0e0" : "#111",
              border: `1px solid ${dark ? "#555" : "#aaa"}`,
              borderRadius: 4,
              padding: "3px 10px",
              letterSpacing: "0.04em",
              fontWeight: 500,
            }}
          >
            {t}
          </span>
        ))}
      </div>

      <a
        href={`#projects`}
        onClick={(e) => {
          e.preventDefault();
          // Set hash to project id — Projects.jsx listens and auto-expands
          window.location.hash = project.id;
          // Give the hash change a tick then scroll to projects
          setTimeout(() => {
            const el = document.getElementById("projects");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }, 50);
        }}
        style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: 11.5,
          color: c.heading,
          textDecoration: "none",
          letterSpacing: "0.06em",
          borderBottom: `1px solid ${dark ? "#555" : "#ccc"}`,
          paddingBottom: 2,
          transition: "border-color 0.15s ease",
          cursor: "pointer",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = c.heading)}
        onMouseLeave={(e) =>
          (e.currentTarget.style.borderColor = dark ? "#555" : "#ccc")
        }
      >
        View Full Case Study →
      </a>
    </div>
  );
}

function ProblemsView({ dark, c }) {
  const stats = [
    { label: "Total Solved", value: "500+", context: "across all platforms" },
    { label: "Easy", value: "200+", context: "foundation & patterns" },
    { label: "Medium", value: "350+", context: "core problem solving" },
    { label: "Hard", value: "50+", context: "advanced techniques" },
  ];
  return (
    <div>
      {stats.map((s, i) => (
        <div
          key={s.label}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "11px 0",
            borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"}`,
            animation: `about-fade-up 0.3s cubic-bezier(0.16,1,0.3,1) ${i * 50}ms both`,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
            <span
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: i === 0 ? 26 : 20,
                color: c.heading,
                letterSpacing: "-0.02em",
                lineHeight: 1,
              }}
            >
              {s.value}
            </span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 12,
                color: dark ? "#c0c0c0" : "#333",
                letterSpacing: "0.02em",
              }}
            >
              {s.label}
            </span>
          </div>
          <span
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              color: dark ? "#555" : "#aaa",
              letterSpacing: "0.04em",
              textAlign: "right",
            }}
          >
            {s.context}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function About() {
  const dark = useDarkMode();
  const [tab, setTab] = useState("core");
  const [activeView, setActiveView] = useState("skills");
  const [filterType, setFilterType] = useState("all");
  const [selectedProject, setSelectedProject] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 1024);
  const [isPhone, setIsPhone] = useState(() => window.innerWidth < 680);

  useEffect(() => {
    if (!photoOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setPhotoOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photoOpen]);

  useEffect(() => {
    const onResize = () => {
      setIsNarrow(window.innerWidth < 1024);
      setIsPhone(window.innerWidth < 680);
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const group = skillGroups.find((g) => g.id === tab);
  const filteredProjects = PROJECTS.filter(
    (p) => p.featured && (filterType === "all" || p.type === filterType),
  );

  const c = {
    heading: dark ? "#ffffff" : "#050505",
    subtext: dark ? "#b0b0b0" : "#555",
    emphasis: dark ? "#ffffff" : "#111",
    label: dark ? "#cfcfcf" : "#1d1d1d",
    divider: dark ? "#333" : "#e8e8e8",
    tabActive: dark ? "#f8f2f2" : "#000000",
    tabInactive: dark ? "#949494" : "#6b6b6b",
    tabBorder: dark ? "#ffffff" : "#050505",
    cardBorder: dark ? "#2a2a2a" : "#e8e8e8",
    cardBg: dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)",
    cardActive: dark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)",
    stripBorder: dark ? "#2a2a2a" : "#e8e8e8",
    stripBg: dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)",
    stripText: dark ? "#b0b0b0" : "#555",
    photoBg: dark ? "#1a1a1a" : "#f0f0f0",
    photoBorder: dark ? "#2a2a2a" : "#e0e0e0",
    photoIcon: dark ? "#444" : "#ccc",
  };

  const statCards = [
    {
      label: "End-to-End Projects",
      value: "10+",
      view: "projects",
      filter: "all",
    },
    {
      label: "Algorithmic Problems",
      value: "500+",
      view: "problems",
      filter: null,
    },
    { label: "AI-Driven Systems", value: "6", view: "projects", filter: "ai" },
  ];

  function handleStatClick(card) {
    if (card.filter !== null) setFilterType(card.filter);
    setSelectedProject(null);
    setActiveView(card.view);
  }

  const panelLabel = {
    skills: "Skills & Expertise",
    projects: filterType === "ai" ? "AI-Driven Systems" : "Featured Projects",
    detail: "Project Detail",
    problems: "Algorithmic Problems",
  }[activeView];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap');
        @keyframes about-fade-up {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .about-a1 { animation: about-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.05s both; }
        .about-a2 { animation: about-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.15s both; }
        .about-a3 { animation: about-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.25s both; }
        .about-stab {
          background: none; border: none; cursor: pointer;
          font-family: 'DM Mono', monospace; font-size: 11px;
          letter-spacing: 0.08em; padding: 7px 16px;
          border-bottom: 1.5px solid transparent; margin-bottom: -1px;
          transition: color 0.2s, border-color 0.2s;
        }
        .about-stab:first-child { padding-left: 0; }
        .photo-card { transition: transform 0.3s ease, box-shadow 0.3s ease; }
        .photo-card:hover { transform: rotate(0deg) translateY(-4px) !important; }
        .stat-card { transition: border-color 0.2s, background 0.2s; cursor: pointer; user-select: none; }
        .panel-fade { animation: about-fade-up 0.18s ease both; }
      `}</style>

      <section
        id="about"
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-start",
          padding: "clamp(2rem, 6vw, 3rem) clamp(1rem, 5vw, 3rem) clamp(1.5rem, 4vw, 2rem)",
          scrollMarginTop: "25px",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 0,
            pointerEvents: "none",
            backgroundImage: dark
              ? "radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1px)"
              : "radial-gradient(circle, rgba(0,0,0,0.18) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            width: "100%",
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* Label row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 48,
            }}
            className="about-a1"
          >
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: c.label,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              — About
            </span>
            <div style={{ flex: 1, height: 1, background: c.divider }} />
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: c.label,
              }}
            >
              02
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: isNarrow ? "1fr" : "1fr 1fr",
              gap: isNarrow ? 40 : 64,
              alignItems: "start",
            }}
          >
            {/* ── LEFT ── */}
            <div className="about-a2">
              <h2
                style={{
                  fontFamily: "'Instrument Serif', Georgia, serif",
                  fontSize: "clamp(1.8rem, 3vw, 2.4rem)",
                  fontWeight: 400,
                  lineHeight: 1.15,
                  letterSpacing: "-0.025em",
                  color: c.heading,
                  marginBottom: 20,
                }}
              >
                Not just a dev.{" "}
                <em
                  style={{ fontStyle: "italic", color: dark ? "#999" : "#555" }}
                >
                  A systems thinker
                </em>{" "}
                who ships.
              </h2>

              <div
                style={{
                  fontSize: 15,
                  color: c.subtext,
                  lineHeight: 1.75,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  marginBottom: 32,
                }}
              >
                <p style={{ margin: 0 }}>
                  I'm Yuvraj, a Computer Engineering student at TIET Patiala.
                  I'm drawn to projects that{" "}
                  <span style={{ color: c.emphasis, fontWeight: 500 }}>
                    push me slightly beyond what I already know
                  </span>{" "}
                  — the kind that force me to figure things out rather than
                  follow instructions.
                </p>
                <p style={{ margin: 0 }}>
                  So far, I've focused on building{" "}
                  <span style={{ color: c.emphasis, fontWeight: 500 }}>
                    interactive systems and AI-driven applications
                  </span>{" "}
                  — from gesture-based controls and computer vision experiments
                  to full-stack platforms. I enjoy taking complex ideas,
                  structuring them clearly, and refining them until they perform
                  reliably in real-world scenarios.
                </p>
                <p style={{ margin: 0 }}>
                  Right now, I'm strengthening my fundamentals in{" "}
                  <span style={{ color: c.emphasis, fontWeight: 500 }}>
                    data structures and algorithms
                  </span>{" "}
                  alongside building projects — because writing ambitious
                  systems is important, but{" "}
                  <span style={{ color: c.emphasis, fontWeight: 500 }}>
                    understanding how they work under the hood
                  </span>{" "}
                  matters just as much.
                </p>
              </div>

              {/* Photo Card */}
              <div
                style={{
                  paddingTop: 28,
                  borderTop: `1px solid ${c.divider}`,
                  display: "flex",
                  alignItems: isNarrow ? "flex-start" : "center",
                  flexDirection: isPhone ? "column" : "row",
                  gap: 20,
                }}
              >
                <div
                  className="photo-card"
                  onClick={() => setPhotoOpen(true)}
                  style={{
                    width: 188,
                    height: 228,
                    borderRadius: 10,
                    background: c.photoBg,
                    border: `1px solid ${c.photoBorder}`,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transform: "rotate(-2.5deg)",
                    boxShadow: dark
                      ? "4px 4px 16px rgba(0,0,0,0.4)"
                      : "4px 4px 16px rgba(0,0,0,0.08)",
                    overflow: "hidden",
                    cursor: "zoom-in",
                  }}
                >
                  <img
                    src="/images/Profile-sm.webp"
                    alt="Yuvraj Malik"
                    width={188}
                    height={228}
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.src.endsWith(".jpeg"))
                        e.currentTarget.src = "/images/Profile.jpeg";
                    }}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: "top",
                      display: "block",
                      filter: "saturate(0.95) contrast(0.98)",
                    }}
                  />
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 8 }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontFamily: "'Instrument Serif', Georgia, serif",
                      fontSize: 18,
                      color: c.heading,
                      letterSpacing: "0.02em",
                    }}
                  >
                    Yuvraj Malik
                  </p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {["3rd Year COE", "TIET Patiala"].map(
                      (pill) => (
                        <span
                          key={pill}
                          style={{
                            fontFamily: "'DM Mono', monospace",
                            fontSize: 10,
                            letterSpacing: "0.06em",
                            color: c.subtext,
                            border: `1px solid ${c.divider}`,
                            borderRadius: 100,
                            padding: "3px 10px",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {pill}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ── RIGHT ── */}
            <div className="about-a3">
              {/* Panel header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
              >
                <p
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 11,
                    color: dark ? "#aaa" : "#555",
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    margin: 0,
                  }}
                >
                  {panelLabel}
                </p>
                {activeView !== "skills" && (
                  <button
                    onClick={() => setActiveView("skills")}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 10,
                      color: dark ? "#999" : "#666",
                      letterSpacing: "0.08em",
                      transition: "color 0.15s ease",
                      padding: 0,
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.color = c.heading)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.color = dark ? "#999" : "#666")
                    }
                  >
                    ← Skills
                  </button>
                )}
              </div>

              {/* Panel content — fixed height to prevent layout shifts */}
              <div
                className="panel-fade"
                key={activeView + filterType + (selectedProject?.id || "")}
                style={{ minHeight: isNarrow ? "auto" : "320px" }}
              >
                {activeView === "skills" && (
                  <>
                    <div
                      style={{
                        display: "flex",
                        borderBottom: `1px solid ${c.divider}`,
                        marginBottom: 4,
                      }}
                    >
                      {skillGroups.map((g) => (
                        <button
                          key={g.id}
                          className="about-stab"
                          onClick={() => setTab(g.id)}
                          style={{
                            color: tab === g.id ? c.tabActive : c.tabInactive,
                            borderBottomColor:
                              tab === g.id ? c.tabBorder : "transparent",
                          }}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      {group?.skills.map((skill, i) => (
                        <SkillRow
                          key={`${tab}-${skill.name}`}
                          skill={skill}
                          dark={dark}
                          index={i}
                        />
                      ))}
                    </div>
                  </>
                )}

                {activeView === "projects" && (
                  <ProjectsList
                    projects={filteredProjects}
                    dark={dark}
                    c={c}
                    onSelect={(p) => {
                      setSelectedProject(p);
                      setActiveView("detail");
                    }}
                  />
                )}

                {activeView === "detail" && selectedProject && (
                  <ProjectDetail
                    project={selectedProject}
                    dark={dark}
                    c={c}
                    onBack={() => {
                      setSelectedProject(null);
                      setActiveView("projects");
                    }}
                  />
                )}

                {activeView === "problems" && (
                  <ProblemsView dark={dark} c={c} />
                )}
              </div>

              {/* Stat cards — below panel */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr 1fr",
                  gap: 10,
                  marginTop: 24,
                }}
              >
                {statCards.map((s) => {
                  const isActive =
                    activeView === s.view &&
                    (s.filter === null || filterType === s.filter);
                  return (
                    <div
                      key={s.label}
                      className="stat-card"
                      onClick={() => handleStatClick(s)}
                      style={{
                        border: `1px solid ${isActive ? c.cardActive : c.cardBorder}`,
                        borderRadius: 10,
                        padding: "14px 8px",
                        textAlign: "center",
                        background: isActive
                          ? dark
                            ? "rgba(255,255,255,0.05)"
                            : "rgba(0,0,0,0.03)"
                          : c.cardBg,
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive)
                          e.currentTarget.style.borderColor = dark
                            ? "#555"
                            : "#aaa";
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive)
                          e.currentTarget.style.borderColor = c.cardBorder;
                      }}
                    >
                      <div
                        style={{
                          fontFamily: "'Instrument Serif', Georgia, serif",
                          fontSize: 26,
                          color: c.heading,
                          marginBottom: 4,
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {s.value}
                      </div>
                      <div
                        style={{
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 10,
                          color: c.subtext,
                          letterSpacing: "0.12em",
                          textTransform: "uppercase",
                        }}
                      >
                        {s.label}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Statement — always visible */}
              <div
                style={{
                  marginTop: 10,
                  border: `1px solid ${c.stripBorder}`,
                  borderRadius: 10,
                  padding: "20px 20px",
                  background: c.stripBg,
                  marginBottom: 8,
                }}
              >
                <p
                  style={{
                    margin: "0 0 6px 0",
                    fontFamily: "'Instrument Serif', Georgia, serif",
                    fontSize: 18,
                    fontWeight: 400,
                    letterSpacing: "-0.01em",
                    color: c.heading,
                    lineHeight: 1.2,
                  }}
                >
                  Drawn to Complexity
                </p>
                <p
                  style={{
                    margin: 0,
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 11.5,
                    color: c.stripText,
                    lineHeight: 1.65,
                    letterSpacing: "0.02em",
                  }}
                >
                  Motivated by problems that demand more than a quick fix.
                </p>
              </div>
            </div>
          </div>
        </div>

        {photoOpen && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setPhotoOpen(false);
              }
            }}
            role="button"
            tabIndex={0}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 999,
              background: dark ? "rgba(0,0,0,0.72)" : "rgba(0,0,0,0.58)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 24,
              cursor: "zoom-out",
            }}
          >
            <img
              src="/images/Profile.webp"
              alt="Yuvraj Malik"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                if (!e.currentTarget.src.endsWith(".jpeg"))
                  e.currentTarget.src = "/images/Profile.jpeg";
              }}
              style={{
                width: "min(520px, 90vw)",
                maxHeight: "88vh",
                objectFit: "contain",
                borderRadius: 16,
                border: `1px solid ${dark ? "#555" : "rgba(255,255,255,0.8)"}`,
                boxShadow: "0 28px 80px rgba(0,0,0,0.45)",
                background: dark ? "#101010" : "#f5f1ea",
              }}
            />
          </div>
        )}
      </section>
    </>
  );
}
