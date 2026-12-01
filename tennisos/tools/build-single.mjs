// Bundelt index.html + knltb-parser.js + knltb-import.js tot één zelfstandig
// HTML-bestand (dist/TennisOS_v27.html), zoals de eerdere losse versies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const f of ['knltb-parser.js', 'knltb-import.js', 'tennisos-extra.js', 'tennisos-sync.js']) {
  const tag = `<script src="${f}"></script>`;
  if (!html.includes(tag)) throw new Error(`script-tag voor ${f} niet gevonden`);
  const code = fs.readFileSync(path.join(root, f), 'utf8').replace(/<\/script/gi, '<\\/script');
  html = html.replace(tag, () => `<script>\n/* ${f} */\n${code}\n</script>`);
}
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', 'TennisOS_v27.html');
fs.writeFileSync(out, html);
console.log(`Geschreven: ${path.relative(root, out)} (${(html.length / 1024).toFixed(0)} kB)`);
