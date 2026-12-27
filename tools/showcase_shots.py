"""Take desktop + mobile screenshots of every portfolio project for showcase.html.

Run from anywhere:  python tools/showcase_shots.py
Writes assets/showcase/<slug>-desktop.jpg, <slug>-mobile.jpg and <slug>-thumb.webp, plus
assets/showcase/manifest.json (what was captured). Each site is tried on its own, so one
failure doesn't stop the rest.
"""
import asyncio
import io
import json
import shutil
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "showcase"

# (slug, name, url, kind, category)  category: client | demo | concept
PROJECTS = [
    ("docufast", "Docufast", "https://docufast.ai/", "AI process documentation · SEO/GEO", "client"),
    ("necann", "NECANN", "https://necann.com/", "Cannabis B2B convention series", "client"),
    ("acerespiratory", "AceRespiratory", "https://www.acerespiratory.com/", "RT exam-prep site · Zoho", "client"),
    ("cesafi", "CESAFI", "https://cesafi.ph/", "Collegiate sports league", "client"),
    ("two-brothers-grooming", "Two Brothers Grooming", "https://twobrothersgrooming.com/", "Shopify store", "client"),
    ("standwithus", "StandWithUs", "https://standwithus.com/", "UI/UX front end · WordPress", "client"),
    ("elevated-smiles", "Elevated Smiles", "https://belair-dentist.com/", "Bel Air dentist · WordPress", "client"),
    ("space-cannon", "Space Cannon", "https://spacecannon.com/", "Product store · Shopify", "client"),
    ("mindpulse", "MindPulse", "https://mindpulse-game-design.vercel.app/", "Daily brain arcade", "concept"),
    ("brightpath", "Brightpath Money Coaching", "https://glendellsara.wixsite.com/brightpath-money-coa",
     "Wix demo · bookings, events, store", "demo"),
]
for slug, name, kind in [
    ("bangis-fc", "Bangis FC", "MMA promotion"), ("rallyo", "Rallyo", "Pickleball scoring app"),
    ("hinabi", "Hinabi", "Handwoven goods store"), ("glowform", "Glowform", "Lighting studio"),
    ("the-daily-brew", "The Daily Brew", "Cebu coffee bar"), ("kitchen-line", "Kitchen Line", "Pickleball shop"),
    ("tala-shs", "Tala SHS", "Science high school"), ("lucky-lagoon", "Lucky Lagoon", "Game lobby concept"),
    ("tally", "Tally", "Scoreboard app"), ("orsel", "Orsel", "Cognac house"),
    ("ashcombe", "Ashcombe & Vale", "Leather furniture"), ("atelier-lune", "Atelier Lune", "Interior studio"),
    ("sable-rue", "Sable & Rue", "Apothecary"), ("jiyuu", "Jiyuu", "Concept site"),
]:
    page = ROOT / "projects" / slug / "index.html"
    if page.exists():
        PROJECTS.append((slug, name, page.as_uri(), kind, "concept"))


async def settle(pg):
    await pg.wait_for_timeout(5000)
    height = await pg.evaluate("document.body.scrollHeight")
    for y in range(0, min(height, 9000), 500):
        await pg.evaluate(f"window.scrollTo(0,{y})")
        await pg.wait_for_timeout(150)
    await pg.evaluate("window.scrollTo(0,0)")
    await pg.wait_for_timeout(1200)


async def shoot(browser, slug, url):
    for label, vp, scale in (("desktop", {"width": 1440, "height": 900}, 1), ("mobile", {"width": 390, "height": 844}, 2)):
        ctx = await browser.new_context(viewport=vp, device_scale_factor=scale, is_mobile=label == "mobile")
        pg = await ctx.new_page()
        try:
            await pg.goto(url, wait_until="load", timeout=90000)
            await settle(pg)
            png = await pg.screenshot()
            Image.open(io.BytesIO(png)).convert("RGB").save(OUT / f"{slug}-{label}.jpg", quality=82)
        finally:
            await ctx.close()
    im = Image.open(OUT / f"{slug}-desktop.jpg")
    im.resize((720, round(720 * im.height / im.width))).save(OUT / f"{slug}-thumb.webp", quality=80)


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ok, failed, manifest = [], [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, headless=True)
        for slug, name, url, kind, cat in PROJECTS:
            try:
                await shoot(browser, slug, url)
                ok.append(slug)
                manifest.append({"slug": slug, "name": name, "url": url, "kind": kind, "category": cat})
                print("ok    ", slug)
            except Exception as e:  # keep going on any site failure
                failed.append((slug, str(e).splitlines()[0][:120]))
                print("FAILED", slug, failed[-1][1])
        await browser.close()

    # Mareva Skin is a password-protected Shopify dev store: use its product photo instead of a screenshot.
    mareva = Path(r"D:\portfolio-demos\shopify-klaviyo\images-real\morning-routine-bundle.jpg")
    if mareva.exists():
        shutil.copy(mareva, OUT / "mareva-skin-desktop.jpg")
        Image.open(mareva).convert("RGB").resize((720, 720)).save(OUT / "mareva-skin-thumb.webp", quality=80)
        manifest.append({"slug": "mareva-skin", "name": "Mareva Skin", "url": "https://mareva-skin-demo.myshopify.com",
                         "kind": "Shopify + Klaviyo demo store", "category": "demo", "photo_only": True})
        ok.append("mareva-skin (product photo)")

    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"\nCaptured {len(ok)}: {', '.join(ok)}")
    print(f"Failed {len(failed)}: " + ("; ".join(f"{s} ({m})" for s, m in failed) or "none"))


if __name__ == "__main__":
    asyncio.run(main())
