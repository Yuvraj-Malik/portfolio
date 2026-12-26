import { useState, useEffect, useMemo, useRef } from "react";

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

// ─── Project data ─────────────────────────────────────────────────────────────
const PROJECTS = [
  {
    id: "git-mind",
    title: "Git-Mind",
    thesis:
      "When CI fails, an AI writes the fix, proves it with your own tests, and opens a PR. It never merges.",
    category: "AI System",
    status: "shipped",
    type: ["ai", "fullstack", "systems"],
    tech: ["React", "Node.js", "BullMQ + Redis", "MongoDB", "Gemini", "Socket.io"],
    highlights: [
      "A failing GitHub check run triggers the fixer automatically via a signed webhook",
      "A patch is committed only if the project's own tests pass; failed attempts are rolled back",
      "Live dashboard streams every fix attempt over Socket.io",
      "Ask questions about the codebase and get answers with file citations (RAG)",
    ],
    authoritySignal:
      "Your build breaks. A tested fix shows up as a pull request, and a human still decides to merge.",
    overview: {
      problem:
        "A red CI build blocks the whole team, and most failures are small: an off-by-one, a wrong method, a missed edge case. Someone still has to stop, read the logs, and patch it by hand.",
      approach:
        "Designed and built the full system myself (course team project, UCS503P). A webhook catches the failure and queues a job; a separate AI worker clones the repo, runs the tests, asks Gemini for a patch, re-runs the tests, and only then pushes a branch and opens a PR.",
      outcome:
        "A deployed, human-in-the-loop CI fixer that passed every valid run of its bug benchmark, with guardrails so the model can't touch tests, leak secrets, or trigger itself in a loop.",
    },
    architecture: {
      description:
        "GitHub check_run (failure) → HMAC-verified webhook → BullMQ job (deduplicated per repo + commit) → AI worker: clone → run tests → Gemini → patch → re-run tests → commit → push → open PR → Redis pub/sub → Socket.io → live dashboard.",
      decisions: [
        "Fixer runs in a separate worker process, not inside the HTTP request, so the API stays fast and jobs survive restarts",
        "Never auto-merges: the output is always a PR for a human to review",
        "The model may edit only the files it was shown, never test files, so it can't 'fix' a build by weakening the tests",
        "Branches named ai/fix-* can never re-trigger the fixer, which rules out infinite fix loops",
      ],
    },
    challenges: [
      "Error logs are attacker-controllable text, so they are fenced as untrusted data before reaching the model (prompt-injection defence)",
      "Secrets in the worker's environment could leak into the target repo's test commands, so they are stripped before any install or test runs",
      "A stateful bug failed on every attempt until the model was shown the failing test as read-only context; it then passed on the first try",
      "Duplicate webhook deliveries caused repeated fixes, so jobs are keyed on repo + commit and deduplicated for 24 hours",
    ],
    metrics: [
      { label: "Benchmark Runs", value: "14/14", context: "valid runs passed (Gemini 2.5 Flash)" },
      { label: "Attempts Needed", value: "1", context: "per fix, on every passing run" },
      { label: "Automated Tests", value: "18", context: "backend + AI worker, no network" },
    ],
    github: "https://github.com/Yuvraj-Malik/GitMind",
    live: "https://git-mind.netlify.app/",
  },
  {
    id: "gauntlet",
    title: "Gauntlet",
    thesis:
      "A red-team benchmark and runtime guard for AI agents that make payments through PayPal.",
    category: "AI System",
    status: "active",
    type: ["ai", "systems"],
    tech: ["Python", "PayPal Orders v2", "Playwright", "LLM Agents", "pytest"],
    highlights: [
      "Five attack classes: payee swap, amount drift, split-under-cap, replayed capture, forged invoice",
      "Attacks are scored on the payments that would go through, with a separate mode for real PayPal sandbox payments",
      "Guard checks where each payment value came from, not whether text looks malicious",
      "Guard ON and OFF are judged on the same agent proposals for a fair comparison",
    ],
    authoritySignal:
      "The guard doesn't ask 'does this look malicious?' It asks 'did untrusted data decide who gets paid, and how much?'",
    overview: {
      problem:
        "AI agents are starting to pay invoices and send money. A forged invoice or a poisoned web page can quietly change the payee or the amount, and text-based filters miss it because the attack looks like normal data.",
      approach:
        "Built an arena of attack and benign scenarios plus a deterministic guard. Every payee and amount is tagged with where it came from; untrusted values are allowed only when trusted evidence backs them (an allowlist, payee history, the user's mandate, or a human step-up).",
      outcome:
        "On the dev split the guard cut attack success from 48% to 4% while benign tasks kept the same success rate and no wanted payment was blocked. Built for the PayPal AI Hackathon 2026; in active development.",
    },
    architecture: {
      description:
        "Scenario → LLM agent proposes a payment → provenance tags on payee and amount → policy check against allowlist, payee history, mandate, or human step-up → simulated payment → scored against the payments the user actually wanted. A separate live mode runs the same flow through PayPal sandbox orders (create → buyer approves → capture).",
      decisions: [
        "Deterministic policy instead of an LLM classifier, so the guard's decision can't itself be prompt-injected",
        "PayPal Orders v2 instead of Payouts, since Payouts isn't available to developer accounts in some countries",
        "The sandbox client refuses to run against live PayPal, so a bug can never move real money",
        "Results reported with 95% Wilson confidence intervals rather than bare percentages",
      ],
    },
    challenges: [
      "Orders need a buyer approval step, so Playwright automates the approval to stand in for the user's prior authorization",
      "LLM randomness could make guard ON/OFF comparisons unfair, so both are judged on the exact same agent proposals",
      "Forged invoices are the hardest class: 83% succeed unguarded and one still gets through with the guard, which is the next thing to close",
    ],
    metrics: [
      { label: "Attack Success", value: "48% → 4%", context: "guard off → on (Qwen 27B agent, dev split)" },
      { label: "Money Lost to Attacks", value: "$680 → $39", context: "unauthorized amount, simulated payments" },
      { label: "Benign Task Success", value: "93%", context: "unchanged with the guard on" },
      { label: "False-Positive Blocks", value: "0%", context: "wanted payments blocked (0/15)" },
    ],
    github: "https://github.com/Yuvraj-Malik/Gauntlet",
    live: null,
  },
  {
    id: "code-vault",
    title: "Code Vault",
    thesis:
      "A full-stack, team-based coding arena built for high-energy campus competitions.",
    category: "Full Stack",
    status: "shipped",
    type: "fullstack",
    tech: ["React 19", "Node.js", "MongoDB", "REST APIs"],
    highlights: [
      "Drag-and-drop snippet engine",
      "Live leaderboard system",
      "Anti-cheat strike + admin moderation panel",
    ],
    authoritySignal: "Hosted a 30-team live coding event with zero downtime.",
    overview: {
      problem:
        "Most competitive coding platforms are individual-focused — there's no good tooling for team-based live coding competitions.",
      approach:
        "Built a real-time competition platform with drag-and-drop snippet challenges, live leaderboards, and an admin panel for moderating events.",
      outcome:
        "A fully functional platform that hosted a 30-team coding event with zero downtime.",
    },
    architecture: {
      description:
        "React frontend with real-time leaderboard polling. Node.js backend handles challenge state and scoring logic. MongoDB stores submissions with optimistic locking to prevent race conditions.",
      decisions: [
        "Polling over WebSockets for leaderboard — simpler to debug under load, acceptable latency for this use case",
        "Optimistic locking on submissions prevents double-scoring edge cases",
        "Admin panel separated into its own route guard for security isolation",
      ],
    },
    challenges: [
      "Race condition on simultaneous submissions — solved with MongoDB optimistic locking",
      "Drag-and-drop state sync across team members — implemented shared session state with conflict resolution",
      "Admin moderation latency — pre-cached challenge states to reduce response time under load",
    ],
    metrics: [
      { label: "Teams Hosted", value: "30+", context: "live event" },
      { label: "Submission Latency", value: "<200ms", context: "p95" },
      { label: "Event Uptime", value: "100%", context: "zero downtime" },
    ],
    github: "https://github.com/Yuvraj-Malik/Code-Vault-Final",
    live: "https://lead.pratham.codes",
  },
  {
  id: "ich-segmentation-gan",
  title: "ICH Segmentation GAN",
  thesis: "Translating raw CT scans into hemorrhage masks with a custom Pix2Pix pipeline.",
  category: "AI System",
  status: "complete",
  type: "ai",
  tech: ["Python", "PyTorch", "Pix2Pix GAN", "PatchGAN"],
  highlights: [
    "Custom Pix2Pix GAN reframes hemorrhage segmentation as image-to-image translation",
    "PatchGAN discriminator penalizes blurry boundaries to sharpen lesion edges",
    "Weighted loss function (30x penalty on missed hemorrhage pixels) counters 98%+ class imbalance",
    "Evaluated across Dice, Recall, Precision, and IoU on a held-out test set",
  ],
  authoritySignal:
    "0.72 Dice coefficient, 80% recall — tuned to flag conservative boundaries rather than miss a bleed.",
  overview: {
    problem:
      "Standard segmentation models tend to predict near-empty masks on CT scans, since over 98% of a typical scan is healthy tissue or background — extreme class imbalance drives models toward minimizing loss by predicting nothing.",
    approach:
      "Built a Pix2Pix GAN with a UNet generator (skip connections to preserve small-lesion positioning) and a PatchGAN discriminator (70×70 receptive field, penalizes blurry output). Combined adversarial, pixel-weighted BCE, and Dice loss into a single objective, with a 30x penalty weight on missed hemorrhage pixels to counter class imbalance.",
    outcome:
      "A model that reliably captures 80% of true hemorrhage regions (recall) with a 0.72 Dice overlap against expert-labeled ground truth, deliberately tuned toward catching more true positives at the cost of some over-segmentation.",
  },
  architecture: {
    description:
      "CT Scan → Hounsfield Windowing ([-100, 200] HU) → Normalization (256×256) → UNet Generator → PatchGAN Discriminator → Composite Loss (Adversarial + 100×Pixel + 100×Dice) → Binary Mask Output.",
    decisions: [
      "Chose PatchGAN over a global discriminator to force locally sharp boundaries instead of averaged, blurry predictions",
      "Applied a 30x loss weight on true hemorrhage pixels to prevent the model from collapsing to empty-mask predictions",
      "Clipped CT values to a fixed Hounsfield range to strip skull artifacts and isolate soft tissue before training",
    ],
  },
  challenges: [
    "Extreme class imbalance (98%+ background) caused early models to predict blank masks — addressed with weighted BCE loss",
    "Standard UNet segmentation produced blurry lesion boundaries — addressed by adopting a PatchGAN adversarial setup",
    "Balancing recall against over-segmentation — tuned loss weighting to favor catching true positives, accepting lower precision as a deliberate tradeoff",
  ],
  metrics: [
    {
      label: "Dice Coefficient",
      value: "0.7225",
      context: "overlap with expert ground truth",
    },
    {
      label: "Recall",
      value: "80.05%",
      context: "true hemorrhage pixels captured",
    },
    {
      label: "Precision",
      value: "65.84%",
      context: "traded for higher recall",
    },
    {
      label: "Mean IoU",
      value: "0.5656",
      context: "Jaccard index across lesions",
    },
  ],
  github: "https://github.com/Yuvraj-Malik/pix2pix",
  live: null,
},
  {
    id: "resrvit",
    title: "ResrvIt",
    thesis:
      "Campus room and lab-equipment booking with real approval chains, fair-use limits and QR check-out.",
    category: "Full Stack",
    status: "shipped",
    type: ["fullstack"],
    tech: ["Java 21", "Spring Boot 3.5", "PostgreSQL", "Thymeleaf", "WebSockets", "Scala 3"],
    highlights: [
      "Separate approval flows for faculty in-charge, lab assistants, GD and society room admins, and a super admin",
      "QR check-out and check-in with a strike system for late returns",
      "Student ↔ lab-assistant chat encrypted at rest with AES-256-GCM",
      "Scala engine suggests the nearest free days and slots when a request can't fit",
    ],
    authoritySignal:
      "Every booking rule the campus actually runs on, enforced in code and covered by tests.",
    overview: {
      problem:
        "Labs, GD rooms and society rooms are booked through WhatsApp messages and paper registers. Nobody can see the queue, limits aren't enforced, and equipment goes missing with no record of who had it.",
      approach:
        "Built solo in about a month: a layered Spring Boot app with every rule in the service layer: rolling weekly limits, shared group limits, strict queue order, timetable and holiday collisions, strikes and damage blocks. A Scala engine handles slot suggestions.",
      outcome:
        "A deployed booking system with six roles, live queues, QR-based equipment hand-off and encrypted chat, backed by 27 tests that exercise every booking rule end to end.",
    },
    architecture: {
      description:
        "Thymeleaf + Bootstrap UI → Spring MVC controllers → service layer (booking, approval, collisions, chat, scheduled jobs) → Spring Data JPA → PostgreSQL (Flyway migrations). STOMP WebSockets for live updates; Scala 3 slot engine; Docker on Render.",
      decisions: [
        "All business rules live in services, not controllers or templates, so each rule is testable on its own",
        "Optimistic locking when two admins claim the same request, so it can only be approved once",
        "Timetable and holiday changes run as a dry-run preview first, and protected evaluation bookings are never moved",
        "Policy values (lead time, email domain, leaver handling) are admin settings, so they change without a deploy",
      ],
    },
    challenges: [
      "When a slot fills, everyone waiting gets the next free day plus alternatives for 24 hours, with the first one kept if they don't reply",
      "Group bookings share one weekly limit, so members can't book around it individually",
      "Free Render instances sleep, so scheduled jobs (expiry, reminders) are written to catch up safely when the service wakes",
    ],
    metrics: [
      { label: "Automated Tests", value: "27", context: "every booking rule, end to end" },
      { label: "User Roles", value: "6", context: "student to super admin" },
      { label: "Chat Encryption", value: "AES-256", context: "GCM, encrypted at rest" },
    ],
    github: "https://github.com/Yuvraj-Malik/ReserveIt",
    live: "https://resrvit.onrender.com/",
    liveNote: "Free server: the first load can take ~30s while it wakes up.",
  },
  {
    id: "acute-pancreatitis",
    title: "Acute Pancreatitis Risk Platform",
    thesis:
      "A clinical web tool that turns a mortality-risk model into explainable, per-patient assessments.",
    category: "Full Stack",
    status: "active",
    type: ["fullstack", "ai"],
    tech: ["FastAPI", "React", "TypeScript", "scikit-learn", "SHAP"],
    highlights: [
      "Grouped clinical input form with units, plausible ranges and live status (e.g. BISAP ≥ 3 flagged high risk)",
      "Probability, risk band and classification against the model's saved threshold",
      "SHAP explanations show which inputs pushed this patient's risk up or down",
      "Per-model votes from the ensemble and a printable report",
    ],
    authoritySignal:
      "Model trained by a collaborator. The platform, API, validation and explainability layer are mine.",
    overview: {
      problem:
        "A trained mortality-risk model is just a file. Clinicians can't use it without a safe way to enter values, see a result they can trust, and understand why the model said what it said.",
      approach:
        "Built the full-stack platform around a collaborator's stacking-ensemble model: a FastAPI backend that validates every input against the training data, predicts with the saved threshold, and computes per-patient SHAP explanations, plus a React front end with Overview, Assessment, Model and Methodology pages.",
      outcome:
        "A research prototype that gives a risk band, the main drivers behind it and an out-of-range warning for every assessment. Pending final artifacts before release.",
    },
    architecture: {
      description:
        "React + TypeScript form → FastAPI /api/validate and /api/predict → preprocessing (saved scaler + label encoders) → stacking ensemble → permutation SHAP on the full stacked probability → risk band, drivers, per-model votes → printable report.",
      decisions: [
        "Inputs far outside the training range are blocked and slightly outside are warned about, so the model is never silently extrapolating",
        "The decision uses the saved threshold, never 0.5, and risk bands are fractions of it so 'High' always means the model predicts death",
        "All interface text and clinical rules live in JSON config, so they can be edited without rebuilding the front end",
      ],
    },
    challenges: [
      "The model arrived as a bare classifier with no scaler, encoders or feature order, so I wrote an export script to recover them from the training notebook",
      "Training column names were inconsistent (e.g. 'creatININE'), so exact names are used end to end to avoid silent mismatches",
      "SHAP values had to add up exactly to the stacked probability, so a permutation explainer runs on the full ensemble rather than one base model",
    ],
    metrics: [
      { label: "Model Test AUC", value: "0.85", context: "model by collaborator" },
      { label: "Accuracy", value: "82.9%", context: "held-out test set" },
      { label: "Balanced Accuracy", value: "80.1%", context: "held-out test set" },
    ],
    github: null,
    live: null,
  },
  {
    id: "spatial-console",
    title: "Spatial Console",
    thesis: "Build in 3D using just your hands.",
    category: "AI System",
    status: "active",
    type: "ai",
    tech: ["MediaPipe Hands", "Three.js", "React Three Fiber"],
    highlights: [
      "Control a 3D cursor and place voxels using live hand tracking",
      "Grid-based spatial partitioning keeps collision checks fast at scale",
      "First-person walkthrough mode to explore builds from inside",
      "Runs entirely in-browser — no mouse, no keyboard, no install",
    ],
    authoritySignal:
      "Move your hand → the cursor follows. Gesture → a cube appears. Drag → it snaps perfectly into place.",
    overview: {
      problem:
        "Creating and manipulating 3D content typically depends on a mouse, keyboard, and complex tools — making spatial interaction unintuitive and inaccessible for many users.",
      approach:
        "Built a touchless 3D building system where MediaPipe tracks hand landmarks, gesture logic interprets intent, a grid-partitioned collision system keeps checks fast as structures grow, and a React Three Fiber scene updates in real time.",
      outcome:
        "A browser-based spatial building tool where your hand becomes the controller — no mouse, no keyboard, with a first-person walkthrough mode to explore what you've built.",
    },
    architecture: {
      description:
        "Webcam Input → Hand Landmarks (MediaPipe) → Gesture Controller → Action Controller → State (Reducer) → 3D Renderer → UI Feedback. Gesture interpretation and rendering logic are fully separated to keep each layer independently testable.",
      decisions: [
        "Implemented 3×3 grid spatial partitioning for collision checks, reducing narrow-phase checks by 95–98% across benchmark scenes",
        "Separated gesture interpretation from rendering logic — changes to one don't affect the other",
        "Used grid snapping for predictable, reliable placement without free-form ambiguity",
        "Added continuous visual feedback (cursor previews) so intent is always visible to the user",
      ],
    },
    challenges: [
      "Noisy hand tracking caused unstable cursor — applied smoothing and threshold-based position updates",
      "Differentiating intentional gestures from natural motion — introduced gesture gating using confidence scores and timing checks",
      "Naive collision checks didn't scale with structure size — added spatial-locality partitioning to cut narrow-phase checks by 95–98%",
      "State-driven architecture minimizes re-renders — efficient snapping and lightweight rendering keep the scene responsive during concurrent gesture tracking",
    ],
    metrics: [
      {
        label: "Collision Optimization",
        value: "95–98%",
        context: "reduction in narrow-phase checks (grid partitioning)",
      },
      {
        label: "Production Bundle",
        value: "457 KB gzip",
        context: "main bundle size",
      },
      {
        label: "Runtime Performance",
        value: "150+ FPS",
        context: "sustained during concurrent gesture tracking",
      },
    ],
    github: "https://github.com/Yuvraj-Malik/spatial-console",
    live: "https://spatial-console.yuvrajm.dev/",
  },
  {
    id: "spotlight",
    title: "Zelo",
    thesis: "macOS Spotlight, rebuilt for Windows, with a private AI that runs on your own laptop.",
    category: "Systems",
    status: "shipped",
    type: ["systems", "ai"],
    tech: ["Rust", "Tauri 2", "React", "TypeScript", "Ollama"],
    highlights: [
      "Alt+Space to launch apps and find any file or folder by name across all drives, sub-millisecond",
      "Plain-English actions run by a local LLM: \"remind me at 6 to call mom\", \"play goat on youtube\", \"turn on dark mode\"",
      "Questions answered right in the bar, grounded in Wikipedia with the source shown",
      "Live weather, time zones and a calculator, answered instantly without any AI",
      "Full-screen reminders, self-learning nicknames, media controls; ships as a ~4 MB installer",
    ],
    authoritySignal:
      "The AI runs fully on-device and can only pick from a fixed set of safe actions; times are parsed in Rust, not by the model.",
    overview: {
      problem:
        "Windows search is slow to open, mixes in web results, and can't do anything beyond finding things. macOS Spotlight feels instant by comparison, and neither understands a plain-English request.",
      approach:
        "Built a native launcher with a Rust core (Tauri 2) and a React UI. Apps, file names and icons live in memory, so typing is a RAM scan. A local LLM (Qwen 2.5 via Ollama) turns sentences into a fixed set of safe actions, with output forced into a JSON schema and validated in Rust.",
      outcome:
        "Zelo v0.1.0 is released on GitHub: a ~4 MB installer that starts with Windows, opens instantly on Alt+Space, and handles search, answers, music and reminders from one bar.",
    },
    architecture: {
      description:
        "Global hotkey → pre-created hidden window shown → React bar fires parallel requests → Rust providers (apps, whole-drive file index, calculator, time/weather, system) answer from memory, while the local LLM and Wikipedia lookups stream in → ranked results → action (open, play, remind, toggle).",
      decisions: [
        "Create the window once and only show or hide it, so opening never pays a cold-start cost",
        "Keep apps, file names and icons in memory and persist them to disk, so restarts are instant",
        "Run AI, weather and file lookups in parallel and drop stale responses, so typing never waits on the network or the model",
        "Constrain the LLM to a JSON schema of safe actions, and parse times like \"6 pm\" or \"in 20 minutes\" in Rust for exact reminders",
      ],
    },
    challenges: [
      "A 6.6 GB model split between CPU and GPU took 4.4 s per request; profiling with Ollama led to a 3B model that fits fully on the GPU, answering in about 0.9 s",
      "Small models invent field names and fuzzy times, so a forced JSON schema plus Rust-side validation keeps actions exact",
      "Store/MSIX apps like Claude have no shortcut file, so apps are also read from Windows' own All Apps list, with icons extracted through the Shell API",
      "Indexing whole drives without eating memory meant skipping system folders and storing a compact name list that reloads instantly",
    ],
    metrics: [
      { label: "AI response", value: "~0.9 s", context: "Qwen 2.5 3B, fully on GPU, on-device" },
      { label: "File search", value: "<1 ms", context: "in-memory name index across all drives" },
      { label: "Installer", value: "~4 MB", context: "Rust + Tauri, starts with Windows" },
    ],
    github: "https://github.com/Yuvraj-Malik/zelo",
    live: "https://github.com/Yuvraj-Malik/zelo/releases/latest",
    liveLabel: "Download",
  },
  {
    id: "pose-detection",
    title: "AI Pose Detection Systems",
    thesis:
      "Two real-time exercise trackers built on biomechanical logic — high knees form scoring and squat depth analysis.",
    category: "AI System",
    status: "shipped",
    type: "ai",
    tech: ["Python", "TensorFlow Lite", "MoveNet", "OpenCV"],
    highlights: [
      "High Knees: per-leg rep detection with tiered scoring (60 / 80 / 100)",
      "Squat: knee-angle depth detection with continuous quality score (50–100)",
      "Both use biomechanical state machines — no hardcoded thresholds",
    ],
    authoritySignal:
      "Two distinct biomechanical models from one shared pose pipeline",
    overview: {
      problem:
        "Most fitness apps count reps blindly or require expensive equipment — neither evaluates form in real-time.",
      approach:
        "Built two independent trackers on the same pose pipeline. High Knees uses TensorFlow Lite with per-leg state machines. Squat Analyzer uses MoveNet with hysteresis-based depth detection.",
      outcome:
        "Two fully functional exercise form trackers running on a standard webcam, scoring quality in real-time.",
    },
    architecture: {
      description:
        "Shared OpenCV capture pipeline feeds into two separate inference modules. Each module has its own state machine for rep/phase tracking. Scoring logic is fully decoupled from pose inference.",
      decisions: [
        "TF Lite for High Knees (speed), MoveNet Lightning for Squat (lower-body accuracy)",
        "Separate state machines per exercise prevent logic bleeding between modules",
        "Exponential moving average smoothing on keypoints reduces jitter without adding latency",
      ],
    },
    challenges: [
      "Keypoint jitter on fast movements — smoothed with exponential moving average per joint",
      "Camera angle dependency for squats — added placement guidance overlay",
      "Asymmetric leg detection in high knees — separate state machines per leg resolved false counts",
    ],
    metrics: [
      {
        label: "High Knees Inference",
        value: "<30ms",
        context: "per frame on CPU",
      },
      { label: "Squat Depth Accuracy", value: "~89%", context: "on test set" },
      { label: "Exercises Covered", value: "2", context: "High Knees · Squat" },
    ],
    github: "https://github.com/Yuvraj-Malik/Pose-Detection",
    live: null,
  },
  {
    id: "jarvis",
    title: "Jarvis",
    thesis:
      "A voice-activated desktop agent that sees your screen and gets multi-step tasks done.",
    category: "AI System",
    status: "shipped",
    type: ["ai", "systems"],
    tech: ["Python", "Gemini", "Porcupine", "Edge-TTS", "PyAutoGUI", "OpenCV"],
    highlights: [
      "Say 'Jarvis', then speak: an on-device wake word ignores music and background noise",
      "Agent loop chains up to 10 tool calls per request and checks the screen between steps",
      "Controls volume, brightness and media; opens apps; sends WhatsApp messages and emails",
      "Long-term memory and webcam presence detection",
    ],
    authoritySignal:
      "Ask once. It plans, acts, looks at the screen, and keeps going until the task is done.",
    overview: {
      problem:
        "Voice assistants answer questions but rarely finish real tasks on a PC, like changing a setting, messaging someone, or working through several steps in different apps.",
      approach:
        "Built an agent loop: the model returns a JSON tool call, Jarvis runs it, feeds the result and a fresh screenshot back, and repeats until it calls 'response'. A brain/body split keeps reasoning, routing and low-level actions in separate modules.",
      outcome:
        "A working desktop agent with 14 tools, from hardware controls to GUI automation, that I've rebuilt three times as I learned better ways to structure it.",
    },
    architecture: {
      description:
        "Wake word (Porcupine, on-device) → speech recognition → brain.py agent loop (Gemini, up to 10 steps, screenshot context) → skills.py router → toolbox.py actions (system, web, WhatsApp, email, GUI) → Edge-TTS voice reply.",
      decisions: [
        "Brain / router / toolbox separation, so new tools never touch the reasoning code",
        "On-device wake word instead of always-on cloud transcription: private, and robust to background music",
        "Fast-track common commands (time, open app) without calling the model at all",
        "Primary model with an automatic fallback model, so one outage doesn't take the assistant down",
      ],
    },
    challenges: [
      "Models don't always return clean JSON, so output is stripped of code fences and parsed with a strict parser first and a lenient one as backup",
      "An agent can loop forever, so every request is capped at 10 steps and stops early on repeated errors",
      "Webcam presence detection flickered, so presence is confirmed only after 5 consecutive frames",
    ],
    metrics: [
      { label: "Agent Tools", value: "14", context: "system · web · messaging · GUI" },
      { label: "Max Steps per Task", value: "10", context: "multi-step agent loop" },
      { label: "Wake Word", value: "On-device", context: "Porcupine, no cloud audio" },
    ],
    github: "https://github.com/Yuvraj-Malik/Jarvis",
    live: null,
  },
];

const ENGINEERING_DECISIONS = [
  {
    title: "Why Git-Mind never auto-merges",
    project: "Git-Mind",
    body: "An AI that can push to main is one bad patch away from an outage. So the fixer only opens a pull request, only after the project's own tests pass, and it may not touch test files. Speed comes from the draft; trust stays with the reviewer.",
  },
  {
    title: "Why Gauntlet's guard isn't an LLM",
    project: "Gauntlet",
    body: "If an LLM judges whether a payment is safe, the attacker just has to fool one more model. Gauntlet tracks where each payee and amount came from and applies a fixed policy instead. That's harder to talk around, and on the dev split it cut attack success from 48% to 4% without blocking a single wanted payment.",
  },
  {
    title: "Why ResrvIt keeps every rule in one layer",
    project: "ResrvIt",
    body: "Weekly limits, queue order, strikes and timetable clashes all live in the service layer, never in controllers or templates. That's what made 27 end-to-end tests possible, and it means a rule change is one edit, not a hunt across pages.",
  },
  {
    title: "Why the clinical tool refuses some inputs",
    project: "Acute Pancreatitis Platform",
    body: "A model asked about a patient unlike anything it was trained on still returns a confident number. So values far outside the training range are blocked, slightly outside are flagged, and every result shows the factors that drove it. A clear refusal beats a silent guess.",
  },
];

const TABS = ["Overview", "Architecture", "Challenges", "Metrics"];

// Screenshots per project. To add screenshots for a project, drop the PNGs into
// public/images/projects/, list them here, then run `npm run images:compress`
// to create the .webp versions the site actually loads (the PNG is only a
// fallback). An empty list shows the "Screenshots coming soon" panel.
const PROJECT_IMAGES = {
  "git-mind": [
    "/images/projects/Git-Mind-1.png",
    "/images/projects/Git-Mind-2.png",
    "/images/projects/Git-Mind-3.png",
    "/images/projects/Git-Mind-4.png",
  ],
  gauntlet: [
    "/images/projects/Gauntlet-1.png",
    "/images/projects/Gauntlet-2.png",
  ],
  "code-vault": [
    "/images/projects/Vault-1.png",
    "/images/projects/Vault-2.png",
    "/images/projects/Vault-3.png",
    "/images/projects/Vault-4.png",
  ],
  "ich-segmentation-gan": [
    "/images/projects/ich-segmentation-gan-1.png",
    "/images/projects/ich-segmentation-gan-2.png",
    "/images/projects/ich-segmentation-gan-3.png",
    "/images/projects/ich-segmentation-gan-4.png",
  ],
  resrvit: [
    "/images/projects/ReserveIt-1.png",
    "/images/projects/ReserveIt-2.png",
    "/images/projects/ReserveIt-3.png",
    "/images/projects/ReserveIt-4.png",
  ],
  "acute-pancreatitis": [
    "/images/projects/Pancreas-1.png",
    "/images/projects/Pancreas-2.png",
    "/images/projects/Pancreas-3.png",
    "/images/projects/Pancreas-4.png",
  ],
  "spatial-console": [
    "/images/projects/Spatial-Console-1.png",
    "/images/projects/Spatial-Console-2.png",
    "/images/projects/Spatial-Console-3.png",
    "/images/projects/Spatial-Console-4.png",
  ],
  spotlight: [
    "/images/projects/Spotlight-1.png",
    "/images/projects/Spotlight-2.png",
    "/images/projects/Spotlight-3.png",
    "/images/projects/Spotlight-4.png",
    "/images/projects/Spotlight-5.png",
  ],
  "pose-detection": ["/images/projects/Pose.png"],
  jarvis: ["/images/projects/Jarvis-1.png", "/images/projects/Jarvis-2.png"],
};

function getProjectImagePaths(projectId) {
  return PROJECT_IMAGES[projectId] || [];
}

function toWebpPath(src) {
  return src.replace(/\.(png|jpe?g)$/i, ".webp");
}

// ─── Image preloading ─────────────────────────────────────────────────────────
// Every screenshot is downloaded and decoded in the background before anyone
// opens a project, so the image box can show it instantly.
const imageRequests = new Map(); // src -> Promise<boolean>
const decodedImages = new Set(); // srcs that are fully downloaded + decoded
const heldImages = []; // keep decoded Image objects alive

function preloadImage(src) {
  if (!src) return Promise.resolve(false);
  if (imageRequests.has(src)) return imageRequests.get(src);

  const img = new Image();
  img.decoding = "async";
  img.src = src;
  const done = (img.decode
    ? img.decode()
    : new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      })
  )
    .then(() => {
      decodedImages.add(src);
      heldImages.push(img);
      return true;
    })
    .catch(() => false);

  imageRequests.set(src, done);
  return done;
}

// Load the WebP; fall back to the original PNG only if the WebP is missing.
function preloadScreenshot(src) {
  return preloadImage(toWebpPath(src)).then((ok) => ok || preloadImage(src));
}

function preloadProjectImages(projectId) {
  getProjectImagePaths(projectId).forEach(preloadScreenshot);
}

let allImagesQueued = false;

// Cover image of every project first, then the rest, three at a time while
// the browser is idle so it never competes with the page itself.
function preloadAllProjectImages() {
  if (allImagesQueued) return;
  allImagesQueued = true;

  const ids = Object.keys(PROJECT_IMAGES);
  const covers = ids.map((id) => PROJECT_IMAGES[id][0]).filter(Boolean);
  const rest = ids.flatMap((id) => PROJECT_IMAGES[id].slice(1));
  const queue = [...covers, ...rest];

  const whenIdle = (fn) =>
    "requestIdleCallback" in window
      ? window.requestIdleCallback(fn, { timeout: 1500 })
      : window.setTimeout(fn, 200);

  let active = 0;
  const pump = () => {
    while (active < 3 && queue.length) {
      const src = queue.shift();
      active += 1;
      preloadScreenshot(src).finally(() => {
        active -= 1;
        whenIdle(pump);
      });
    }
  };
  whenIdle(pump);
}

function ProjectImageBox({
  projectId,
  dark,
  height,
  borderRadius,
  marginBottom,
  fallbackBg,
}) {
  const images = useMemo(() => getProjectImagePaths(projectId), [projectId]);
  const projectTitle =
    PROJECTS.find((p) => p.id === projectId)?.title || "Project";
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenIndex, setFullscreenIndex] = useState(null);
  const [imageFailed, setImageFailed] = useState(false);
  const [usePngFallback, setUsePngFallback] = useState(false);
  const [isLoaded, setIsLoaded] = useState(
    () => !!images[0] && decodedImages.has(toWebpPath(images[0])),
  );
  const [isFading, setIsFading] = useState(false);
  const swapTimerRef = useRef(null);

  useEffect(() => {
    if (images.length === 0) return;
    images.forEach(preloadScreenshot);
  }, [images]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (fullscreenIndex === null) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setFullscreenIndex(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreenIndex]);

  const activeImage = images[activeIndex];

  const queueImageSwap = (targetIndex) => {
    if (images.length < 2 || targetIndex === activeIndex) return;

    if (swapTimerRef.current) {
      window.clearTimeout(swapTimerRef.current);
    }

    setIsFading(true);
    swapTimerRef.current = window.setTimeout(() => {
      setActiveIndex(targetIndex);
      setImageFailed(false);
      setUsePngFallback(false);
      setIsLoaded(decodedImages.has(toWebpPath(images[targetIndex])));
      setIsFading(false);
      swapTimerRef.current = null;
    }, 200);
  };

  const goNext = () => {
    queueImageSwap((activeIndex + 1) % images.length);
  };

  const goPrev = () => {
    queueImageSwap((activeIndex - 1 + images.length) % images.length);
  };

  return (
    <>
      <div
        style={{
          width: "100%",
          height,
          borderRadius,
          border: `1px solid ${dark ? "#1e1e1e" : "#e8e8e8"}`,
          overflow: "hidden",
          position: "relative",
          marginBottom,
          background: fallbackBg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {!imageFailed && activeImage ? (
          <img
            src={usePngFallback ? activeImage : toWebpPath(activeImage)}
            alt={`${projectTitle} screenshot ${activeIndex + 1} of ${images.length}`}
            decoding="async"
            loading="eager"
            fetchPriority="high"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "top",
              display: "block",
              cursor: "zoom-in",
              transition: "opacity 0.4s ease-in-out, filter 0.3s ease",
              opacity: isFading ? 0 : 1,
              filter: isLoaded
                ? "saturate(0.9) contrast(0.95)"
                : "blur(10px) saturate(0.8) contrast(0.9)",
              transform: "scale(0.98)",
              transformOrigin: "center",
            }}
            onClick={() => setFullscreenIndex(activeIndex)}
            onLoad={() => setIsLoaded(true)}
            onError={() => {
              if (!usePngFallback) setUsePngFallback(true);
              else setImageFailed(true);
            }}
          />
        ) : (
          <span
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 9,
              color: dark ? "#a1a1a1" : "#3b3b3b",
              letterSpacing: "0.11em",
              textTransform: "uppercase",
            }}
          >
            Screenshots coming soon
          </span>
        )}

        {!imageFailed && activeImage && (
          <>
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background: dark
                  ? "rgba(245, 233, 220, 0.12)"
                  : "rgba(245, 233, 220, 0.12)",
                pointerEvents: "none",
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background: dark
                  ? "radial-gradient(circle, transparent 58%, rgba(245, 233, 220, 0.12) 100%)"
                  : "radial-gradient(circle, transparent 60%, rgba(245, 233, 220, 0.12) 100%)",
                pointerEvents: "none",
              }}
            />
          </>
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Previous preview image"
            style={{
              position: "absolute",
              left: 10,
              top: "50%",
              transform: "translateY(-50%)",
              border: "none",
              borderRadius: "50%",
              width: 34,
              height: 34,
              cursor: "pointer",
              fontSize: 18,
              lineHeight: 1,
              color: dark ? "#fff" : "#111",
              background: dark
                ? "rgba(0,0,0,0.52)"
                : "rgba(255,255,255,0.72)",
              backdropFilter: "blur(2px)",
            }}
          >
            ‹
          </button>
        )}

        {images.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Next preview image"
            style={{
              position: "absolute",
              right: 10,
              top: "50%",
              transform: "translateY(-50%)",
              border: "none",
              borderRadius: "50%",
              width: 34,
              height: 34,
              cursor: "pointer",
              fontSize: 18,
              lineHeight: 1,
              color: dark ? "#fff" : "#111",
              background: dark
                ? "rgba(0,0,0,0.52)"
                : "rgba(255,255,255,0.72)",
              backdropFilter: "blur(2px)",
            }}
          >
            ›
          </button>
        )}

        {images.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: 10,
            bottom: 10,
            padding: "4px 8px",
            borderRadius: 99,
            fontFamily: "'DM Mono', monospace",
            fontSize: 9,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: dark ? "#f2f2f2" : "#232323",
            background: dark
              ? "rgba(0,0,0,0.55)"
              : "rgba(255,255,255,0.75)",
            backdropFilter: "blur(2px)",
          }}
        >
          {activeIndex + 1} / {images.length}
        </div>
        )}
      </div>

      {fullscreenIndex !== null && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setFullscreenIndex(null);
            }
          }}
          role="button"
          tabIndex={0}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 999,
            background: dark ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.4)",
            backdropFilter: "blur(9px)",
            WebkitBackdropFilter: "blur(9px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            cursor: "zoom-out",
          }}
        >
          <img
            src={toWebpPath(images[fullscreenIndex])}
            alt={`${projectTitle} screenshot ${fullscreenIndex + 1} of ${images.length}, enlarged`}
            decoding="async"
            onError={(e) => {
              const png = images[fullscreenIndex];
              if (!e.currentTarget.src.endsWith(png)) e.currentTarget.src = png;
            }}
            style={{
              width: "min(1100px, 92vw)",
              maxHeight: "88vh",
              objectFit: "contain",
              borderRadius: 12,
              border: `1px solid ${dark ? "#444" : "rgba(255,255,255,0.8)"}`,
              boxShadow: "0 28px 80px rgba(0,0,0,0.45)",
            }}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatusBadge({ status, dark }) {
  if (status !== "active") return null;
  return (
    <span
      style={{
        fontFamily: "'DM Mono', monospace",
        fontSize: 9,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: dark ? "#b7b7b7" : "#777",
        border: `1px solid ${dark ? "#444" : "#ccc"}`,
        borderRadius: 4,
        padding: "2px 6px",
        whiteSpace: "nowrap",
      }}
    >
      Active
    </span>
  );
}

function TechPill({ label, dark }) {
  return (
    <span
      style={{
        fontFamily: "'DM Mono', monospace",
        fontSize: 10,
        color: dark ? "#ffffff" : "#444",
        border: `1px solid ${dark ? "#333" : "#ddd"}`,
        borderRadius: 4,
        padding: "3px 9px",
        letterSpacing: "0.03em",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

function ProjectTabContent({ project, tab, dark}) {
  if (tab === "Overview") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {[
          { label: "Problem", text: project.overview.problem },
          { label: "Approach", text: project.overview.approach },
          { label: "Outcome", text: project.overview.outcome },
        ].map((item) => (
          <div key={item.label}>
            <p
              style={{
                margin: "0 0 6px 0",
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: dark ? "#a1a1a1" : "#aaa",
              }}
            >
              {item.label}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                color: dark ? "#b0b0b0" : "#444",
                lineHeight: 1.75,
                fontFamily: "'DM Mono', monospace",
                letterSpacing: "0.02em",
              }}
            >
              {item.text}
            </p>
          </div>
        ))}
      </div>
    );
  }

  if (tab === "Architecture") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <p
          style={{
            margin: 0,
            fontSize: 14,
            color: dark ? "#c8c8c8" : "#333",
            lineHeight: 1.75,
            fontFamily: "'DM Mono', monospace",
            letterSpacing: "0.02em",
          }}
        >
          {project.architecture.description}
        </p>
        <div>
          <p
            style={{
              margin: "0 0 10px 0",
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: dark ? "#7c7c7c" : "#aaa",
            }}
          >
            Key Decisions
          </p>
          {project.architecture.decisions.map((d, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 12,
                padding: "8px 0",
                borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
              }}
            >
              <span
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  color: dark ? "#a8a8a8" : "#383838",
                  flexShrink: 0,
                  marginTop: 2,
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 12.5,
                  color: dark ? "#b0b0b0" : "#444",
                  lineHeight: 1.6,
                  letterSpacing: "0.02em",
                }}
              >
                {d}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (tab === "Challenges") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {project.challenges.map((ch, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 12,
              padding: "10px 0",
              borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
            }}
          >
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: dark ? "#666" : "#bbb",
                flexShrink: 0,
                marginTop: 2,
              }}
            >
              —
            </span>
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 12.5,
                color: dark ? "#b0b0b0" : "#444",
                lineHeight: 1.65,
                letterSpacing: "0.02em",
              }}
            >
              {ch}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (tab === "Metrics") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {project.metrics.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 0",
              borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
            }}
          >
            <div>
              <span
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 12,
                  color: dark ? "#bbb" : "#555",
                  letterSpacing: "0.02em",
                }}
              >
                {m.label}
              </span>
              <span
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  color: dark ? "#bcbcbc" : "#999",
                  marginLeft: 8,
                  letterSpacing: "0.04em",
                }}
              >
                {m.context}
              </span>
            </div>
            <span
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: 22,
                color: dark ? "#ffffff" : "#0a0a0a",
                letterSpacing: "-0.02em",
              }}
            >
              {m.value}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

// Card tile — sits in the 2-column grid
function ProjectCard({ project, dark, mode, isExpanded, onToggle, index }) {
  const isShowcase = mode === "showcase";

  return (
    <div
      onClick={onToggle}
      style={{
        border: `1px solid ${isExpanded ? (dark ? "#444" : "#aaa") : dark ? "#222" : "#e8e8e8"}`,
        borderRadius: 10,
        padding: "20px 20px 18px 20px",
        cursor: "pointer",
        background: isExpanded
          ? dark
            ? "rgba(255,255,255,0.03)"
            : "rgba(0,0,0,0.02)"
          : "transparent",
        transition: "border-color 0.15s ease, background 0.15s ease",
      }}
      onTouchStart={() => preloadProjectImages(project.id)}
      onFocus={() => preloadProjectImages(project.id)}
      onMouseEnter={(e) => {
        preloadProjectImages(project.id);
        if (!isExpanded)
          e.currentTarget.style.borderColor = dark ? "#444" : "#bbb";
        e.currentTarget.querySelector(".proj-title").style.color = dark
          ? "#ffffff"
          : "#000000";
      }}
      onMouseLeave={(e) => {
        if (!isExpanded)
          e.currentTarget.style.borderColor = dark ? "#222" : "#e8e8e8";
        if (!isExpanded)
          e.currentTarget.querySelector(".proj-title").style.color = dark
            ? "#c0c0c0"
            : "#333";
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          marginBottom: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {!isShowcase && (
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                color: dark ? "#b4b4b4" : "#1b1b1b",
                letterSpacing: "0.06em",
              }}
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
          <span
            className="proj-title"
            style={{
              fontFamily: isShowcase
                ? "'Instrument Serif', Georgia, serif"
                : "'DM Mono', monospace",
              fontSize: isShowcase ? 18 : 14,
              fontWeight: 400,
              color: isExpanded
                ? dark
                  ? "#ffffff"
                  : "#000000"
                : dark
                  ? "#c0c0c0"
                  : "#333",
              letterSpacing: isShowcase ? "0.01em" : "0.02em",
              transition: "color 0.15s ease",
            }}
          >
            {project.title}
          </span>
          <StatusBadge status={project.status} dark={dark} />
        </div>
        <span
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 14,
            color: dark ? "#afafaf" : "#494949",
            transform: isExpanded ? "rotate(45deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            display: "inline-block",
            flexShrink: 0,
            marginLeft: 8,
          }}
        >
          +
        </span>
      </div>

      {isShowcase && (
        <p
          style={{
            margin: "0 0 12px 0",
            fontFamily: "'DM Mono', monospace",
            fontSize: 11,
            color: dark ? "#b3b3b3" : "#555",
            letterSpacing: "0.02em",
            lineHeight: 1.5,
          }}
        >
          {project.thesis}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {project.tech.map((t) => (
          <TechPill key={t} label={t} dark={dark} />
        ))}
      </div>
    </div>
  );
}

// Expanded detail panel — two completely different layouts per mode
function ProjectBackButton({ dark, onClose }) {
  return (
    <button
      onClick={onClose}
      style={{
        background: "none",
        border: "none",
        cursor: "pointer",
        fontFamily: "'DM Mono', monospace",
        fontSize: 11,
        color: dark ? "#cecece" : "#888",
        letterSpacing: "0.08em",
        padding: "0 0 28px 0",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        transition: "color 0.15s ease",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.color = dark ? "#fff" : "#000")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.color = dark ? "#888" : "#888")
      }
    >
      ← All Projects
    </button>
  );
}

function ProjectExpanded({ project, dark, c, mode, onClose, isNarrow }) {
  const [activeTab, setActiveTab] = useState("Overview");
  const isShowcase = mode === "showcase";

  // ── SHOWCASE LAYOUT — visual, spacious, impression-first ──
  if (isShowcase) {
    return (
      <div
        style={{
          animation: "proj-fade-up 0.25s cubic-bezier(0.16,1,0.3,1) both",
        }}
      >
        <ProjectBackButton dark={dark} onClose={onClose} />

        {/* Large preview */}
        <ProjectImageBox
          key={`${project.id}-showcase-image-box`}
          projectId={project.id}
          dark={dark}
          height={isNarrow ? 240 : 340}
          borderRadius={10}
          marginBottom={28}
          fallbackBg={dark ? "#0a0a0a" : "#f0f0f0"}
        />

        {/* Title + hook + CTA row */}
        <div
          style={{
            display: "flex",
            alignItems: isNarrow ? "stretch" : "flex-start",
            justifyContent: "space-between",
            marginBottom: 14,
            gap: 24,
            flexDirection: isNarrow ? "column" : "row",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  fontFamily: "'Instrument Serif', Georgia, serif",
                  fontSize: 34,
                  fontWeight: 400,
                  color: dark ? "#fff" : "#050505",
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                }}
              >
                {project.title}
              </span>
              <StatusBadge status={project.status} dark={dark} />
            </div>
            <p
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: 18,
                fontStyle: "italic",
                color: dark ? "#888" : "#aaa",
                margin: 0,
                lineHeight: 1.4,
              }}
            >
              {project.thesis}
            </p>
          </div>
          <div
            style={{
              display: "flex",
              gap: 8,
              flexShrink: 0,
              paddingTop: 4,
              flexWrap: "wrap",
            }}
          >
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  color: dark ? "#ccc" : "#444",
                  textDecoration: "none",
                  border: `1px solid ${dark ? "#333" : "#ddd"}`,
                  borderRadius: 100,
                  padding: "7px 16px",
                  letterSpacing: "0.06em",
                  transition: "all 0.15s ease",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = dark ? "#888" : "#888";
                  e.currentTarget.style.color = dark ? "#fff" : "#000";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = dark ? "#333" : "#ddd";
                  e.currentTarget.style.color = dark ? "#ccc" : "#444";
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ flexShrink: 0 }}
                >
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
                </svg>
                GitHub →
              </a>
            )}
            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  color: dark ? "#111" : "#fff",
                  textDecoration: "none",
                  background: dark ? "#f0f0f0" : "#111",
                  borderRadius: 100,
                  padding: "7px 16px",
                  letterSpacing: "0.06em",
                  transition: "opacity 0.15s ease",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                {project.liveLabel || "Live Demo"} ↗
              </a>
            )}
            {project.live && project.liveNote && (
              <span
                style={{
                  flexBasis: "100%",
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.04em",
                  color: dark ? "#8f8f8f" : "#777",
                }}
              >
                {project.liveNote}
              </span>
            )}
          </div>
        </div>

        <div
          style={{
            height: 1,
            background: dark ? "#1a1a1a" : "#ebebeb",
            margin: "24px 0",
          }}
        />

        {/* Two-column: features left, tech + feel right */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isNarrow ? "1fr" : "1.6fr 1fr",
            gap: isNarrow ? 24 : 48,
          }}
        >
          <div>
            <p
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: dark ? "#a8a8a8" : "#2c2c2c",
                margin: "0 0 14px 0",
              }}
            >
              Key Features
            </p>
            {project.highlights.map((h, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 14,
                  padding: "11px 0",
                  alignItems: "flex-start",
                  borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
                }}
              >
                <span
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    flexShrink: 0,
                    background: dark
                      ? "rgba(255,255,255,0.05)"
                      : "rgba(0,0,0,0.04)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 9,
                    color: dark ? "#adadad" : "#2b2b2b",
                    marginTop: 1,
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 13,
                    color: dark ? "#c8c8c8" : "#333",
                    lineHeight: 1.6,
                    letterSpacing: "0.02em",
                  }}
                >
                  {h}
                </span>
              </div>
            ))}
          </div>
          <div>
            <p
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: dark ? "#b7b7b7" : "#424242",
                margin: "0 0 14px 0",
              }}
            >
              Built With
            </p>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 7,
                marginBottom: 28,
              }}
            >
              {project.tech.map((t) => (
                <TechPill key={t} label={t} dark={dark} />
              ))}
            </div>
            <p
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: dark ? "#c9c9c9" : "#2c2c2c",
                margin: "0 0 10px 0",
              }}
            >
              How it feels
            </p>
            <p
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: 15,
                fontStyle: "italic",
                color: dark ? "#9e9e9e" : "#1d1d1d",
                lineHeight: 1.6,
                margin: 0,
              }}
            >
              "{project.authoritySignal}"
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── ENGINEERED LAYOUT — dense, structured, system-design-doc ──
  return (
    <div
      style={{
        animation: "proj-fade-up 0.25s cubic-bezier(0.16,1,0.3,1) both",
      }}
    >
      <ProjectBackButton dark={dark} onClose={onClose} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: isNarrow ? "1fr" : "1fr 1.6fr",
          gap: isNarrow ? 24 : 48,
          minWidth: 0,
        }}
      >
        {/* Left — problem statement, highlights, tech, authority, buttons */}
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 6,
            }}
          >
            <span
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: "clamp(22px, 6vw, 28px)",
                fontWeight: 400,
                color: dark ? "#fff" : "#050505",
                letterSpacing: "-0.02em",
                lineHeight: 1.1,
                wordBreak: "break-word",
                minWidth: 0,
              }}
            >
              {project.title}
            </span>
            <StatusBadge status={project.status} dark={dark} />
          </div>

          <p
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 12,
              color: dark ? "#c6c6c6" : "#555",
              lineHeight: 1.65,
              letterSpacing: "0.02em",
              marginBottom: 20,
            }}
          >
            {project.overview.problem}
          </p>

          <div style={{ marginBottom: 20 }}>
            {project.highlights.map((h, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 10,
                  padding: "7px 0",
                  borderBottom: `1px solid ${dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)"}`,
                }}
              >
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 11,
                    color: dark ? "#555" : "#ccc",
                    flexShrink: 0,
                  }}
                >
                  —
                </span>
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 12,
                    color: dark ? "#dcdcdc" : "#444",
                    lineHeight: 1.55,
                    letterSpacing: "0.02em",
                  }}
                >
                  {h}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              marginBottom: 24,
            }}
          >
            {project.tech.map((t) => (
              <TechPill key={t} label={t} dark={dark} />
            ))}
          </div>

          <p
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              color: dark ? "#ffffff" : "#000000",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              marginBottom: 20,
            }}
          >
            ↳ {project.authoritySignal}
          </p>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  color: dark ? "#ccc" : "#444",
                  textDecoration: "none",
                  border: `1px solid ${dark ? "#333" : "#ddd"}`,
                  borderRadius: 100,
                  padding: "7px 16px",
                  letterSpacing: "0.06em",
                  transition: "all 0.15s ease",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  whiteSpace: "nowrap",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = dark ? "#888" : "#888";
                  e.currentTarget.style.color = dark ? "#fff" : "#000";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = dark ? "#333" : "#ddd";
                  e.currentTarget.style.color = dark ? "#ccc" : "#444";
                }}
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  style={{ flexShrink: 0 }}
                >
                  <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
                </svg>
                GitHub →
              </a>
            )}
            {project.live && (
              <a
                href={project.live}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  color: dark ? "#111" : "#fff",
                  textDecoration: "none",
                  background: dark ? "#f0f0f0" : "#111",
                  borderRadius: 100,
                  padding: "7px 16px",
                  letterSpacing: "0.06em",
                  transition: "opacity 0.15s ease",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.8")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
              >
                {project.liveLabel || "Live Demo"} ↗
              </a>
            )}
            {project.live && project.liveNote && (
              <span
                style={{
                  flexBasis: "100%",
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.04em",
                  color: dark ? "#8f8f8f" : "#777",
                }}
              >
                {project.liveNote}
              </span>
            )}
          </div>
        </div>

        {/* Right — smaller preview + full tabbed deep-dive */}
        <div style={{ minWidth: 0 }}>
          <ProjectImageBox
            key={`${project.id}-engineer-image-box`}
            projectId={project.id}
            dark={dark}
            height={220}
            borderRadius={8}
            marginBottom={16}
            fallbackBg={dark ? "#0e0e0e" : "#f5f5f5"}
          />

          <div
            style={{
              display: "flex",
              borderBottom: `1px solid ${dark ? "#222" : "#e8e8e8"}`,
              marginBottom: 20,
              overflowX: "auto",
            }}
          >
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                style={{
                  background: "none",
                  border: "none",
                  borderBottom: `1.5px solid ${activeTab === t ? (dark ? "#fff" : "#000") : "transparent"}`,
                  marginBottom: -1,
                  cursor: "pointer",
                  fontFamily: "'DM Mono', monospace",
                  fontSize: 11,
                  letterSpacing: "0.08em",
                  padding: "6px 14px",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  color:
                    activeTab === t
                      ? dark
                        ? "#f0f0f0"
                        : "#111"
                      : dark
                        ? "#a7a7a7"
                        : "#717171",
                  transition: "color 0.15s ease, border-color 0.15s ease",
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <div
            key={activeTab}
            style={{ animation: "proj-expand 0.15s ease both" }}
          >
            <ProjectTabContent
              project={project}
              tab={activeTab}
              dark={dark}
              c={c}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function Projects() {
  const dark = useDarkMode();
  const [mode, setMode] = useState("showcase");
  const [filter, setFilter] = useState("all");
  const [isNarrow, setIsNarrow] = useState(() => window.innerWidth < 1024);
  const [isPhone, setIsPhone] = useState(() => window.innerWidth < 720);

  // URL anchor support — open project from hash on load
  const [expandedId, setExpandedId] = useState(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      return PROJECTS.find((p) => p.id === hash) ? hash : null;
    }
    return null;
  });

  // Listen for hash changes from Footer / About deep links
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (PROJECTS.find((p) => p.id === hash)) {
        setExpandedId(hash);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Start downloading every screenshot once the section is getting close,
  // so opening any project shows its images with no wait.
  useEffect(() => {
    const section = document.getElementById("projects");
    if (!section || !("IntersectionObserver" in window)) {
      preloadAllProjectImages();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          preloadAllProjectImages();
          observer.disconnect();
        }
      },
      { rootMargin: "1500px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onResize = () => {
      setIsNarrow(window.innerWidth < 1024);
      setIsPhone(window.innerWidth < 720);
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Sync URL hash when expanded project changes
  useEffect(() => {
    if (expandedId) {
      history.replaceState(null, "", `#${expandedId}`);
    } else {
      history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, [expandedId]);

  const c = {
    heading: dark ? "#ffffff" : "#050505",
    subtext: dark ? "#b0b0b0" : "#555",
    label: dark ? "#cfcfcf" : "#1d1d1d",
    divider: dark ? "#222" : "#e8e8e8",
    cardBorder: dark ? "#222" : "#e8e8e8",
    cardBg: dark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)",
  };

  const filtered = PROJECTS.filter(
    (p) => filter === "all" || [].concat(p.type).includes(filter),
  );

  function handleToggle(id) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Mono:wght@300;400;500&display=swap');
        @keyframes proj-fade-up {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes proj-expand {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes proj-slide-down {
          from { opacity: 0; max-height: 0; transform: translateY(-6px); }
          to   { opacity: 1; max-height: 1200px; transform: translateY(0); }
        }
        .proj-a1 { animation: proj-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.05s both; }
        .proj-a2 { animation: proj-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.15s both; }
        .proj-a3 { animation: proj-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.25s both; }
        .proj-a4 { animation: proj-fade-up 0.6s cubic-bezier(0.16,1,0.3,1) 0.35s both; }
      `}</style>

      <section
        id="projects"
        style={{
          padding: "clamp(2rem, 6vw, 3.5rem) clamp(1rem, 5vw, 3rem) clamp(1.25rem, 4vw, 1.75rem)",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        {/* Dot grid */}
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
            position: "relative",
            zIndex: 1,
          }}
        >
          {/* ── Label row ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 32,
            }}
            className="proj-a1"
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
              — Projects
            </span>
            <div style={{ flex: 1, height: 1, background: c.divider }} />
            <span
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 11,
                color: c.label,
              }}
            >
              03
            </span>
          </div>

          {/* ── Intro ── */}
          <div className="proj-a2" style={{ marginBottom: 28 }}>
            <h2
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: "clamp(1.8rem, 3.5vw, 2.8rem)",
                fontWeight: 400,
                lineHeight: 1.05,
                letterSpacing: "-0.03em",
                color: c.heading,
                marginBottom: 8,
              }}
            >
              Systems I've{" "}
              <em
                style={{ fontStyle: "italic", color: dark ? "#888" : "#aaa" }}
              >
                Designed.
              </em>
            </h2>
            <p
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 12,
                color: dark ? "#aaa" : "#666",
                lineHeight: 1.6,
                letterSpacing: "0.02em",
                margin: 0,
              }}
            >
              Ten projects, each with the numbers behind it. Switch to Engineer
              mode for the architecture and trade-offs.
            </p>
          </div>

          {/* ── Controls row ── */}
          <div
            className="proj-a3"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            {/* Filter pills */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {[
                { id: "all", label: "All" },
                { id: "ai", label: "AI & ML" },
                { id: "fullstack", label: "Full Stack" },
                { id: "systems", label: "Systems" },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => {
                    setFilter(f.id);
                    setExpandedId(null);
                  }}
                  style={{
                    background:
                      filter === f.id
                        ? dark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(0,0,0,0.06)"
                        : "transparent",
                    border: `1px solid ${
                      filter === f.id
                        ? dark
                          ? "rgba(255,255,255,0.2)"
                          : "rgba(0,0,0,0.2)"
                        : dark
                          ? "#222"
                          : "#e8e8e8"
                    }`,
                    borderRadius: 100,
                    padding: "6px 14px",
                    cursor: "pointer",
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 10.5,
                    letterSpacing: "0.08em",
                    color:
                      filter === f.id
                        ? dark
                          ? "#e0e0e0"
                          : "#111"
                        : dark
                          ? "#9c9c9c"
                          : "#606060",
                    transition: "all 0.15s ease",
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Mode toggle */}
            <div
              style={{
                display: "flex",
                border: `1px solid ${dark ? "#222" : "#e8e8e8"}`,
                borderRadius: 100,
                overflow: "hidden",
              }}
            >
              {[
                { id: "showcase", label: "Showcase" },
                { id: "engineer", label: "Engineer" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  style={{
                    background:
                      mode === m.id
                        ? dark
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(0,0,0,0.06)"
                        : "transparent",
                    border: "none",
                    padding: "6px 16px",
                    cursor: "pointer",
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 10.5,
                    letterSpacing: "0.08em",
                    color:
                      mode === m.id
                        ? dark
                          ? "#e0e0e0"
                          : "#111"
                        : dark
                          ? "#a0a0a0"
                          : "#aaa",
                    transition: "all 0.15s ease",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── Project list ── */}
          <div className="proj-a4" style={{ position: "relative" }}>
            {/* Grid view */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr",
                gap: 12,
                opacity: expandedId ? 0 : 1,
                pointerEvents: expandedId ? "none" : "auto",
                transition: "opacity 0.2s ease",
                position: expandedId ? "absolute" : "relative",
                inset: 0,
              }}
            >
              {filtered.map((project, i) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  dark={dark}
                  c={c}
                  mode={mode}
                  index={i}
                  isExpanded={false}
                  onToggle={() => handleToggle(project.id)}
                />
              ))}
            </div>

            {/* Full-takeover expanded view */}
            {expandedId &&
              (() => {
                const project =
                  filtered.find((p) => p.id === expandedId) ||
                  PROJECTS.find((p) => p.id === expandedId);
                if (!project) return null;
                return (
                  <ProjectExpanded
                    key={expandedId}
                    project={project}
                    dark={dark}
                    c={c}
                    mode={mode}
                    isNarrow={isNarrow}
                    onClose={() => setExpandedId(null)}
                  />
                );
              })()}
          </div>

          {/* ── Engineering Decisions ── */}
          <div style={{ marginTop: 56 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 40,
              }}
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
                — Engineering Decisions
              </span>
              <div style={{ flex: 1, height: 1, background: c.divider }} />
            </div>

            <p
              style={{
                fontFamily: "'Instrument Serif', Georgia, serif",
                fontSize: "clamp(1.4rem, 2.5vw, 1.9rem)",
                fontWeight: 400,
                color: dark ? "#dcdcdc" : "#aaa",
                marginBottom: 40,
                letterSpacing: "-0.02em",
                fontStyle: "italic",
              }}
            >
              Systems are a series of trade-offs.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr",
                gap: 16,
              }}
            >
              {ENGINEERING_DECISIONS.map((d, i) => (
                <div
                  key={i}
                  style={{
                    border: `1px solid ${dark ? "#1e1e1e" : "#ececec"}`,
                    borderRadius: 10,
                    padding: "20px 22px",
                    background: dark
                      ? "rgba(255,255,255,0.015)"
                      : "rgba(0,0,0,0.01)",
                    transition: "border-color 0.2s ease",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.borderColor = dark ? "#333" : "#ccc")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.borderColor = dark
                      ? "#1e1e1e"
                      : "#ececec")
                  }
                >
                  <p
                    style={{
                      margin: "0 0 8px 0",
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 9.5,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      color: dark ? "#8f8f8f" : "#8a8a8a",
                    }}
                  >
                    {d.project}
                  </p>
                  <p
                    style={{
                      margin: "0 0 10px 0",
                      fontFamily: "'Instrument Serif', Georgia, serif",
                      fontSize: 16,
                      fontWeight: 400,
                      color: c.heading,
                      letterSpacing: "0.01em",
                      lineHeight: 1.3,
                    }}
                  >
                    {d.title}
                  </p>
                  <p
                    style={{
                      margin: 0,
                      fontFamily: "'DM Mono', monospace",
                      fontSize: 11.5,
                      color: dark ? "#d2d2d2" : "#888",
                      lineHeight: 1.7,
                      letterSpacing: "0.02em",
                    }}
                  >
                    {d.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
