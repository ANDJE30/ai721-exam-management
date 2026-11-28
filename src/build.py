#!/usr/bin/env python3
"""Assemble AI721_ASTRA_LUZ_2.0 : version web, version claude.ai et version hors ligne (bibliothèques embarquées, code minifié)."""
import pathlib, sys, re, json, base64, hashlib, subprocess, shutil as _sh
ROOT = pathlib.Path(__file__).resolve().parent
DIST = ROOT.parent / 'dist'
LIBDIR = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

# Bibliothèques (versions sans vulnérabilité connue au 28/11/2026, vérifiées par npm audit)
LOCAL = [
    'jspdf-4.2.1/package/dist/jspdf.umd.min.js',
    'jspdf-autotable-5.0.9/package/dist/jspdf.plugin.autotable.min.js',
    'jsbarcode-3.11.6/package/dist/JsBarcode.all.min.js',
    'fflate-0.8.3/package/umd/index.js',
]
ESBUILD = pathlib.Path('/tmp/claude-0/-home-user/392c3417-517d-5dcc-bebd-866dfdb34ca7/scratchpad/audit/node_modules/.bin/esbuild')
def minify(code, loader):
    # Minification sans renommer les noms globaux (script classique, pas de module)
    exe = ESBUILD if ESBUILD.exists() else _sh.which('esbuild')
    if not exe: return code
    r = subprocess.run([str(exe), f'--loader={loader}', '--minify', '--charset=utf8', '--legal-comments=none', '--target=es2020' if loader == 'js' else '--target=chrome90'], input=code.encode(), capture_output=True)
    if r.returncode: raise SystemExit('Minification impossible : ' + r.stderr.decode()[:400])
    return r.stdout.decode()
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,650;12..96,800&family=JetBrains+Mono:wght@400;600&family=Public+Sans:wght@400;500;600;700&display=swap">'

css = (ROOT / 'style.css').read_text(encoding='utf-8')
SITE = 'https://andje30.github.io/ai721-exam-management/'
TODAY = '2026-11-28'

def frtypo(h):
    # Typographie française : espace insécable avant les deux-points, fine insécable avant ; ! ?, espaces dans les guillemets
    h = re.sub(r' :(?=[\s<])', '\u00a0:', h)
    for c in ';!?':
        h = h.replace(' ' + c, '\u202f' + c)
    return h.replace('« ', '«\u00a0').replace(' »', '\u00a0»').replace("'", '’')

LEGAL = {}
for f in sorted((ROOT / 'legal').glob('*.html')):
    raw = f.read_text(encoding='utf-8')
    meta = dict(re.findall(r'<!-- (title|description): (.*?) -->', raw))
    body = frtypo(re.sub(r'<!--.*?-->\n?', '', raw))
    LEGAL[f.stem] = {'title': frtypo(meta.get('title', f.stem)), 'description': frtypo(meta.get('description', '')), 'html': body}
js_src = 'const LEGAL = ' + json.dumps({k: v['html'] for k, v in LEGAL.items()}, ensure_ascii=False) + ';\n' + '\n'.join(p.read_text(encoding='utf-8') for p in sorted((ROOT / 'js').glob('*.js')))
js = minify(js_src, 'js').replace('</script', '<\\/script')
css = minify(css, 'css')
ico32 = base64.b64encode((ROOT / 'web' / 'icons' / 'icon-32.png').read_bytes()).decode()
head = '<title>AI721_ASTRA_LUZ_2.0</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<meta name="description" content="Suivi des évaluations du second cycle du Collège François-Xavier Vogt : anonymat par code-barres, saisie à la douchette, synthèse des notes par classe. Une application de AI721.">\n<link rel="icon" type="image/png" href="data:image/png;base64,' + ico32 + '">\n'

def page(lib_tags):
    return f"{head}{FONTS}\n<style>\n{css}\n</style>\n<div id=\"app\"></div>\n{lib_tags}\n<script>\n{js}\n</script>\n"

LEGAL_CSS = """:root{--bg:#F4F6FB;--surface:#fff;--ink:#121A2E;--ink-2:#4B5672;--line:#D9DFEC;--accent:#1D3B8B;--gold:#B8860B;--gold-ink:#755600;--hero:#0B1633}
@media (prefers-color-scheme:dark){:root{--bg:#0B1020;--surface:#121A2E;--ink:#E8ECF7;--ink-2:#A9B3CC;--line:#26304A;--accent:#8EA7F2;--gold:#E2B44C;--gold-ink:#E2B44C}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Public Sans","Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.6}
a{color:var(--accent)}
.lg-top{background:var(--hero);color:#EEF2FF;padding:14px max(16px,env(safe-area-inset-left));display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.lg-brand{display:flex;align-items:center;gap:12px;color:inherit;text-decoration:none;flex:1;min-width:0}
.lg-brand img{border-radius:10px;flex:none}
.lg-brand b{display:block;font-family:"Bricolage Grotesque",sans-serif;font-size:17px}
.lg-brand small{display:block;color:#B8C3E6;font-size:13px}
.lg-back{color:#E7BE5A;font-weight:600;text-decoration:none;border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:7px 12px;white-space:nowrap}
.lg-main{max-width:760px;margin:0 auto;padding:28px 16px 12px}
.lg-main h1{font-family:"Bricolage Grotesque",sans-serif;font-size:clamp(1.6rem,5vw,2.3rem);line-height:1.15;margin:0 0 12px}
.lg-main h2{font-size:1.15rem;margin:28px 0 8px;color:var(--accent)}
.lg-main .lead{font-size:1.05rem;color:var(--ink-2)}
.lg-main ul{padding-left:22px}.lg-main li{margin:4px 0}
.lg-foot{max-width:760px;margin:0 auto;padding:18px 16px 36px;border-top:1px solid var(--line);color:var(--ink-2);font-size:14px}
.lg-foot i{color:var(--gold-ink)}
@media print{.lg-top,.lg-foot nav{display:none}body{background:#fff;color:#000}}
"""
DIST.mkdir(exist_ok=True)
sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode('utf-8')).digest()).decode() + "'"
if LIBDIR:
    libs = [(LIBDIR / p).read_text(encoding='utf-8').replace('</script', '<\\/script') for p in LOCAL]
    blocks = libs + [js]
    inline = '\n'.join('<script>' + b + '</script>' for b in libs)
    # Version hors ligne : politique de sécurité par empreintes des scripts embarqués (aucun autre script ne s'exécute)
    csp_off = ("default-src 'none'; script-src " + ' '.join(sha(b) for b in blocks) + "; style-src 'unsafe-inline' https://fonts.googleapis.com; "
               "font-src https://fonts.gstatic.com data:; img-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
    off = ('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
           + f'<meta http-equiv="Content-Security-Policy" content="{csp_off}">\n<meta name="referrer" content="no-referrer">\n'
           + head + FONTS + f'\n<style>\n{css}\n</style>\n</head>\n<body>\n<div id="app"></div>\n{inline}\n<script>{js}</script>\n</body>\n</html>\n')
    (DIST / 'AI721_ASTRA_LUZ_2.0_hors_ligne.html').write_text(off, encoding='utf-8')
    # Version claude.ai : mêmes bibliothèques embarquées, aucun appel à un réseau de diffusion tiers
    art = page(inline)
else:
    art = page('')
(DIST / 'artifact.html').write_text(art, encoding='utf-8')
print('artifact.html', len(art) // 1024, 'Kio')

# ---------------------------------------------------------------------------
# Version web hébergée (GitHub Pages / Firebase Hosting) : dist/web
# ---------------------------------------------------------------------------
import shutil, hashlib, json
if LIBDIR:
    WEB = DIST / 'web'
    if WEB.exists(): shutil.rmtree(WEB)
    for d in ['assets', 'vendor', 'icons', 'fonts']: (WEB / d).mkdir(parents=True, exist_ok=True)
    reset = 'html{-webkit-text-size-adjust:100%}body{margin:0}img{max-width:100%}\n:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}\n'
    app_css = reset + css
    (WEB / 'assets' / 'app.css').write_text(app_css, encoding='utf-8')
    (WEB / 'assets' / 'app.js').write_text(js, encoding='utf-8')
    vend = {
        'jspdf.umd.min.js': 'jspdf-4.2.1/package/dist/jspdf.umd.min.js',
        'jspdf.plugin.autotable.min.js': 'jspdf-autotable-5.0.9/package/dist/jspdf.plugin.autotable.min.js',
        'JsBarcode.all.min.js': 'jsbarcode-3.11.6/package/dist/JsBarcode.all.min.js',
        'fflate.min.js': 'fflate-0.8.3/package/umd/index.js',
        'firebase-app-compat.js': 'firebase-13.4.0/package/firebase-app-compat.js',
        'firebase-auth-compat.js': 'firebase-13.4.0/package/firebase-auth-compat.js',
        'firebase-firestore-compat.js': 'firebase-13.4.0/package/firebase-firestore-compat.js',
    }
    for k, v in vend.items():
        txt = (LIBDIR / v).read_text(encoding='utf-8')
        txt = re.sub(r'//# sourceMappingURL=\S+', '', txt)
        (WEB / 'vendor' / k).write_text(txt, encoding='utf-8')
    fonts = {
        'public-sans-400.woff2': 'fontsource-public-sans-5.0.18/package/files/public-sans-latin-400-normal.woff2',
        'public-sans-500.woff2': 'fontsource-public-sans-5.0.18/package/files/public-sans-latin-500-normal.woff2',
        'public-sans-600.woff2': 'fontsource-public-sans-5.0.18/package/files/public-sans-latin-600-normal.woff2',
        'public-sans-700.woff2': 'fontsource-public-sans-5.0.18/package/files/public-sans-latin-700-normal.woff2',
        'jetbrains-mono-400.woff2': 'fontsource-jetbrains-mono-5.0.20/package/files/jetbrains-mono-latin-400-normal.woff2',
        'jetbrains-mono-600.woff2': 'fontsource-jetbrains-mono-5.0.20/package/files/jetbrains-mono-latin-600-normal.woff2',
        'bricolage-grotesque-var.woff2': 'fontsource-variable-bricolage-grotesque-5.3.0/package/files/bricolage-grotesque-latin-wght-normal.woff2',
    }
    for k, v in fonts.items(): shutil.copy(LIBDIR / v, WEB / 'fonts' / k)
    ff = ''.join(f"@font-face{{font-family:'Public Sans';font-style:normal;font-weight:{w};font-display:swap;src:url(../fonts/public-sans-{w}.woff2) format('woff2')}}\n" for w in (400, 500, 600, 700))
    ff += ''.join(f"@font-face{{font-family:'JetBrains Mono';font-style:normal;font-weight:{w};font-display:swap;src:url(../fonts/jetbrains-mono-{w}.woff2) format('woff2')}}\n" for w in (400, 600))
    ff += "@font-face{font-family:'Bricolage Grotesque';font-style:normal;font-weight:200 800;font-display:swap;src:url(../fonts/bricolage-grotesque-var.woff2) format('woff2-variations'),url(../fonts/bricolage-grotesque-var.woff2) format('woff2')}\n"
    (WEB / 'assets' / 'fonts.css').write_text(ff, encoding='utf-8')
    for f in (ROOT / 'web' / 'icons').glob('*.png'): shutil.copy(f, WEB / 'icons' / f.name)
    for f in ['firestore.rules']: shutil.copy(ROOT / 'web' / f, WEB / f)
    cfg_src = ROOT / 'web' / 'config.js'
    h = hashlib.sha1((app_css + js + (cfg_src.read_text(encoding='utf-8') if cfg_src.exists() else '')).encode()).hexdigest()[:10]
    (WEB / 'config.js').write_text(cfg_src.read_text(encoding='utf-8') if cfg_src.exists() else "window.ASTRA_FIREBASE_CONFIG = null;\n", encoding='utf-8')
    manifest = {"name": "AI721 ASTRA LUZ 2.0 · Secrétariat des évaluations", "short_name": "ASTRA LUZ", "description": "Suivi des évaluations du second cycle avec anonymat par code-barres",
                "lang": "fr", "start_url": "./", "scope": "./", "display": "standalone", "background_color": "#0B1633", "theme_color": "#0B1633",
                "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
                          {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
    manifest['description'] = "Suivi des évaluations du second cycle avec anonymat par code-barres. Une application de AI721 : Per ardua, ad astra."
    (WEB / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
    for f in ['favicon.ico', 'og-image.jpg']: shutil.copy(ROOT / 'web' / f, WEB / f)
    # Redirection HTTPS et indicateur de version web : fichier externe (aucun script en ligne, CSP stricte)
    (WEB / 'assets' / 'web.js').write_text("""/* AI721_ASTRA_LUZ_2.0 : HTTPS forcé hors poste local, puis indicateur de la version hébergée */
(function () { var h = location.hostname; if (location.protocol === 'http:' && h !== 'localhost' && h !== '127.0.0.1') location.replace('https:' + location.href.slice(5)); })();
/* Anti-clickjacking : la page refuse d'être affichée dans le cadre d'un autre site */
(function () { if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } } })();
window.ASTRA_WEB = true;
""", encoding='utf-8')
    CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; "
           "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://*.goatcounter.com; "
           "frame-src https://*.firebaseapp.com; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests")
    def head_meta(title, desc, url, og_type='website'):
        return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="index,follow">
<meta name="author" content="AI721">
<meta name="theme-color" content="#0B1633">
<link rel="canonical" href="{url}">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="AI721 ASTRA LUZ 2.0">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}og-image.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="AI721 ASTRA LUZ 2.0, secrétariat des évaluations du second cycle du Collège François-Xavier Vogt de Yaoundé">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE}og-image.jpg">
<link rel="icon" href="favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32.png">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<link rel="manifest" href="manifest.webmanifest">"""
    core = ['./', 'index.html', 'confidentialite.html', 'conditions.html', 'assets/legal.css', 'assets/web.js', 'favicon.ico', f'assets/app.css?v={h}', f'assets/app.js?v={h}', 'assets/fonts.css', 'config.js', 'vendor/JsBarcode.all.min.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-32.png'] + [f'fonts/{k}' for k in fonts]
    sw = (ROOT / 'web' / 'sw.js').read_text(encoding='utf-8').replace('__VERSION__', h).replace('__CORE__', json.dumps(core))
    (WEB / 'sw.js').write_text(sw, encoding='utf-8')
    desc = "Application du secrétariat des évaluations du second cycle du Collège François-Xavier Vogt (Yaoundé) : planning des épreuves, anonymat des copies par code-barres, saisie à la douchette, levée d'anonymat contrôlée, synthèse des notes par classe."
    index = f"""<!doctype html>
<html lang="fr">
<head>
{head_meta('AI721 ASTRA LUZ 2.0 · Secrétariat des évaluations du second cycle', desc, SITE, 'website')}
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/app.css?v={h}">
</head>
<body>
<div id="app"></div>
<noscript><p style="padding:24px;font-family:sans-serif">Activez JavaScript pour utiliser AI721_ASTRA_LUZ_2.0. <a href="confidentialite.html">Politique de confidentialité</a> · <a href="conditions.html">Conditions d’utilisation</a></p></noscript>
<script src="assets/web.js?v={h}"></script>
<script src="config.js?v={h}" defer></script>
<script src="vendor/JsBarcode.all.min.js" defer></script>
<script src="assets/app.js?v={h}" defer></script>
</body>
</html>
"""
    (WEB / 'index.html').write_text(index, encoding='utf-8')
    (WEB / '.nojekyll').write_text('', encoding='utf-8')
    # Pages d'information autonomes, lisibles sans JavaScript
    (WEB / 'assets' / 'legal.css').write_text(LEGAL_CSS, encoding='utf-8')
    logo_tag = '<img src="icons/icon-192.png" width="44" height="44" alt="Icône d’AI721 ASTRA LUZ 2.0">'
    for k, v in LEGAL.items():
        other = [(kk, vv['title']) for kk, vv in LEGAL.items() if kk != k]
        page = f"""<!doctype html>
<html lang="fr">
<head>
{head_meta(v['title'] + ' · AI721 ASTRA LUZ 2.0', v['description'], SITE + k + '.html', 'article')}
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/legal.css?v={h}">
</head>
<body>
<header class="lg-top"><a class="lg-brand" href="./">{logo_tag}<span><b>AI721 ASTRA LUZ 2.0</b><small>Collège François-Xavier Vogt · secrétariat des évaluations du second cycle</small></span></a><a class="lg-back" href="./">Ouvrir l’application</a></header>
<main class="lg-main"><h1>{v['title']}</h1>
{v['html']}
</main>
<footer class="lg-foot"><nav aria-label="Pages d’information">{' · '.join(f'<a href="{kk}.html">{tt}</a>' for kk, tt in other)} · <a href="./">Application</a></nav><p>Une application de AI721 : <i>Per ardua, ad astra.</i></p></footer>
</body>
</html>
"""
        (WEB / f'{k}.html').write_text(page, encoding='utf-8')
    # Page 404 autonome : styles et script en ligne (script autorisé par son empreinte), fonctionne à toute profondeur d'adresse
    s404 = "(function(){var h=location.hostname,p=location.pathname.split('/'),b=/github\\.io$/.test(h)&&p[1]?'/'+p[1]+'/':'/';var l=document.querySelectorAll('[data-base]');for(var i=0;i<l.length;i++)l[i].href=b+l[i].getAttribute('data-base');})();"
    csp404 = CSP.replace("script-src 'self'", "script-src 'self' " + sha(s404))
    p404 = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{csp404}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="robots" content="noindex">
<title>Page introuvable · AI721 ASTRA LUZ 2.0</title>
<meta name="description" content="Cette adresse ne correspond à aucune page d’AI721 ASTRA LUZ 2.0.">
<style>
:root{{--bg:#0B1633;--ink:#EEF2FF;--ink2:#C9D2EE;--gold:#E7BE5A;--card:#121F45}}
*{{box-sizing:border-box}}body{{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(120% 140% at 85% -10%,#1d3270 0%,#0b1633 60%);color:var(--ink);font-family:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;padding:24px}}
main{{max-width:560px;width:100%}}
.code{{font-size:clamp(4rem,18vw,7rem);font-weight:800;letter-spacing:-.04em;line-height:1;color:var(--gold)}}
h1{{font-size:1.6rem;margin:10px 0 8px}}p{{color:var(--ink2);line-height:1.6;margin:0 0 18px}}
.cta{{display:inline-block;background:var(--gold);color:#1B1405;font-weight:700;text-decoration:none;border-radius:10px;padding:12px 20px}}
.cta:focus-visible,nav a:focus-visible{{outline:3px solid #fff;outline-offset:3px}}
nav{{margin-top:22px;font-size:14px}}nav a{{color:var(--ink);margin-right:14px}}
footer{{margin-top:28px;font-size:13px;color:var(--ink2)}}footer i{{color:var(--gold)}}
</style>
</head>
<body>
<main>
<div class="code" aria-hidden="true">404</div>
<h1>Page introuvable</h1>
<p>L’adresse demandée n’existe pas ou a changé. L’application du secrétariat des évaluations du second cycle du Collège François-Xavier Vogt reste disponible à son adresse habituelle.</p>
<a class="cta" href="{SITE}" data-base="">Ouvrir l’application</a>
<nav aria-label="Pages d’information"><a href="{SITE}confidentialite.html" data-base="confidentialite.html">Confidentialité</a><a href="{SITE}conditions.html" data-base="conditions.html">Conditions d’utilisation</a></nav>
<footer>Une application de AI721 : <i>Per ardua, ad astra.</i></footer>
</main>
<script>{s404}</script>
</body>
</html>
"""
    (WEB / '404.html').write_text(p404, encoding='utf-8')
    urls = [(SITE, '1.0'), (SITE + 'confidentialite.html', '0.5'), (SITE + 'conditions.html', '0.5')]
    (WEB / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n' for u, pr in urls) + '</urlset>\n', encoding='utf-8')
    (WEB / 'robots.txt').write_text(f'# AI721_ASTRA_LUZ_2.0 : pages publiques indexables, aucune donnée derrière la page de connexion\nUser-agent: *\nAllow: /\nDisallow: /config.js\nDisallow: /firestore.rules\nSitemap: {SITE}sitemap.xml\n', encoding='utf-8')
    (WEB / 'firebase.json').write_text(json.dumps({"firestore": {"rules": "firestore.rules"}, "hosting": {"public": ".", "ignore": ["firebase.json", "firestore.rules", "README.md", "**/.*"]}}, indent=2), encoding='utf-8')
    readme = ROOT / 'web' / 'README.md'
    if readme.exists(): shutil.copy(readme, WEB / 'README.md')
    print('web', h, sum(f.stat().st_size for f in WEB.rglob('*') if f.is_file()) // 1024, 'Kio')

# ---------------------------------------------------------------------------
# Contrôle des liens internes : chaque href/src relatif du site doit exister
# ---------------------------------------------------------------------------
if LIBDIR:
    broken = []
    for f in (DIST / 'web').rglob('*.html'):
        if f.name == '404.html': continue
        txt = f.read_text(encoding='utf-8')
        for m in re.finditer(r'(?:href|src)="([^"#]+)', txt):
            u = m.group(1)
            if re.match(r'^(https?:|mailto:|tel:|data:|blob:|javascript:)', u): continue
            target = (f.parent / u.split('?')[0]).resolve()
            if u.split('?')[0] in ('', './'): target = f.parent / 'index.html'
            if not target.exists(): broken.append((f.name, u))
    man = json.loads((DIST / 'web' / 'manifest.webmanifest').read_text(encoding='utf-8'))
    broken += [('manifest', i['src']) for i in man['icons'] if not (DIST / 'web' / i['src']).exists()]
    for u in re.findall(r'<loc>([^<]+)</loc>', (DIST / 'web' / 'sitemap.xml').read_text(encoding='utf-8')):
        rel = u.replace(SITE, '') or 'index.html'
        if not (DIST / 'web' / rel).exists(): broken.append(('sitemap', u))
    if broken:
        for b_ in broken: print('LIEN CASSÉ', *b_)
        raise SystemExit('Publication bloquée : lien interne cassé.')
    print('contrôle des liens : aucun lien interne cassé')

# ---------------------------------------------------------------------------
# Contrôle des secrets : aucune clé privée ni jeton dans ce qui est publié
# ---------------------------------------------------------------------------
SECRET_PATTERNS = {
    'clé privée PEM': r'-----BEGIN (?:RSA |EC |OPENSSH |)PRIVATE KEY-----',
    'jeton GitHub': r'\bgh[pousr]_[A-Za-z0-9]{36,}',
    'clé AWS': r'\bAKIA[0-9A-Z]{16}\b',
    'clé secrète Stripe': r'\bsk_live_[0-9A-Za-z]{20,}',
    'clé API Anthropic ou OpenAI': r'\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}',
    'jeton Slack': r'\bxox[baprs]-[A-Za-z0-9-]{10,}',
    'compte de service Google': r'"type"\s*:\s*"service_account"',
    'mot de passe en clair': r'(?i)\b(?:password|passwd|mot_de_passe)\s*[:=]\s*["\'][^"\']{6,}["\']',
}
def scan(paths):
    hits = []
    for f in paths:
        if not f.is_file() or f.suffix not in ('.js', '.html', '.json', '.txt', '.md', '.xml', '.css', '.webmanifest', '.rules'): continue
        txt = f.read_text(encoding='utf-8', errors='ignore')
        for name, pat in SECRET_PATTERNS.items():
            if name == 'mot de passe en clair' and f.parent.name == 'vendor': continue  # constantes des bibliothèques (ex. PASSWORD:"password")
            for m in re.finditer(pat, txt): hits.append((f.name, name, m.group(0)[:24] + '…'))
    return hits
targets = [DIST / 'artifact.html', DIST / 'AI721_ASTRA_LUZ_2.0_hors_ligne.html'] + (list((DIST / 'web').rglob('*')) if (DIST / 'web').exists() else [])
found = scan(targets)
if found:
    for h_ in found: print('SECRET ?', *h_)
    raise SystemExit('Publication bloquée : secret détecté dans les fichiers produits.')
print('contrôle des secrets : aucun secret détecté dans', len([t for t in targets if t.is_file()]), 'fichiers')
