# CircuLCA – 3D Circular Life Cycle Assessment Platform

AI-driven circular Life Cycle Assessment (LCA) and optimization platform for metallurgy and mining (Aluminium, Copper, Nickel). Turn production data into footprints, Circularity Scores, and AI-guided what-if scenarios explored in real-time 3D.

---

## 🌟 Key Capabilities

- **3D Material Flow & Circularity Twin**: Morphing 3D metal ingots (Aluminium & Copper) showing material loops, bar charts, and scenario comparisons.
- **What-If Circularity Optimizer**: Test recycled scrap feed, clean energy PPAs, recovery rates, and see real-time impact, cost, and circularity trade-offs.
- **AI Gap-Filling with Confidence**: XGBoost & Bayesian regression models estimate missing LCI telemetry with SHAP explainability and ±95% confidence intervals.
- **Carbon Finance & EU CBAM Engine**: Maps abated emissions directly to Verra VCS, Gold Standard, and EU CBAM benchmarks with a 5-year cashflow projection.
- **Role-Based Workspaces (RBAC)**: Tailored interfaces for Sustainability Analysts, Plant Operators, ESG Executives, and Third-Party Auditors.
- **ISO 14040/44 Audit Packages**: Export auditable verification packages in JSON and CSV with cryptographic input snapshots.

---

## 🛠 Tech Stack

- **3D & Visualization**: Three.js (r128), WebGL Shader Environment Maps, SVG Charts (Sankey, Telemetry, Radar, Pareto)
- **Frontend**: Vanilla ES Modules, Responsive Glassmorphism, Light & Dark themes
- **Calculation Engine**: Node.js deterministic LCA engine (ISO 14040/44 compliant ReCiPe 2016, IPCC AR6, TRACI 2.1, CML-IA)
- **Data & Standards**: Ecoinvent 4.1, GHG Protocol, EU CBAM Annex III

---

## 🚀 Getting Started

### Run Locally
```bash
# Clone the repository
git clone https://github.com/Nehal848/Altus.git
cd Altus

# Start the platform
node server.mjs
```

Open your browser at:
👉 **`http://localhost:4173/`**

---

## 📜 License
MIT License
