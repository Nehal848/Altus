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
