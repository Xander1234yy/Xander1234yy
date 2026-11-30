import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
import { FIXTURE17, randomMatches } from './cases.mjs';
import { pageHtml, screenshot } from './render.mjs';
const b = await chromium.launch();
const fx = FIXTURE17.slice().reverse();
fs.writeFileSync('tests/out/fixture17.png', await screenshot(b, pageHtml(fx)));
fs.writeFileSync('tests/out/random.png', await screenshot(b, pageHtml(randomMatches(7, 6, {doubles:0.5}).reverse(), {dateStyle:'words'}), {dpr:1}));
await b.close();
