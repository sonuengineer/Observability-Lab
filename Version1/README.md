# Observability Lab — Version 1

> **Learn Observability by Breaking a System** — an interactive, hands-on
> observability simulator built around a simulated ride-share booking platform.

This is **Version 1** of the Observability Lab, built from `master.prmpt.md`.
No real infrastructure, no API keys, no backend required — everything is
simulated locally in the browser.

---

## 1. Requirements

- **Node.js 18 or newer** (built and tested with Node 20)
- npm (comes with Node)
- Any modern browser (Chrome, Edge, Firefox, Safari)

---

## 2. How to run it

### First time

```bash
cd Version1
npm install
```

### Start the dev server (recommended for learning/development)

```bash
npm run dev
```

Open **http://localhost:5173** in your browser. The dev server has hot-reload,
so changes to `src/` appear instantly. By default it listens on all interfaces
(`--host` is set in `vite.config.ts`).

### Production build + preview

```bash
npm run build       # type-checks and bundles → dist/
npm run preview     # serve the production build locally
```

`npm run preview` serves the built app at http://localhost:4173.

### Common commands

| Command | What it does |
|---|---|
| `npm run dev` | Start dev server with hot reload (port 5173) |
| `npm run build` | Type-check (`tsc -b`) + production bundle (`vite build`) |
| `npm run preview` | Serve the production build (port 4173) |

---

## 3. How to use it — a guided tour

The app is a **live simulation** that starts running as soon as it loads. The
whole point is to *do* observability: send traffic, break things, and watch
every telemetry signal react.

### 3.1 The global control bar (top of the screen)

| Control | What it does |
|---|---|
| **▶ Play / ⏸ Pause / ⏭ Step / ↻ Reset** | Run, freeze, advance one frame, or reset the whole simulation |
| **0.5x / 1x / 2x / 5x** | Simulation speed |
| **Low / Normal / High / Spike / Burst** | Traffic presets (also change the RPS slider) |
| **RPS slider** | Fine-tune requests per second (2–500) |
| **Scenarios** | One-click incident presets (see 3.3) |
| **Failure Injection** | Break individual services/dependencies (see 3.4) |
| **Search (⌘K / Ctrl+K)** | Global search across modules, logs, traces, glossary |

### 3.2 The five core flows to try (from the spec's acceptance tests)

**Flow A — Traffic → telemetry.** Press ▶ Play, set traffic to **High** or
**Spike**, then open **Metrics** → the request-rate chart climbs, logs appear
in **Logs**, traces appear in **Traces**.

**Flow B — Slow dependency.** Open **Failure Injection** and turn on
**Payment slow**. Now check:
- **Metrics** → p95/p99 climb
- **Traces** → the payment span becomes the fattest (slowest) bar
- **Logs** → timeouts appear
- **Service Map** → the Payment node/edges turn amber

**Flow C — Failure → SLO burn → alert.** Turn on **Payment failure** (or use
the *Payment Failure* scenario). Watch:
- **Metrics** → error rate ↑
- **SLO & Error Budget** → budget depletes, burn rate climbs
- **Dashboard** → the red alert banner and alert feed appear

**Flow D — Correlation.** In **Logs**, click **View Trace** on any error log →
you land on its trace → open a span → see the correlated logs for the same
`trace_id`. One ID everywhere.

**Flow E–G — Sampling & Cardinality.** In **Sampling & Cardinality**, run
head vs tail sampling batches (note errors are kept by tail, discarded by
head), and toggle cardinality attributes to watch query usefulness vs storage
cost trade-offs.

### 3.3 Scenario presets (top bar → "Scenarios")

One click applies a realistic incident configuration. Every scenario panel
explains **what changed**, **what to observe**, and **which signal to check
first**. Includes: Healthy System, Slow Dependency, Payment Failure, Redis
Failure, Database Slow, High Traffic, Traffic Spike, Silent Failure, Partial
Region Failure, Bad Deployment, Cascading Failure, and the 3AM Incident.

### 3.4 Failure injection (top bar → "Failure Injection")

21 switches that break the system in different ways — grouped by Dependencies,
Errors, Network, Resources, and Traffic. Toggle one on and watch *every* page
react from the same shared simulation state. Use **Clear all** to reset.

### 3.5 The 3AM Incident (capstone)

The final boss. A guided **15-step** investigation: detect the alert → check
SLO → burn rate → metrics → break down by region/payment/version → trace →
slow span → logs → deploy timeline → root cause → mitigate → verify → summary.
You get scored (with hints that cost nothing but are counted), and your rank
goes from *Observability Beginner* up to *Production Debugging Expert*.

### 3.6 Learning Center + Glossary

- **Learning Center** — all **28 modules**. Each has a beginner explanation,
  why it matters, a real-world example, an interactive simulation, a mini
  challenge with instant feedback, and a *Mark as complete* button.
  Progress is saved in `localStorage` (28/28 tracker in the sidebar).
- **Glossary** — searchable dictionary of ~44 terms with definitions,
  examples, and related concepts.
- **Global search (⌘K)** — find modules, logs, trace IDs, and glossary terms
  from anywhere; results jump you to the right page.

### 3.7 Education modes (sidebar selector)

The mode selector in the sidebar actually changes how the app teaches:

| Mode | What changes |
|---|---|
| **Beginner** | Every **"Explain this"** panel auto-opens (simple mode), scenario presets show a **guide banner** explaining what changed / what to observe / which signal to check first, and Learning-Center sims are pre-loaded. |
| **Guided** | Default — balanced: hints and explanations available on demand. |
| **Free Explore** | No hand-holding: "Explain this" panels stay closed, hints and scenario guides are hidden. Just the sandbox. |
| **Incident** | Tests your skills: hints are hidden everywhere, including the 3AM room and root-cause answer clues. |
| **Deep Dive** | "Explain this" panels auto-open in **Deep Dive mode** (with the real-world example) and Learning-Center sims are pre-loaded. |

The active mode is also shown as a badge in the top bar.

### 3.8 Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/⌘ + K` | Open global search |
| `Esc` | Close search / modals |

---

## 4. Project structure

```
Version1/
├── index.html
├── package.json / vite.config.ts / tsconfig*.json
└── src/
    ├── main.tsx / App.tsx        # entry + page routing + sim tick loop
    ├── index.css                 # Tailwind v4 theme + animations
    ├── lib/
    │   ├── engine.ts             # central zustand simulation engine (the heart)
    │   ├── scenarios.ts          # 12 scenario presets
    │   ├── modules.ts            # 28 learning modules
    │   ├── glossary.ts           # glossary terms
    │   ├── types.ts / utils.ts   # shared types + helpers
    ├── store/app.ts              # navigation, education mode, progress (persisted)
    ├── components/               # Shell, ServiceTopology, charts, UI primitives
    └── pages/                    # Dashboard … Glossary (14 pages)
```

The **simulation engine** (`src/lib/engine.ts`) is one zustand store that drives
everything: request particles, traces, spans, structured logs, counters/gauges/
histograms, RED/USE, SLO, error budget, burn rate, symptom-based alerts,
service-map health, sampling/cardinality demos, and the 3AM incident. Every
page derives from the same state — nothing is a static mockup.

---

## 5. What's implemented vs. the spec

**Fully implemented:** live simulator with animated request particles, trace
context / `traceparent`, W3C propagation demo, failure injection (21 modes),
12 scenario presets, metrics lab (Counters / Gauges / Histograms / percentiles),
RED, USE, Four Golden Signals, structured-log explorer with filters + jump-to-
trace, distributed trace viewer with spans, correlation across logs/metrics/
traces by `trace_id`, OpenTelemetry API → SDK → Collector → OTLP pipeline,
head vs tail sampling, cardinality cost/benefit lab, SLO calculator with exact
downtime math, error-budget animation, burn-rate simulator, symptom-based
alerting comparison, dynamic service map, eBPF visualization, continuous
profiling flamegraph, RUM with Core Web Vitals, the 15-step 3AM Incident with
scoring, 28 learning modules with challenges + progress, searchable glossary,
global search, Play/Pause/Step/Reset/speed controls, `prefers-reduced-motion`
support, localStorage persistence, responsive layout.

**Known limitations / not yet built (v1 gaps):**
- **Monolith → Microservices evolution** module (spec §48) is not yet built.
- The **incident summary notes** textarea in the 3AM room is not persisted.
- `Version2/` and `Vesion3/` folders contain in-progress stubs — this build
  intentionally lives in `Version1/` only.

---

## 6. Troubleshooting

- **Port 5173 already in use** → `npm run dev -- --port 5174` or edit
  `vite.config.ts`.
- **Nothing animates** → press **▶ Play** (or check the speed slider isn't at
  a low value); the sim pauses itself when you press Pause.
- **Charts look empty at first** → the series need a few seconds of traffic
  to fill; bump traffic to Normal/High.
- **Progress resets** → progress is stored in `localStorage` under
  `obslab-progress-v1`; clearing browser data clears it.
- **Windows** → run the commands in Git Bash or any POSIX shell (the repo is
  developed with `bash` semantics).
