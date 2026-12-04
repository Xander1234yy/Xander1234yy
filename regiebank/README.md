# Regiebank – live videomixer voor de iPad

Een productie-switcher in de browser: open hem in Safari op je iPad en je hebt een regietafel met multiview, overgangshendel, keyers, audiomixer en opname.

## Functies

- **8 ingangen**: camera, videobestand, afbeelding, kleur, testbeeld of bewegend demobeeld
- **Multiview** met preview, programma en alle ingangen, met rode/groene tally-randen (tik op een ingang = preview)
- **Programma- en previewrij**, plus Zwart en Testbeeld
- **Overgangen**: Mix, Dip (kleur naar keuze), Wipe (horizontaal, verticaal, cirkel, ruit) en Push; 0,5 / 1 / 2 s
- **CUT, AUTO, FTB** en een **T-bar** die je met je vinger sleept
- **Key**: beeld-in-beeld met rand, of **chroma key** (green/blue screen) met bereik, zachte rand en spill-onderdrukking
- **Titel** (naambalk) en **logo** als downstream keyers
- **Audiomixer**: master, microfoon en per videobestand een kanaal, met meters, dempen en "audio volgt beeld"
- **Opnemen** van het programmabeeld met audio (MP4 in Safari), daarna bewaren in Foto's/Bestanden
- **Stills** vastleggen naar een vrije ingang
- **Uitvoervenster** (alleen programmabeeld) voor een tweede scherm via HDMI, en schermvullende uitvoer
- **Toetsenbord**: 1–8 preview, Shift+1–8 direct live, spatie cut, Enter auto, F, K, T, L, R

## Gebruik

Statische site zonder build-stap. De camera werkt alleen via **HTTPS** (of localhost):

```bash
cd regiebank && python3 -m http.server 8000
```

Zet de map op Vercel, Netlify of GitHub Pages en open het adres op je iPad. Via Deel → "Zet op beginscherm" draait hij schermvullend als app.

## Beperkingen

- iPadOS laat meestal maar **één camera tegelijk** draaien. Gebruik voor de andere ingangen video's, afbeeldingen of kleuren.
- Livestreamen (RTMP naar YouTube/Twitch) kan niet vanuit een browser; neem op en upload daarna, of spiegel het scherm.
- Gekozen bestanden worden niet bewaard na herladen; namen en instellingen wel.

## Tv of beamer via HDMI

- **iPad met USB-C**: een USB-C-naar-HDMI-adapter of -kabel. **iPad met Lightning**: de Lightning Digital AV-adapter.
- **iPad met M1 of nieuwer (Stage Manager)**: tik op **Uitvoer**, sleep dat venster naar het externe scherm en tik erop voor schermvullend. Op de iPad houd je de regietafel, op de tv alleen het programmabeeld.
- **Andere iPads** spiegelen het hele scherm. Tik dan op **Volledig** en schakel met een Bluetooth-toetsenbord.
