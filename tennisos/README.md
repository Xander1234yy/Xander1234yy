# TennisOS v27

Persoonlijke tennisapp (wedstrijden, training, statistieken, doelen) met import
van wedstrijden uit MijnKNLTB-screenshots via OCR in de browser.

## Bestanden

| Bestand | Inhoud |
| --- | --- |
| `index.html` | De app (basis: v26). Laadt de twee scripts hieronder. |
| `knltb-parser.js` | Parser zonder DOM: van OCR-woorden naar wedstrijdkandidaten, samenvoegen van scans, ratingketen. Werkt in browser en Node. |
| `knltb-import.js` | Browserdeel: beeldbewerking, lange screenshots in tegels, OCR (tesseract.js 5.1.1), controlescherm vóór opslaan. |
| `tennisos-extra.js` | Opschonen, wedstrijdvoorbereiding, ratingschatting, enkel/dubbel-statistieken. |
| `tennisos-sync.js` | Cloud-synchronisatie via Supabase (inloggen met e-mailcode, tabel `tennisos_data` met rijbeveiliging). |
| `manifest.webmanifest`, `sw.js`, `icons/` | Installeerbaar als app (beginscherm iPhone), opent ook offline. |
| `dist/TennisOS_v27.html` | Alles in één bestand, zoals eerdere versies (`npm run build`). |
| `tests/` | Unittests, UI-test en end-to-end OCR-test met synthetische screenshots. |

## Zo werkt de import

1. **Tegels**: de screenshot wordt in overlappende horizontale stukken gelezen. Zo
   komt ook het onderste deel van een lange screenshot aan bod, en blijft elk canvas
   binnen de limiet van iOS Safari (±16,7 megapixel).
2. Per tegel volgen twee OCR-scans: grijs met contrast, en zwart-wit. Donkere
   screenshots (dark mode of negatief) worden automatisch omgekeerd.
3. Elke gevonden wedstrijdkaart wordt daarna apart en vergroot opnieuw gelezen.
4. De scans worden **op positie** samengevoegd, niet op naam. Een veld is alleen
   *zeker* als de scans het eens zijn. Anders wordt het een **voorstel**: geel in
   het controlescherm, en het blijft leeg tot je op "Gebruik" klikt.
5. **Ratingketen**: rating vooraf + verandering = rating vooraf van de volgende
   wedstrijd. Die keten bevestigt ratings en vult een ontbrekend +/- teken aan.
6. **Controlescherm**: alles is te corrigeren, per kaart aan of uit te zetten, en
   wedstrijden die al bestaan worden gemarkeerd. **Er wordt niets opgeslagen voordat
   je op Opslaan klikt.**

Regels die nooit worden losgelaten:
- Een tegenstander moet in een spelersrij staan, met naam én rating. Club-, toernooi-,
  categorie- en rondeteksten ("Tennis JE", "BRZ 1", "GTR GelaenBaek") worden nooit
  als speler gebruikt.
- Een score wordt alleen zeker gekoppeld als de cijfers op de spelersrijen staan en
  samen een volledige, geldige tennisstand vormen. De volgende gevallen worden
  alleen een voorstel:
  - aan elkaar geplakte cijfers;
  - een losse scoreregel waarbij het perspectief onzeker is;
  - een onvolledige stand.
- Bij "Open", W.O. of opgave wordt de uitslag niet automatisch bepaald.
- Is een datum onleesbaar, dan blijft die leeg. Hij wordt nooit van de buurkaart
  overgenomen.

## Testen

```bash
cd tennisos
npm install                       # tesseract.js 5.1.1 + taaldata (alleen voor tests)
npm test                          # parser-unittests (snel, geen OCR)
NODE_PATH=$(npm root -g) node tests/ui.test.mjs        # controlescherm, JS-fouten, mobiel
NODE_PATH=$(npm root -g) node tests/ocr-e2e.mjs all    # echte OCR op synthetische screenshots
NODE_PATH=$(npm root -g) node tests/bridge.test.mjs    # knop 'Naar TennisOS' en plak-tekst
NODE_PATH=$(npm root -g) node tests/extra.test.mjs     # opschonen, voorbereiding, schatting, enkel/dubbel, app
NODE_PATH=$(npm root -g) node tests/sync.test.mjs      # cloud-sync tegen nagebootste Supabase
node tools/check-syntax.mjs       # syntax van alle scriptblokken
npm run build                     # dist/TennisOS_v27.html
```

De end-to-end-test laadt de echte app in Chromium (Playwright). Daarin leest
tesseract.js synthetische, KNLTB-achtige screenshots, en het resultaat wordt
vergeleken met de bekende waarden. De testafbeeldingen komen in `tests/out/`, met
per afbeelding `*.truth.json` en `*.result.json`.

**Let op:** de testscreenshots zijn zelf gegenereerd en benaderen de MijnKNLTB-opmaak;
het zijn geen echte MijnKNLTB-screenshots. Een echte screenshot en iPhone Safari zijn
nog niet getest.
