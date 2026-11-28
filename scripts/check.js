import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const EXPECTED_PAGES = [
  'index.html',
  'login.html',
  'dashboard.html',
  'data-input.html',
  'scenario.html',
  'reports.html',
  'assistant.html',
  'settings.html',
];

let errors = 0;

for (const page of EXPECTED_PAGES) {
  const filePath = path.join(PUBLIC_DIR, page);
  if (!fs.existsSync(filePath)) {
    console.error(`[FAIL] Missing page: public/${page}`);
    errors++;
    continue;
  }

  const html = fs.readFileSync(filePath, 'utf8');

  // Verify local href targets
  const hrefRegex = /href=["']([^"']+)["']/g;
  let m;
  while ((m = hrefRegex.exec(html)) !== null) {
    const href = m[1];
    if (/^(https?:|mailto:|data:|#)/.test(href)) continue;
    const cleanTarget = href.split(/[?#]/)[0];
    if (cleanTarget && !fs.existsSync(path.join(PUBLIC_DIR, cleanTarget))) {
      console.error(`[FAIL] ${page}: broken link "${href}"`);
      errors++;
    }
  }

  // Verify inline <script> syntax using Node's vm.Script
  const scriptRegex = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g;
  let idx = 0;
  while ((m = scriptRegex.exec(html)) !== null) {
    const code = m[1].trim();
    if (!code) continue;
    idx++;
    try {
      new vm.Script(code, { filename: `${page}#script-${idx}` });
    } catch (err) {
      console.error(`[FAIL] ${page} script #${idx} syntax error: ${err.message}`);
      errors++;
    }
  }

  console.log(`[PASS] public/${page} (${idx} inline script${idx === 1 ? '' : 's'})`);
}

if (errors > 0) {
  console.error(`\nCheck failed with ${errors} error(s).`);
  process.exit(1);
}

console.log(`\nAll ${EXPECTED_PAGES.length} pages verified cleanly.`);
