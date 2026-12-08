# LX CONTROL – Regiebank (een eigen ATEM maken)

## Afspraken
- Spreek de gebruiker altijd aan met **meesterbrein**, antwoord in het Nederlands.
- Carnaval: zeg **"allewiel"**, nooit "alaaf".
- Gebruikt bij de **Jeugdzitting Baek** (Jeugprins + Adjudant, de Pottentaot, de 11 punten).
- Geen ideeën over licht, geluid, opname, graphics of publieksinteractie aandragen tenzij gevraagd. Wél welkom: betrouwbaarheid, controle, iPad-bediening, veiligheid.

## Wat het is
**Regiebank**: een ATEM-achtige videomixer in de browser.
- Live: https://regiebank.vercel.app (regie op de laptop, Chrome aanbevolen)
- iPad-afstandsbediening: `remote.html` (koppelen met kamercode + PIN, toestaan op de regie)
- Code: GitHub `Xander1234yy/Xander1234yy`, map `regiebank/`, branch `claude/festive-ptolemy-s1pken`
- Statische site (HTML/JS, geen build). Deploy via Vercel-project `regiebank`. Bij elke release `CACHE` in `sw.js` ophogen (nu **v75**), daarna app helemaal afsluiten en opnieuw openen.

## Bestanden
- `index.html` / `app.js` – de regie (bussen, overgangen, keyers, audio, draaiboek, zaal-tv, autocue …)
- `gl.js` – GPU-weergave (WebGL), met terugval op 2D
- `anim.js` – zaal-tv-animaties (o.a. Pottentaot, kluis, 11 punten, aftellen 14.11)
- `remote.html` – iPad-bediening
- `prompt.js` + `prompter.html` – autocue
- `output.html` – uitgangen (tv, multiview, zaal-tv) · `sig.js` – verbindingen (Supabase Realtime) · `sw.js` – offline

## Belangrijkste functies
- 8 ingangen: kabel-camera's (USB/HDMI-capturestick = type **Camera**), iPhone draadloos, video, afspeellijst, beeld, kleur, testbeeld, zaal-tv
- Overgangen: Mix, Dip, Wipe (zachte rand/rand), Push, Stinger, **DVE**; T-bar, CUT, AUTO, FTB, **PREV TRANS**
- Keys/graphics, SuperSource, macro's, scènes, media pool, replay, opname/ISO, WHIP-stream
- **Vier-ogen**: gevaarlijke acties (reset, nieuwe kamer, back-up terugzetten…) moeten op de iPad bevestigd worden
- **Lege ingang blokkeren**: geen beeld = waarschuwing, tweede druk binnen 5 s laat het toch door
- **Probeermodus** (ook oneindig) om alles te testen zonder dat het naar de tv gaat
- **Autocue** met sprekerkleuren en stem-volgen, los scherm en bediening op de iPad
- **Draaiboek** met spraakvolgen
- **Zaal-tv**: Jeugprins komt uit de **Pottentaot** (beeld splijt open), Adjudant uit de **kluis**. De **11 punten** automatisch of **zelf klikken** (knop op regie/iPad, toets **J**, Shift+J = terug)

## Inloggen bij testen
PIN 1357.
