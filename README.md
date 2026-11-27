<<<<<<< HEAD
# MetalLCA AI — Sustainable Metallurgy & Mining Platform

An AI-driven Life Cycle Assessment (LCA) platform designed to transform sustainability practices in the metallurgy and mining sector (Aluminum, Copper, and Nickel).

Automates inventory data estimation, ISO 14040/44 impact calculations, circularity scenario comparisons (recycled vs. virgin material), and carbon credit revenue modeling for Net-Zero targets and EU CBAM compliance.

---

## 🌟 Key Features

- **Interactive Circularity Twin**: Real-time slider comparing virgin smelting vs. recycled scrap remelt across 6 ISO impact categories (GWP, Energy, Water, Air, Waste, Resource Depletion).
- **AI-Powered Missing Data Imputation**: XGBoost & Bayesian regression engine that estimates missing LCI data with SHAP explainability drivers and ±95% confidence intervals.
- **Real-Time SCADA Telemetry**: Simulates live potline sensor feeds with Isolation Forest anomaly detection for PFC anode effects and voltage surges.
- **Carbon Finance & EU CBAM Engine**: Maps abated emissions directly to Verra VCS, Gold Standard, and EU CBAM benchmarks with a 5-year cashflow projection.
- **Role-Based Workspaces (RBAC)**: Tailored interfaces for Sustainability Analysts, Plant Operators, ESG Executives, and Third-Party Auditors.
- **ISO 14040/44 Audit Packages**: Export auditable verification packages in JSON and CSV with cryptographic input snapshots.

---

## 🛠 Tech Stack

- **Frontend**: Vanilla ES Modules, Pastel Light Design System, SVG Charts (Sankey, Telemetry, Radar, Pareto)
- **Backend / Calculation Engine**: Node.js deterministic LCA engine (ISO-compliant ReCiPe 2016, IPCC AR6, TRACI 2.1, CML-IA)
- **Data & Standards**: Ecoinvent 4.1, GHG Protocol, EU CBAM Annex III

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)

### Run Locally
```bash
# Clone the repository
git clone https://github.com/Nehal848/Aluts.git
cd Aluts

# Start the platform
node server.mjs
```

Open your browser at:
👉 **`http://localhost:4173/`**

---

## 📁 Repository Structure

```
├── public/
│   ├── index.html                  # HTML entry point with Plus Jakarta Sans & Fraunces
│   ├── styles.css                  # Pastel light design system + workspace themes
│   └── src/
│       ├── app.js                  # Main application state machine & controller
│       ├── components/charts.js    # SVG Chart renderers (Sankey, Line, Bar, Pareto)
│       ├── data/metalProjects.js   # Metallurgy project models (Al, Cu, Ni)
│       ├── engine/
│       │   ├── lcaEngine.js        # Deterministic 6-module LCA engine
│       │   ├── aiLayer.js          # XGBoost imputation & anomaly detection
│       │   └── carbonFinance.js    # Carbon credits & 5-year cashflow engine
│       └── views/
│           ├── landingView.js      # Pastel interactive landing page
│           ├── loginView.js        # Split-screen role clearance portal
│           ├── dashboardView.js    # Executive KPI dashboard & Sankey diagram
│           ├── ingestionView.js    # SCADA & ERP data connectors + CSV ETL
│           ├── scenariosView.js    # Circularity scenario simulator & Pareto curve
│           ├── aiLayerView.js      # ML model registry & SHAP explanations
│           ├── carbonView.js       # Carbon credits & CBAM exposure calculator
│           ├── reportsView.js      # ISO 14040 audit reports & JSON export
│           └── architectureView.js # 8-Layer system architecture explorer
├── tests/
│   └── lca-engine.test.mjs         # Unit tests (4/4 passing)
├── server.mjs                      # HTTP static server & API health endpoint
└── package.json
```

---

## 📜 License
MIT License
=======
# CircuLCA

AI-driven Circular Life Cycle Assessment (LCA) and Optimization Platform for mining and metallurgy (aluminium & copper).

## Quick Start (Single Command)

Run directly with Node.js (no `npm install` needed — zero external dependencies):

```bash
npm start
```

Or equivalently:

```bash
node server.js
```

On Windows, you can also run `start.bat` (or double-click it).

The server starts on `http://127.0.0.1:3000` (or `PORT=<port> npm start`) and opens your default browser automatically. Use `npm run serve` (`node server.js --no-open`) to start without auto-opening a browser window.

## Project Structure

```text
LCA/
├── package.json        # npm scripts (start, serve, check)
├── server.js           # Zero-dependency Node HTTP server
├── start.bat           # Windows launcher
├── README.md           # Project overview & run instructions
├── public/             # Web application pages
│   ├── index.html      # 3D landing page
│   ├── login.html      # Role-based sign-in / registration
│   ├── dashboard.html  # Main sustainability KPIs & material flow
│   ├── data-input.html # 6-step LCA data wizard with AI gap-filling
│   ├── scenario.html   # What-if circularity optimizer & charts
│   ├── reports.html    # Analytics, hotspots, carbon credits & exports
│   ├── assistant.html  # AI LCA Q&A assistant
│   └── settings.html   # Profile, org, team, integrations & appearance
├── scripts/
│   └── check.js        # Validates links and inline JS syntax (`npm run check`)
└── reference/          # Original standalone HTML design drafts
```

## Verification

Validate all pages, relative navigation links, and inline JavaScript syntax with:

```bash
npm run check
```
>>>>>>> origin/dev
