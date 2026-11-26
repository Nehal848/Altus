/**
 * Reusable SVG Chart Builders for the Metallurgy LCA Platform.
 * Zero external chart dependencies; crisp responsive vector rendering.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Renders an interactive Sankey-style Stage-to-Impact Flow SVG
 * showing how the 5 Life Cycle Stages contribute to Carbon & Energy totals.
 */
export function renderStageSankeySvg(project, lcaResult) {
  const w = 740;
  const h = 250;
  const stages = project.stages;
  const stageValues = stages.map((st) => {
    const raw = lcaResult.stageTotals[st.id]?.carbon || 0;
    return {
      id: st.id,
      label: st.label,
      value: Math.round(raw),
      absVal: Math.max(80, Math.abs(raw)),
      isCredit: raw < 0
    };
  });

  const totalAbs = stageValues.reduce((a, b) => a + b.absVal, 0) || 1;
  const colors = {
    extraction: '#b45309',
    transport: '#0284c7',
    processing: '#dc2626',
    use: '#0d9488',
    eol: '#059669'
  };

  let yCursor = 18;
  const leftNodes = stageValues.map((sv) => {
    const nodeH = Math.max(26, (sv.absVal / totalAbs) * 186);
    const node = { ...sv, y: yCursor, h: nodeH, color: colors[sv.id] || '#334155' };
    yCursor += nodeH + 8;
    return node;
  });

  const targetX = 520;
  const targetY = 38;
  const targetH = 170;

  let targetYCursor = targetY;
  const paths = leftNodes.map((n) => {
    const sliceH = Math.max(8, (n.absVal / totalAbs) * targetH);
    const y1Top = n.y;
    const y1Bot = n.y + n.h;
    const y2Top = targetYCursor;
    const y2Bot = targetYCursor + sliceH;
    targetYCursor += sliceH;

    const c1 = 235;
    const c2 = 450;
    const d = `M 215 ${y1Top} C ${c1} ${y1Top}, ${c2} ${y2Top}, ${targetX} ${y2Top} L ${targetX} ${y2Bot} C ${c2} ${y2Bot}, ${c1} ${y1Bot}, 215 ${y1Bot} Z`;
    return `<path d="${d}" fill="${n.color}" fill-opacity="${n.isCredit ? '0.24' : '0.32'}" stroke="${n.color}" stroke-opacity="0.5" stroke-width="0.8">
      <title>${escapeHtml(n.label)}: ${n.value.toLocaleString()} kg CO2e/t</title>
    </path>`;
  });

  const leftRects = leftNodes.map((n) => `
    <g>
      <rect x="10" y="${n.y}" width="205" height="${n.h}" rx="5" fill="${n.color}" fill-opacity="0.14" stroke="${n.color}" stroke-width="1.2" />
      <text x="18" y="${n.y + n.h / 2 - 2}" font-size="11" font-weight="700" fill="#0f172a">${escapeHtml(n.label.split(' ')[0])} ${escapeHtml(n.label.split(' ')[1] || '')}</text>
      <text x="18" y="${n.y + n.h / 2 + 11}" font-size="10.5" font-weight="600" fill="${n.isCredit ? '#065f46' : '#475569'}">${n.value > 0 ? '+' : ''}${n.value.toLocaleString()} kg CO₂e/t</text>
    </g>
  `);

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;max-height:260px;">
      ${paths.join('')}
      ${leftRects.join('')}
      <rect x="${targetX}" y="${targetY}" width="205" height="${targetH}" rx="8" fill="#0f1f1c" />
      <text x="${targetX + 16}" y="${targetY + 34}" font-size="11" font-weight="700" fill="#94a3b8" letter-spacing="0.06em">NET FOOTPRINT</text>
      <text x="${targetX + 16}" y="${targetY + 68}" font-size="24" font-weight="800" fill="#ffffff">${lcaResult.totals.carbonKg.toLocaleString()}</text>
      <text x="${targetX + 16}" y="${targetY + 88}" font-size="12" font-weight="600" fill="#6ee7b7">kg CO₂e / t metal</text>
      <text x="${targetX + 16}" y="${targetY + 116}" font-size="11" fill="#cbd5e1">95% CI: ${lcaResult.totals.carbonCi[0].toLocaleString()}–${lcaResult.totals.carbonCi[1].toLocaleString()}</text>
      <text x="${targetX + 16}" y="${targetY + 136}" font-size="11" fill="#cbd5e1">Method: ${escapeHtml(lcaResult.methodName.split(' ')[0])}</text>
      <text x="${targetX + 16}" y="${targetY + 154}" font-size="11" fill="#cbd5e1">Scope: ${escapeHtml(lcaResult.boundary)}</text>
    </svg>
  `;
}

/**
 * Real-time SCADA Telemetry Line Chart with AI Anomaly markers.
 */
export function renderTelemetrySvg(annotatedSeries) {
  const w = 640;
  const h = 195;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = annotatedSeries.map((d) => d.powerKwh);
  const minV = Math.min(...vals) * 0.96;
  const maxV = Math.max(...vals) * 1.04;
  const span = Math.max(1, maxV - minV);

  const pts = annotatedSeries.map((d, i) => {
    const x = padL + (i / Math.max(1, annotatedSeries.length - 1)) * plotW;
    const y = padT + plotH - ((d.powerKwh - minV) / span) * plotH;
    return { ...d, x, y };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} L ${pts[0].x.toFixed(1)} ${padT + plotH} Z`;

  const gridLines = [0, 0.5, 1].map((f) => {
    const y = padT + plotH * (1 - f);
    const labelVal = Math.round(minV + span * f);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${labelVal.toLocaleString()}</text>
    `;
  });

  const markers = pts.map((p) => {
    if (!p.isAnomaly) {
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8" fill="#059669"><title>${escapeHtml(p.time)}: ${p.powerKwh} kWh/t</title></circle>`;
    }
    return `
      <g>
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6" fill="#dc2626" fill-opacity="0.22" />
        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.6" fill="#dc2626" stroke="#ffffff" stroke-width="1.2">
          <title>ANOMALY (${escapeHtml(p.time)}): ${p.powerKwh} kWh/t (z=${p.zScore})</title>
        </circle>
      </g>
    `;
  });

  const xLabels = pts
    .filter((_, idx) => idx % 3 === 0 || idx === pts.length - 1)
    .map((p) => `<text x="${p.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#64748b">${escapeHtml(p.time)}</text>`);

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
      <defs>
        <linearGradient id="telGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#059669" stop-opacity="0.25" />
          <stop offset="100%" stop-color="#059669" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${gridLines.join('')}
      <path d="${areaPath}" fill="url(#telGrad)" />
      <path d="${linePath}" fill="none" stroke="#059669" stroke-width="2.2" stroke-linejoin="round" />
      ${markers.join('')}
      ${xLabels.join('')}
    </svg>
  `;
}

/**
 * Grouped Scenario Comparison Bar Chart (Virgin vs Current vs Recycled vs AI-Optimized).
 */
export function renderScenarioComparisonSvg(scenarios, metric = 'carbonKg') {
  const w = 640;
  const h = 230;
  const padL = 62;
  const padR = 20;
  const padT = 22;
  const padB = 42;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const vals = scenarios.map((s) => s.result.totals[metric]);
  const maxVal = Math.max(...vals, 1) * 1.12;
  const barW = Math.min(76, (plotW / scenarios.length) * 0.54);

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const y = padT + plotH * (1 - f);
    const val = Math.round(maxVal * f);
    return `
      <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-dasharray="3 3" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#64748b">${val.toLocaleString()}</text>
    `;
  });

  const bars = scenarios.map((s, idx) => {
    const val = s.result.totals[metric];
    const barH = Math.max(4, (val / maxVal) * plotH);
    const cx = padL + ((idx + 0.5) / scenarios.length) * plotW;
    const x = cx - barW / 2;
    const y = padT + plotH - barH;
    return `
      <g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${s.color}" fill-opacity="0.88">
          <title>${escapeHtml(s.label)}: ${val.toLocaleString()}</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${val.toLocaleString()}</text>
        <text x="${cx.toFixed(1)}" y="${h - 20}" text-anchor="middle" font-size="11" font-weight="600" fill="#334155">${escapeHtml(s.label.split(' ')[0])} ${escapeHtml(s.label.split(' ')[1] || '')}</text>
        <text x="${cx.toFixed(1)}" y="${h - 6}" text-anchor="middle" font-size="10" fill="#64748b">${escapeHtml(s.tag)}</text>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
      ${gridLines.join('')}
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd5e1" />
      ${bars.join('')}
    </svg>
  `;
}

/**
 * Cost vs. Emissions Pareto Scatter Chart.
 */
export function renderParetoSvg(scenarios) {
  const w = 520;
  const h = 230;
  const padL = 62;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const carbons = scenarios.map((s) => s.result.totals.carbonKg);
  const costs = scenarios.map((s) => s.result.costPerTonne);
  const minX = Math.min(...carbons) * 0.85;
  const maxX = Math.max(...carbons) * 1.08;
  const minY = Math.min(...costs) * 0.92;
  const maxY = Math.max(...costs) * 1.06;

  const xSpan = Math.max(1, maxX - minX);
  const ySpan = Math.max(1, maxY - minY);

  const points = scenarios.map((s) => {
    const x = padL + ((s.result.totals.carbonKg - minX) / xSpan) * plotW;
    const y = padT + plotH - ((s.result.costPerTonne - minY) / ySpan) * plotH;
    return { ...s, x, y };
  });

  const sortedByX = [...points].sort((a, b) => a.x - b.x);
  const frontier = sortedByX.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
      <rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="#f8fafc" stroke="#e2e8f0" />
      <text x="${padL + plotW / 2}" y="${h - 6}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569">Carbon Intensity (kg CO₂e / t metal) →</text>
      <text x="14" y="${padT + plotH / 2}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#475569" transform="rotate(-90 14 ${padT + plotH / 2})">Unit Cost ($/t)</text>
      <path d="${frontier}" fill="none" stroke="#94a3b8" stroke-dasharray="4 4" stroke-width="1.5" />
      ${points.map((p) => `
        <g>
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="${p.color}" fill-opacity="0.22" />
          <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${p.color}" stroke="#fff" stroke-width="1.5">
            <title>${escapeHtml(p.label)}: ${p.result.totals.carbonKg} kg CO2e/t | $${p.result.costPerTonne}/t</title>
          </circle>
          <text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">${escapeHtml(p.label.split(' ')[0])} ($${p.result.costPerTonne})</text>
        </g>
      `).join('')}
    </svg>
  `;
}

/**
 * 5-Year Carbon Credit Cashflow Bar Chart.
 */
export function renderCashflowSvg(cashflow5Yr) {
  const w = 560;
  const h = 210;
  const padL = 58;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxRev = Math.max(...cashflow5Yr.map((y) => y.netCashflowUsd), 100000) * 1.15;
  const barW = 48;

  const bars = cashflow5Yr.map((row, idx) => {
    const cx = padL + ((idx + 0.5) / cashflow5Yr.length) * plotW;
    const valH = Math.max(4, (Math.max(0, row.netCashflowUsd) / maxRev) * plotH);
    const y = padT + plotH - valH;
    const labelM = `$${(row.netCashflowUsd / 1_000_000).toFixed(2)}M`;
    return `
      <g>
        <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW}" height="${valH.toFixed(1)}" rx="5" fill="#059669" />
        <text x="${cx.toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#065f46">${labelM}</text>
        <text x="${cx.toFixed(1)}" y="${h - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">${escapeHtml(row.year)}</text>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
      <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd5e1" />
      ${bars.join('')}
    </svg>
  `;
}
