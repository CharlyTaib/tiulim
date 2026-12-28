#!/usr/bin/env python3
"""Build the trips notebook for GitHub Pages.

  python3 src/build.py [rows.json]

- Every src/routes/<slug>.json becomes <slug>/index.html (small page; shared code in assets/).
- rows.json = the get_values result of the Google Sheet 'מסלולים'!A1:M (raw tool JSON or a
  plain list of rows, header first). It supplies the notebook card data, dates and ratings.
  Without it, the cards are built from the route files alone.
- Writes index.html and routes.json at the repo root.
"""
import json, os, sys, html, math, glob, datetime, re, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
esc = lambda s: html.escape(str(s), quote=True)


def dist(a, b):
    k = math.pi / 180
    return math.hypot((b[1] - a[1]) * k * math.cos((a[0] + b[0]) / 2 * k), (b[0] - a[0]) * k) * 6371000


def orient(R):
    """Start the track at the trailhead: rotate a loop, reverse a linear route if needed."""
    T = R.get('track')
    if not T or len(T) < 3:
        return R
    s = [R['start']['lat'], R['start']['lng']]
    i = min(range(len(T)), key=lambda j: dist(s, T[j]))
    if dist(T[0], T[-1]) < 150 and i:
        T = T[i:] + T[1:i + 1]
    elif dist(s, T[-1]) < dist(s, T[0]):
        T = T[::-1]
    R['track'] = T
    return R


def head(title, prefix, extra=''):
    return f'''<!DOCTYPE html>
<html lang="he" dir="rtl"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#2b8a3e">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="טיולים">
<link rel="apple-touch-icon" href="{prefix}assets/apple-touch-icon.png">
<link rel="icon" href="{prefix}assets/icon-192.png">
<link rel="manifest" href="{prefix}manifest.webmanifest">
<title>{esc(title)}</title>
{extra}</head>'''


def asset_version():
    h = hashlib.sha1()
    for f in ('route.js', 'route.css', 'days.js', 'days.css'):
        h.update(open(os.path.join(ROOT, 'assets', f), 'rb').read())
    return h.hexdigest()[:8]


def build_route(path):
    R = orient(json.load(open(path, encoding='utf-8')))
    slug = R['slug']
    body = open(os.path.join(SRC, 'route_body.html'), encoding='utf-8').read()
    page = (head(R['title'] + ' – ' + R['subtitle'], '../',
                 '<link rel="stylesheet" href="../assets/leaflet.css">\n<link rel="stylesheet" href="../assets/route.css?v=' + asset_version() + '">\n')
            + '<body>\n' + body
            + '<script>window.R = ' + json.dumps(R, ensure_ascii=False, separators=(',', ':')) + ';</script>\n'
            + '<script src="../assets/leaflet.js"></script>\n<script src="../assets/route.js?v=' + asset_version() + '"></script>\n</body></html>\n')
    os.makedirs(os.path.join(ROOT, slug), exist_ok=True)
    open(os.path.join(ROOT, slug, 'index.html'), 'w', encoding='utf-8').write(page)
    return R


def build_days(path):
    """src/days/<slug>.json -> <slug>/days/index.html (day mode: a screen per trip day)."""
    D = json.load(open(path, encoding='utf-8'))
    slug = D['slug']
    v = asset_version()
    body = open(os.path.join(SRC, 'days_body.html'), encoding='utf-8').read()
    page = (head(D['title'] + ' – מצב יום', '../../',
                 '<link rel="stylesheet" href="../../assets/leaflet.css">\n<link rel="stylesheet" href="../../assets/days.css?v=' + v + '">\n')
            + '<body>\n' + body
            + '<script>window.TRIP = ' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';</script>\n'
            + '<script src="../../assets/leaflet.js"></script>\n<script src="../../assets/days.js?v=' + v + '"></script>\n</body></html>\n')
    os.makedirs(os.path.join(ROOT, slug, 'days'), exist_ok=True)
    open(os.path.join(ROOT, slug, 'days', 'index.html'), 'w', encoding='utf-8').write(page)


def slug_from_url(u):
    m = re.match(r'https?://([^./]+)\.netlify\.app', u or '')
    if m:
        return m.group(1)
    parts = [p for p in re.sub(r'https?://[^/]+', '', u or '').split('/') if p]
    return parts[-1] if parts else ''


def load_rows(p):
    raw = json.load(open(p, encoding='utf-8'))
    if isinstance(raw, dict):
        raw = raw.get('content', raw)
        raw = raw.get('values', [])
    return raw


def main():
    routes = {}
    for f in sorted(glob.glob(os.path.join(SRC, 'days', '*.json'))):
        build_days(f)
    for f in sorted(glob.glob(os.path.join(SRC, 'routes', '*.json'))):
        R = build_route(f)
        routes[R['slug']] = R
        print('route', R['slug'], len(R.get('track') or []), 'pts')

    items = []
    if len(sys.argv) > 1:
        rows = load_rows(sys.argv[1])
        H = {h: i for i, h in enumerate(rows[0])}
        g = lambda r, k: (r[H[k]] if H.get(k) is not None and H[k] < len(r) else '') or ''
        for r in rows[1:]:
            slug = slug_from_url(g(r, 'כתובת האתר'))
            if not slug or slug not in routes:
                continue
            items.append(dict(slug=slug, name=g(r, 'שם המסלול'), where=g(r, 'ארץ / חו"ל') or 'ארץ', area=g(r, 'אזור'),
                              len=g(r, 'אורך'), time=g(r, 'זמן'), kind=g(r, 'סוג מסלול'), level=g(r, 'רמת קושי'),
                              notes=g(r, 'הערות'), done=g(r, 'טיילנו בתאריך'), rate=g(r, 'דירוג 1-5')))
    listed = {i['slug'] for i in items}
    for slug, R in routes.items():          # routes not yet in the sheet still get a card
        if slug not in listed:
            items.append(dict(slug=slug, name=R['title'], where='ארץ' if R.get('israel', True) else 'חו"ל', area=R['subtitle'],
                              len=R['facts'][0][0], time='', kind=R['facts'][0][1], level='', notes='', done='', rate=''))

    json.dump(items, open(os.path.join(ROOT, 'routes.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    tpl = open(os.path.join(SRC, 'index_template.html'), encoding='utf-8').read()
    page = (tpl.replace('__HEAD__', head('מחברת טיולים', ''))
               .replace('__DATA__', json.dumps(items, ensure_ascii=False))
               .replace('__DATE__', datetime.date.today().strftime('%d.%m.%Y')))
    open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(page)
    print('index', len(items), 'routes')


if __name__ == '__main__':
    main()
