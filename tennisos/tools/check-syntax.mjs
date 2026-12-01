// Controleert de JavaScript-syntax van alle inline <script>-blokken en losse bestanden.
import fs from 'node:fs'; import vm from 'node:vm';
let ok = 0, bad = 0;
for (const file of ['index.html', 'dist/TennisOS_v27.html']) {
  const html = fs.readFileSync(file, 'utf8');
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi; let m, i = 0;
  while ((m = re.exec(html))) { i++; try { new vm.Script(m[1], { filename: `${file}#script${i}` }); ok++; } catch (e) { bad++; console.log(`✗ ${file} script ${i}: ${e.message}`); } }
  console.log(`${file}: ${i} inline scriptblokken`);
}
for (const f of ['knltb-parser.js', 'knltb-import.js', 'tennisos-extra.js', 'tennisos-sync.js', 'sw.js']) { try { new vm.Script(fs.readFileSync(f, 'utf8'), { filename: f }); ok++; } catch (e) { bad++; console.log(`✗ ${f}: ${e.message}`); } }
console.log(`Syntax: ${ok} in orde, ${bad} fout.`); process.exit(bad ? 1 : 0);
