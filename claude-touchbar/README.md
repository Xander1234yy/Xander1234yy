# ✳︎ Claude Touch Bar

Geef de Touch Bar van je MacBook Pro eindelijk een taak: een live dashboard voor **Claude Code**.

```
┌──────────────────────────┬──────────────┬───────────────┬──────────┬───────────────┬─────┐
│ ● Bash                   │ CONTEXT      │ 5U · RESET 2U14│ VANDAAG  │ / Commando's  │ esc │
│   npm test               │ 42% ▓▓▓░░░   │ 380K ▓▓▓▓░░    │ 1.2M     │               │     │
└──────────────────────────┴──────────────┴───────────────┴──────────┴───────────────┴─────┘
```

- **Live status**: zie wat Claude nu doet: denkt na, welke tool (`Bash · npm test`, `Edit · app.js`),
  wacht op jouw toestemming (geel, de balk springt dan vanzelf naar voren), of klaar (groen, met het
  aantal tools en de duur van de beurt). De stip pulseert terwijl Claude werkt.
- **Elk slash-commando één tik weg**: tik op *Commando's* en scrub door `/compact`, `/clear`,
  `/context`, `/model`, ... plus al je eigen commando's uit `~/.claude/commands` en
  `<project>/.claude/commands`. Een tik typt het commando in je terminal en drukt op Enter.
- **Gebruik**: contextvulling van de huidige sessie, tokens van vandaag en je huidige
  5-uursblok met de resterende tijd tot de reset. Tik op een tegel voor `/context` of `/usage`.
- **esc** onderbreekt Claude.

Werkt systeembreed via de Control Strip (knop *✳︎ Claude*), dus ook als Terminal, iTerm,
Ghostty of VS Code vooraan staat.

## Installeren

Je hebt een MacBook Pro met Touch Bar nodig, plus de Xcode Command Line Tools (`xcode-select --install`).

```bash
cd claude-touchbar
./install.sh
```

Dit doet het volgende:
1. Het zet `ctb.py` in `~/.claude/touchbar/` en voegt hooks toe aan `~/.claude/settings.json`.
   Eerst wordt een back-up gemaakt, en je bestaande hooks blijven staan.
2. Het bouwt `ClaudeTouchBar.app`, zet de app in `~/Applications` en start hem.

Geef daarna toegang in **Systeeminstellingen → Privacy en beveiliging → Toegankelijkheid**.
Dat is nodig om commando's in je terminal te typen. Herstart lopende Claude Code-sessies,
zodat de hooks geladen worden.

Om automatisch te starten: voeg de app toe bij *Systeeminstellingen → Algemeen → Inloggen*.

## Instellingen

Pas `~/.claude/touchbar/config.json` aan:

```json
{
  "context_window": 200000,
  "block_token_limit": 2000000,
  "daily_token_limit": null,
  "extra_commands": ["/security-review"]
}
```

Met `block_token_limit` toont de 5-uurstegel een percentage. Zonder limiet zie je het aantal
tokens, en een blauwe balk die laat zien hoeveel tijd van het blok al verstreken is.
Anthropic publiceert geen exacte tokenlimieten per abonnement, dus kies een waarde die
past bij wat jij in `/usage` ziet.

## Hoe het werkt

```
Claude Code ──hooks──▶ ctb.py hook ──▶ ~/.claude/touchbar/state.json ──(0,5s)──▶ Touch Bar
~/.claude/projects/*.jsonl ──▶ ctb.py stats ──(15s, en na elke beurt)──────────▶ Touch Bar
```

- `scripts/ctb.py` heeft alleen de standaardbibliotheek van Python nodig. Het verwerkt de
  hook-events en telt tokens uit de transcripts. Dubbele streaming-regels worden ontdubbeld
  op bericht-id + request-id. De context is input + cache van de laatste response.
- `app/main.swift` is een menubalk-app zonder Dock-icoon. Hij zet via de private
  DFRFoundation-API een knop in de Control Strip en toont een systeembrede Touch Bar.

Handig om te testen: `python3 scripts/ctb.py stats`, `... state` en `... commands`.

## Verwijderen

```bash
python3 ~/.claude/touchbar/ctb.py uninstall
rm -rf ~/Applications/ClaudeTouchBar.app ~/.claude/touchbar
```

## Ontwikkelen

```bash
python3 -m unittest discover -s tests -v   # helper-tests
./build.sh                                 # app bouwen naar build/
```

Let op: commando-knoppen typen in **de app die vooraan staat**. Zorg dus dat je terminal met
Claude Code de focus heeft.
