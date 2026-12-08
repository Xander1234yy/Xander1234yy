#!/usr/bin/env python3
"""Regiebank WhatsApp-lezer.

Leest ALLEEN de berichten van één gekozen groep uit de WhatsApp-app op deze Mac
en geeft ze door aan de regiebank. Het programma:
  - opent het WhatsApp-bestand alleen-lezen (er wordt nooit iets veranderd of verstuurd);
  - praat niet met WhatsApp en logt nergens in;
  - luistert alleen op deze Mac (127.0.0.1), niet op het netwerk;
  - geeft alleen antwoord aan de regiebank-website, niet aan andere sites;
  - bewaart geen berichten: stop je het programma, dan is alles weg.
"""
import json, os, sqlite3, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

POORT = 8777
TOEGESTAAN = {'https://regiebank.vercel.app', 'http://localhost:8765', 'http://127.0.0.1:8765'}
HIER = os.path.dirname(os.path.abspath(__file__))
KEUZE = os.path.join(HIER, 'gekozen-groep.txt')
DB = os.environ.get('WA_DB') or os.path.expanduser('~/Library/Group Containers/group.net.whatsapp.WhatsApp.shared/ChatStorage.sqlite')
APPLE = 978307200  # 1 januari 2001, het begin van de tijdrekening van Apple
SOORT = {1: '📷 foto', 2: '🎬 video', 3: '🎤 spraakbericht', 4: '👤 contact', 5: '📍 locatie', 8: '📎 bestand', 11: '🎞️ gif', 14: '🗑️ verwijderd bericht', 15: '🖼️ sticker', 46: '📊 peiling'}


def db():
    c = sqlite3.connect(f'file:{DB}?mode=ro', uri=True, timeout=2)
    c.row_factory = sqlite3.Row
    return c


def kolommen(c, tabel):
    try:
        return {r[1] for r in c.execute(f'PRAGMA table_info({tabel})')}
    except sqlite3.Error:
        return set()


def groepen(c):
    k = kolommen(c, 'ZWACHATSESSION')
    laatst = 'ZLASTMESSAGEDATE' if 'ZLASTMESSAGEDATE' in k else 'Z_PK'
    return [dict(r) for r in c.execute(
        f"SELECT Z_PK AS id, ZPARTNERNAME AS naam, ZCONTACTJID AS jid FROM ZWACHATSESSION "
        f"WHERE ZCONTACTJID LIKE '%@g.us' ORDER BY {laatst} DESC LIMIT 40")]


def berichten(c, sessie, na, maxi):
    km = kolommen(c, 'ZWAMESSAGE')
    kg = kolommen(c, 'ZWAGROUPMEMBER')
    naamdelen = []
    join = ''
    if 'ZGROUPMEMBER' in km and kg:
        join = 'LEFT JOIN ZWAGROUPMEMBER g ON g.Z_PK = m.ZGROUPMEMBER'
        naamdelen += [f'g.{n}' for n in ('ZCONTACTNAME', 'ZFIRSTNAME') if n in kg]
    if 'ZPUSHNAME' in km:
        naamdelen.append('m.ZPUSHNAME')
    naam = f"COALESCE({', '.join(naamdelen)}, '')" if naamdelen else "''"
    soort = 'm.ZMESSAGETYPE' if 'ZMESSAGETYPE' in km else '0'
    rijen = c.execute(
        f"SELECT m.Z_PK AS id, m.ZTEXT AS tekst, m.ZMESSAGEDATE AS t, m.ZISFROMME AS ik, {soort} AS soort, {naam} AS naam "
        f"FROM ZWAMESSAGE m {join} WHERE m.ZCHATSESSION = ? AND m.Z_PK > ? ORDER BY m.Z_PK DESC LIMIT ?",
        (sessie, na, maxi)).fetchall()
    uit = []
    for r in reversed(rijen):
        soort_nr = r['soort'] or 0
        if soort_nr in (6, 10):  # systeemmeldingen (iemand toegevoegd, naam gewijzigd, ...) overslaan
            continue
        tekst = (r['tekst'] or '').strip()
        label = SOORT.get(soort_nr, '')
        if not tekst and not label:
            continue
        uit.append({'id': r['id'], 'tekst': tekst[:1000], 'soort': label,
                    't': int((r['t'] or 0) + APPLE) * 1000, 'van': 'Ik' if r['ik'] else (r['naam'] or 'Onbekend')[:40]})
    return uit


class Regie(BaseHTTPRequestHandler):
    sessie = None
    groep = ''

    def log_message(self, *a):
        pass

    def kop(self, code=200):
        self.send_response(code)
        o = self.headers.get('Origin', '')
        if o in TOEGESTAAN:
            self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
            self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.send_header('Access-Control-Allow-Methods', 'GET')
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

    def do_OPTIONS(self):
        self.kop(204 if self.headers.get('Origin', '') in TOEGESTAAN else 403)

    def do_GET(self):
        o = self.headers.get('Origin', '')
        if o and o not in TOEGESTAAN:  # andere websites krijgen niets
            self.kop(403); self.wfile.write(b'{"fout":"niet toegestaan"}'); return
        u = urlparse(self.path); q = parse_qs(u.query)
        try:
            if u.path == '/status':
                data = {'ok': True, 'groep': self.groep, 'versie': 1}
            elif u.path == '/berichten':
                na = int(q.get('na', ['0'])[0] or 0); maxi = min(int(q.get('max', ['60'])[0] or 60), 200)
                with db() as c:
                    data = {'ok': True, 'groep': self.groep, 'berichten': berichten(c, self.sessie, na, maxi)}
            else:
                self.kop(404); self.wfile.write(b'{}'); return
        except Exception as e:  # bv. WhatsApp is net bezig met schrijven: volgende keer opnieuw
            data = {'ok': False, 'fout': str(e)[:200]}
        self.kop(); self.wfile.write(json.dumps(data, ensure_ascii=False).encode())


def kies(c):
    gs = groepen(c)
    if not gs:
        sys.exit('Geen WhatsApp-groepen gevonden. Staat de WhatsApp-app op deze Mac en ben je ingelogd?')
    if os.path.exists(KEUZE):
        jid = open(KEUZE).read().strip()
        for g in gs:
            if g['jid'] == jid:
                return g
    print('\nWelke groep moet de regiebank meelezen?\n')
    for i, g in enumerate(gs, 1):
        print(f'  {i:2}. {g["naam"]}')
    while True:
        k = input('\nTyp het nummer en druk op Enter: ').strip()
        if k.isdigit() and 1 <= int(k) <= len(gs):
            g = gs[int(k) - 1]
            open(KEUZE, 'w').write(g['jid'])
            return g


def main():
    if '--andere-groep' in sys.argv and os.path.exists(KEUZE):
        os.remove(KEUZE)
    if not os.path.exists(DB):
        sys.exit('Het WhatsApp-bestand is niet gevonden.\nInstalleer de WhatsApp-app uit de App Store, log in en probeer het opnieuw.')
    try:
        with db() as c:
            g = kies(c)
    except sqlite3.OperationalError:
        sys.exit('De Mac geeft (nog) geen toestemming om het WhatsApp-bestand te lezen.\n'
                 'Ga naar Systeeminstellingen > Privacy en beveiliging > Volledige schijftoegang\n'
                 'en zet Terminal aan. Sluit Terminal en start de lezer opnieuw.')
    Regie.sessie, Regie.groep = g['id'], g['naam'] or 'groep'
    srv = ThreadingHTTPServer(('127.0.0.1', POORT), Regie)
    print(f'\n✅ De regiebank leest nu mee met: {Regie.groep}')
    print('   Laat dit venster open tijdens de show. Sluiten = stoppen.')
    print('   Andere groep kiezen? Start opnieuw met: python3 lezer.py --andere-groep\n')
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print('\nGestopt.')


if __name__ == '__main__':
    main()
