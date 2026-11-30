import { createWorker } from 'tesseract.js';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path';
const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:120}});
await p.setContent('<div style="font:16px sans-serif;padding:20px">Xander Lacroix (6,9712) 6 2 10<br>za 30-8-2026 · -0,0850</div>');
const img=await p.screenshot();await b.close();
const w=await createWorker('nld+eng',1,{langPath:path.resolve('tests/.tessdata'),cachePath:path.resolve('tests/.tessdata')});
const r=await w.recognize(img);console.log(r.data.text, r.data.lines.length, r.data.words.length);await w.terminate();
