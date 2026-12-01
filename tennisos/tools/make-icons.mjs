// Tekent de app-iconen (PNG) met Chromium: groen vlak met tennisbal.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await b.newPage();
for (const [size, file, pad] of [[180, 'icons/apple-touch-icon.png', 0], [192, 'icons/icon-192.png', 0], [512, 'icons/icon-512.png', 0], [512, 'icons/icon-maskable-512.png', 0.1]]) {
  const url = await p.evaluate(({ size, pad }) => {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, size, size); g.addColorStop(0, '#0b6b46'); g.addColorStop(1, '#123d2b');
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    const r = size * (0.27 - pad * 0.6), cx = size / 2, cy = size / 2;
    x.fillStyle = '#c9f26b'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#ffffff'; x.lineWidth = size * 0.028; x.lineCap = 'round';
    x.save(); x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
    x.beginPath(); x.arc(cx - r * 1.32, cy, r * 0.95, -0.9, 0.9); x.stroke();
    x.beginPath(); x.arc(cx + r * 1.32, cy, r * 0.95, Math.PI - 0.9, Math.PI + 0.9); x.stroke();
    x.restore();
    return c.toDataURL('image/png');
  }, { size, pad });
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close(); console.log('iconen gemaakt');
