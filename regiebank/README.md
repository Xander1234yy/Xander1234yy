# Regiebank – live videomixer voor de iPad

Een productie-switcher in de browser: open hem in Safari op je iPad en je hebt een regietafel met multiview, overgangshendel, keyers, audiomixer en opname.

## Functies

- **8 ingangen**: iPad-camera, **iPhone-camera (draadloos)**, videobestand, afbeelding, kleur, testbeeld of klok
- **iPhone als camera**: scan de QR-code bij een ingang. Beeld en geluid gaan via WebRTC rechtstreeks over wifi. Supabase Realtime wordt alleen gebruikt om de verbinding op te zetten (`sig.js`). De iPhone toont een **tally**: rood als hij live is, groen in preview.
- **Multiview** met tally-randen en audiometers
- **Programma- en previewrij** met 8 ingangen, **SuperSource** (2, 3 of 4 vakken), Zwart en Testbeeld
- **Overgangen**: Mix, Dip, Wipe en Push, met **T-bar**, CUT, AUTO en FTB
- **Key 1**: beeld-in-beeld of chroma key
- **Graphics**: naambalk, logo, lichtkrant, **presentatie** (PowerPoint/Keynote/Google Slides als PDF of losse afbeeldingen; volledig beeld, groot rechts of klein; bladeren met knoppen, pijltjes, [ ] of een presentatieclicker), **aftelklok** en **pauzescherm**
- **Macro's**: opnemen wat je op het paneel doet, of zelf stappen samenstellen. M1–M4 zitten op het paneel
- **Scènes**: je hele opstelling bewaren en terugzetten
- **Media pool**: video's, afbeeldingen en logo's blijven in de browser bewaard (IndexedDB)
- **Audiomixer**: master met limiter, microfoon en een kanaal per videobestand of iPhone. Met EQ (laag-cut, laag, midden, hoog), compressor en "volgt beeld"
- **Opnemen** van het programmabeeld (MP4) plus optionele **ISO-opnames** per camera
- **Livestream via WHIP** (bijvoorbeeld Cloudflare Stream, die het kan doorsturen naar YouTube of Twitch)
- **Uitvoervenster** voor een tweede scherm en schermvullende uitvoer
- **Toestemming**: een nieuwe iPhone of afstandsbediening moet eerst op de iPad worden toegestaan. Toegestane apparaten beheer je onder Uitvoer › Apparaten
- **Afstandsbediening** (`remote.html`): een tweede telefoon kan schakelen en graphics, presentatie (vorige/volgende dia), aftelklok en macro's bedienen
- **Afspeellijst** als ingang, met resterende tijd op de multiview
- **Stinger-overgang**: een video met alfakanaal of zwarte achtergrond ("zwart doorzichtig"), met instelbaar wisselpunt
- **GPU-weergave** (WebGL, `gl.js`) voor chroma key op volle resolutie en minder warmte. Er is een automatische terugval op de processor
- **720p of 1080p** uitvoer
- **Audiovertraging** per kanaal (0–500 ms) om het geluid van iPhones gelijk te zetten met het beeld
- **Veilige opnames**: elke seconde naar opslag (IndexedDB). Na een crash wordt de opname hersteld
- **Scherm blijft aan** (wake lock) en de app **werkt offline** via een service worker (`sw.js`)
- **Replay met slow-motion** (RPL op de bus): de laatste 5–20 seconden van het programma of één camera, op 25, 50 of 100%, daarna automatisch terug
- **Auto-regie**: schakelt vanzelf naar de camera van wie er praat (op het geluid van de iPhones), met totaalshot als twee mensen tegelijk praten of als het stil is
- **Digitale zoom per ingang** met 4 presets en vloeiende beweging, ook vanuit macro's
- **Berichten aan cameramensen** ("Inzoomen", eigen tekst). De iPhone toont ze groot en de cameraman antwoordt met OK of Probleem
- **Logboek** van alles wat live ging, met **YouTube-hoofdstukken** om te kopiëren
- **Laptop als ingang**: open de link van een ingang op een laptop en kies **Camera** (webcam) of **Deel scherm** (presentatie, video, game)
- **Tv-uitgangen via het netwerk** (`tv.html`): elk scherm met een browser (smart-tv, Fire TV, laptop aan een tv) toont het programma of de multiview. Vul de regiecode in en sta het scherm toe op de iPad
- **Toetsenbord**: elke knop heeft een sneltoets (staat klein op de knop) en is in te stellen in het tabblad Toetsen. Standaard: 1–8 preview, Shift+1–8 program, 9 SSRC, 0 zwart, spatie CUT, Enter AUTO, F FTB, ↑↓ T-bar, Q/W/E/A/D overgang, Z/X/V duur, K/N/L/T/S/C/B keys, Option+1–8 macro, P replay, R opname, numpad werkt ook

## Gebruik

Statische site zonder build-stap. De camera werkt alleen via **HTTPS** (of localhost):

```bash
cd regiebank && python3 -m http.server 8000
```

Zet de map op Vercel, Netlify of GitHub Pages en open het adres op je iPad. Via Deel → "Zet op beginscherm" draait hij schermvullend als app.

## Beperkingen

- iPadOS laat maar **één eigen camera tegelijk** draaien. Extra camera's komen van iPhones.
- Zitten iPhone en iPad **niet op hetzelfde wifi**, bijvoorbeeld bij 4G, dan heb je een TURN-server nodig. Vul die in onder Uitvoer › TURN (bijvoorbeeld van Cloudflare of Metered).
- Opnames zijn MP4 in Safari en WebM in Chrome.
- Rechtstreeks RTMP naar YouTube of Twitch kan niet vanuit een browser. Gebruik WHIP.

## Tv of beamer via HDMI

- **iPad met USB-C**: een USB-C-naar-HDMI-adapter of -kabel. **iPad met Lightning**: de Lightning Digital AV-adapter.
- **iPad met M1 of nieuwer (Stage Manager)**: tik op **Uitvoer**, sleep dat venster naar het externe scherm en tik erop voor schermvullend. Op de iPad houd je de regietafel, op de tv alleen het programmabeeld.
- **Andere iPads** spiegelen het hele scherm. Tik dan op **Volledig** en schakel met een Bluetooth-toetsenbord.
