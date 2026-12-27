"""Build showcase.html from assets/showcase/manifest.json (written by showcase_shots.py).

Run after the screenshots:  python tools/build_showcase.py
"""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "assets" / "showcase"
items = json.loads((SHOTS / "manifest.json").read_text(encoding="utf-8"))

LABEL = {"client": "Client", "demo": "Demo", "concept": "Concept"}
ORDER = {"client": 0, "demo": 1, "concept": 2}
items.sort(key=lambda i: ORDER[i["category"]])


def link_for(i):
    """Live link for client/demo sites, the local page for concepts; None for the password store."""
    if i.get("photo_only"):
        return None, None
    if i["url"].startswith("file:"):
        return f"projects/{i['slug']}/", "Open concept"
    return i["url"], "Visit site ↗"


cards = []
for i in items:
    slug, name, kind, cat = i["slug"], html.escape(i["name"]), html.escape(i["kind"]), i["category"]
    href, href_label = link_for(i)
    has_mobile = (SHOTS / f"{slug}-mobile.jpg").exists()
    note = ('<p class="sc-card__note mono">Password-protected Shopify dev store · photo shown</p>'
            if i.get("photo_only") else "")
    views = [f'<a href="assets/showcase/{slug}-desktop.jpg" target="_blank" rel="noopener">Desktop</a>']
    if has_mobile:
        views.append(f'<a href="assets/showcase/{slug}-mobile.jpg" target="_blank" rel="noopener">Mobile</a>')
    live = ""
    if href:
        ext = ' target="_blank" rel="noopener"' if href.startswith("http") else ""
        live = f'<a class="sc-card__live" href="{href}"{ext}>{href_label}</a>'
    cards.append(f"""      <li class="sc-card" data-cat="{cat}">
        <a class="sc-card__img" href="assets/showcase/{slug}-desktop.jpg" target="_blank" rel="noopener" aria-label="{name}: full desktop screenshot">
          <picture>
            <source srcset="assets/showcase/{slug}-thumb.webp" type="image/webp">
            <img src="assets/showcase/{slug}-desktop.jpg" alt="{name} home page, desktop view" width="720" height="450" loading="lazy" decoding="async">
          </picture>
        </a>
        <div class="sc-card__body">
          <p class="sc-card__tag mono">{LABEL[cat]}</p>
          <h2 class="sc-card__name">{name}</h2>
          <p class="sc-card__kind">{kind}</p>
          {note}
          <p class="sc-card__links mono">{' · '.join(views)}{' · ' + live if live else ''}</p>
        </div>
      </li>""")

counts = {c: sum(1 for i in items if i["category"] == c) for c in LABEL}
page = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Showcase | Glendell S. Dia</title>
  <meta name="description" content="Every website Glendell S. Dia has designed or built: client sites, demo builds on Wix and Shopify, and concept projects, with desktop and mobile screenshots.">
  <meta name="theme-color" content="#efede8">
  <link rel="canonical" href="https://pl0e.github.io/portfolio-site/showcase.html">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Showcase | Glendell S. Dia">
  <meta property="og:description" content="Client sites, demo builds and concept projects in one gallery.">
  <meta property="og:url" content="https://pl0e.github.io/portfolio-site/showcase.html">
  <meta property="og:image" content="https://pl0e.github.io/portfolio-site/assets/img/og-image.jpg">
  <link rel="icon" href="assets/img/octopus.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="assets/img/octopus-180.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,300..800&family=Martian+Mono:wght@400;500;600&display=swap">
  <link rel="stylesheet" href="editorial.css">
  <style>
    .sc {{ padding: 120px var(--gutter) 80px; }}
    .sc__head {{ display: flex; justify-content: space-between; align-items: end; gap: 24px; flex-wrap: wrap; border-bottom: 1px solid var(--line); padding-bottom: 20px; margin-bottom: 28px; }}
    .sc__title {{ font-size: clamp(48px, 9vw, 140px); font-weight: 600; letter-spacing: -.06em; line-height: .9; }}
    .sc__lede {{ max-width: 46ch; color: var(--muted); margin-top: 14px; }}
    .sc__chips {{ display: flex; gap: 8px; flex-wrap: wrap; }}
    .sc__chip {{ font: inherit; font-family: var(--mono); font-size: 11px; text-transform: uppercase; padding: 8px 14px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--ink); cursor: pointer; }}
    .sc__chip[aria-pressed="true"] {{ background: var(--ink); color: var(--paper); border-color: var(--ink); }}
    .sc__chip:hover {{ border-color: var(--ink); }}
    .sc__grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: 28px 20px; }}
    .sc-card[hidden] {{ display: none; }}
    .sc-card__img {{ display: block; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 6px; background: #e2dfd8; }}
    .sc-card__img img {{ width: 100%; height: 100%; object-fit: cover; object-position: top; transition: transform .5s var(--ease); }}
    .sc-card__img:hover img {{ transform: scale(1.03); }}
    .sc-card__body {{ padding-top: 12px; }}
    .sc-card__tag {{ color: var(--accent); }}
    .sc-card__name {{ font-size: 22px; font-weight: 600; letter-spacing: -.03em; margin-top: 4px; }}
    .sc-card__kind {{ color: var(--muted); font-size: 15px; }}
    .sc-card__note {{ color: var(--muted); margin-top: 6px; text-transform: none; }}
    .sc-card__links {{ margin-top: 8px; }}
    .sc-card__links a {{ text-decoration: underline; text-underline-offset: 3px; }}
    .sc-card__links a:hover {{ color: var(--accent); }}
    @media (prefers-reduced-motion: reduce) {{ .sc-card__img img {{ transition: none; }} }}
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="hdr">
    <a class="hdr__brand" href="index.html" aria-label="Glendell Dia, back to home">GLENDELL</a>
    <nav class="hdr__nav mono" aria-label="Primary">
      <div><a href="index.html">Home</a><a href="index.html#works">Works</a><a href="index.html#automations">Automations</a></div>
      <div><a href="showcase.html" aria-current="page">Showcase</a><a href="index.html#about">About</a></div>
      <div><a href="index.html#contact">Contact</a></div>
    </nav>
  </header>

  <main id="main" class="sc">
    <div class="sc__head">
      <div>
        <h1 class="sc__title">Showcase</h1>
        <p class="sc__lede">Every site I've designed or built, in one place. Live sites open in a new tab.</p>
      </div>
      <div class="sc__chips" role="group" aria-label="Filter projects">
        <button class="sc__chip" type="button" data-filter="all" aria-pressed="true">All ({len(items)})</button>
        <button class="sc__chip" type="button" data-filter="client" aria-pressed="false">Client ({counts['client']})</button>
        <button class="sc__chip" type="button" data-filter="demo" aria-pressed="false">Demo ({counts['demo']})</button>
        <button class="sc__chip" type="button" data-filter="concept" aria-pressed="false">Concept ({counts['concept']})</button>
      </div>
    </div>
    <p class="mono muted small" style="margin-bottom:20px">Client = real work for a business · Demo = portfolio build on a real platform · Concept = design study, not a live business</p>
    <ul class="sc__grid" role="list" aria-live="polite">
{chr(10).join(cards)}
    </ul>
  </main>

  <footer class="ftr">
    <span class="ftr__big" aria-hidden="true">GLENDELL</span>
    <div class="ftr__row mono">
      <span>© 2026 Glendell S. Dia</span>
      <a href="index.html">[ back to home ]</a>
      <span>Screenshots taken with Playwright</span>
    </div>
  </footer>
  <script>
    document.querySelectorAll('.sc__chip').forEach(function (chip) {{
      chip.addEventListener('click', function () {{
        var f = chip.dataset.filter;
        document.querySelectorAll('.sc__chip').forEach(function (c) {{ c.setAttribute('aria-pressed', String(c === chip)); }});
        document.querySelectorAll('.sc-card').forEach(function (card) {{ card.hidden = f !== 'all' && card.dataset.cat !== f; }});
      }});
    }});
  </script>
</body>
</html>
"""
(ROOT / "showcase.html").write_text(page, encoding="utf-8")
print(f"showcase.html: {len(items)} projects ({counts})")
