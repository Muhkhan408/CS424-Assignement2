"""Drive the interface through the steps of each Task 2 finding, check the numbers it shows and save screenshots.

Optional: needs   pip install playwright pillow   and   playwright install chromium
Run from the assignment-4 folder:  python scripts/reproduce_findings.py
Screenshots go to screenshots/task2/. The numbers are compared with the ones in the README.
"""
import io
import re
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
url = (root / "app" / "index.html").as_uri()
outdir = root / "screenshots" / "task2"
outdir.mkdir(parents=True, exist_ok=True)

CARD = {"size": "section.card:has(#v1)", "value": "section.card:has(#v2)", "sugar": "section.card:has(#v3)",
        "comp": "section.card:has(#v4)", "summary": "section.card:has(#stats)", "pinned": "section.card:has(#pinned)"}
checks = []


def check(label, got, want, tol=0.51):
    ok = abs(got - want) <= tol
    checks.append(ok)
    print(("OK   " if ok else "FAIL ") + f"{label}: page shows {got}, expected {want}")


def compose(page, groups, path):
    """Screenshot the named cards and place them side by side in one image."""
    imgs = [Image.open(io.BytesIO(page.locator(CARD[g]).screenshot())) for g in groups]
    w = sum(i.width for i in imgs) + 20 * (len(imgs) - 1)
    h = max(i.height for i in imgs)
    out = Image.new("RGB", (w, h), "white")
    x = 0
    for i in imgs:
        out.paste(i, (x, 0)); x += i.width + 20
    out.save(path)


def summary_numbers(page):
    """Median table of the Summary card as {label: float}, plus the per-restaurant rows."""
    text = page.inner_text("#stats")
    med = {}
    for label in ["Serving size (g)", "Calories", "Calories per 100 g", "Protein per dollar", "Sugar (g)"]:
        m = re.search(re.escape(label) + r"\s+([\d,\.]+)", text)
        med[label] = float(m.group(1).replace(",", ""))
    rows = {}
    for r in ["McDonald's", "Taco Bell", "Wendy's", "Chipotle", "Panera", "Chili's", "Cheesecake Factory"]:
        m = re.search(re.escape(r) + r"\s+(\d+)\s+([\d,]+)\s+([\d,]+)", text)
        if m:
            rows[r] = tuple(float(x.replace(",", "")) for x in m.groups())
    return med, rows


def set_slider(page, el_id, value):
    page.evaluate("([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); }", [el_id, value])
    page.wait_for_timeout(300)


def preset(page, name):
    page.click(f"[data-preset='{name}']"); page.wait_for_timeout(500)


def item_id(page, item, restaurant):
    return page.evaluate("([i, r]) => window.MENU.find(d => d.item === i && d.restaurant === r).id", [item, restaurant])


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1480, "height": 1500}, device_scale_factor=1.5)
    page.goto(url); page.wait_for_timeout(1500)
    me = "window.__menuExplorer"

    # ---- Finding 1: calories follow size, not density
    print("\nFinding 1")
    set_slider(page, "minCal", 1000)
    med, _ = summary_numbers(page)
    check("items with at least 1000 calories", int(re.search(r"(\d+) of 98", page.inner_text("#status")).group(1)), 29, 0)
    check("  median serving (g)", med["Serving size (g)"], 550)
    check("  median calories per 100 g", med["Calories per 100 g"], 228)
    page.mouse.move(5, 5); compose(page, ["size", "summary"], outdir / "f1_calories_at_least_1000.png")
    page.click("#resetAll"); page.wait_for_timeout(800)
    expected = {"Fast Food": (175, 402, 245), "Casual Dining": (400, 1035, 208)}
    for t, (srv, cal, dens) in expected.items():
        preset(page, t)
        med, _ = summary_numbers(page)
        check(f"{t}: median serving", med["Serving size (g)"], srv)
        check(f"{t}: median calories", med["Calories"], cal)
        check(f"{t}: median calories per 100 g", med["Calories per 100 g"], dens)
        page.mouse.move(5, 5)
        page.locator(CARD["size"]).screenshot(path=str(outdir / ("f1_" + t.replace(" ", "_").lower() + ".png")))
    a, b = Image.open(outdir / "f1_fast_food.png"), Image.open(outdir / "f1_casual_dining.png")
    both = Image.new("RGB", (a.width + b.width + 20, max(a.height, b.height)), "white"); both.paste(a, (0, 0)); both.paste(b, (a.width + 20, 0))
    both.save(outdir / "f1_fast_food_vs_casual_dining.png")
    (outdir / "f1_fast_food.png").unlink(); (outdir / "f1_casual_dining.png").unlink()

    # ---- Finding 2: composition vs portion (default view, all restaurants)
    print("\nFinding 2")
    page.click("#resetAll"); page.wait_for_timeout(800); page.mouse.move(5, 5)
    compose(page, ["comp"], outdir / "f2_composition.png")
    print("saved composition view (all 98 items)")

    # ---- Finding 3: value is an item effect
    print("\nFinding 3")
    for item, r in [("Crispy Chicken Sandwich", "Wendy's"), ("Caesar Salad with Chicken", "Panera"), ("McDouble", "McDonald's"), ("Fish & Chips", "Cheesecake Factory")]:
        page.evaluate(f"{me}.togglePin({item_id(page, item, r)})")
    page.wait_for_timeout(500); page.mouse.move(5, 5)
    compose(page, ["value", "pinned"], outdir / "f3_value_and_pins.png")
    page.click("#clearPins"); page.wait_for_timeout(400)

    # ---- Finding 4: hidden sugar
    print("\nFinding 4")
    for item, r in [("Jamaican Black Pepper Shrimp", "Cheesecake Factory"), ("Chinese Chicken Salad", "Cheesecake Factory"), ("Hotcakes", "McDonald's")]:
        page.evaluate(f"{me}.togglePin({item_id(page, item, r)})")
    page.wait_for_timeout(500); page.mouse.move(5, 5)
    compose(page, ["sugar", "pinned"], outdir / "f4_sugar_and_pins.png")
    page.click("#clearPins"); page.wait_for_timeout(400)

    # ---- Unresolved question: Fast Casual is two very different restaurants
    print("\nUnresolved question")
    preset(page, "Fast Casual")
    _, rows = summary_numbers(page)
    check("Chipotle median calories per 100 g", rows["Chipotle"][2], 172)
    check("Panera median calories per 100 g", rows["Panera"][2], 283)
    page.mouse.move(5, 5); compose(page, ["value", "summary"], outdir / "unresolved_fast_casual.png")
    browser.close()

print("\nAll checks passed" if all(checks) else "\nSOME CHECKS FAILED")
