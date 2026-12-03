"""Extra credit: check the interface's k-means against scikit-learn and save the screenshots.

Needs   pip install pandas scikit-learn playwright pillow   and   playwright install chromium
Run from the assignment-4 folder:  python scripts/extra_credit.py
Part 1 recomputes the clusters in Python (same features, same standardisation) and prints the numbers used in the README.
Part 2 drives the interface (k = 3, then selects cluster C1) and compares what it shows with Part 1.
"""
import io
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_score

root = Path(__file__).resolve().parent.parent
df = pd.read_csv(root / "data" / "menu_clean.csv")
X = df[["serving_g", "cal_per_100g"]].to_numpy()
Z = (X - X.mean(0)) / X.std(0)


def clusters(k):
    lab = KMeans(k, n_init=100, random_state=0).fit(Z).labels_
    order = np.argsort([df.serving_g[lab == j].mean() for j in range(k)])   # number by mean serving size, as the app does
    rank = {o: i for i, o in enumerate(order)}
    return np.array([rank[l] for l in lab])


print("Silhouette by k:", {k: round(silhouette_score(Z, clusters(k)), 3) for k in range(2, 7)})
df["c"] = clusters(3)
print(df.groupby("c").agg(n=("item", "size"), serving=("serving_g", "median"), dens=("cal_per_100g", "median"),
                          cal=("calories", "median"), sugar=("sugar", "median"), ppd=("protein_per_dollar", "median")).round(1))
print(pd.crosstab(df.c, df.type))
print("C1 items:", df[df.c == 0].item.tolist(), "| desserts in C1:", int((df[df.c == 0].group == "Sweet").sum()))
print("Cluster of the two Cheesecake Factory sugar outliers:", df[df.item.str.contains("Black Pepper Shrimp|Chinese Chicken Salad")][["item", "c"]].values.tolist())
print("Items of 1,000+ calories per cluster:", df[df.calories >= 1000].groupby("c").size().to_dict())
for col in ["calories", "sugar", "protein_per_dollar"]:
    m = df[col].mean()
    print("share of variance in", col, "explained by cluster:",
          round(((df.groupby("c")[col].transform("mean") - m) ** 2).sum() / ((df[col] - m) ** 2).sum(), 2))

try:
    from PIL import Image
    from playwright.sync_api import sync_playwright
except ImportError:
    raise SystemExit("Playwright/Pillow not installed: skipped the interface check and screenshots.")

out = root / "screenshots" / "extra"
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1480, "height": 1700}, device_scale_factor=1.3)
    pg.goto((root / "app" / "index.html").as_uri()); pg.wait_for_timeout(1500)
    pg.check("#useClusters"); pg.wait_for_timeout(600)
    rows = pg.eval_on_selector_all("#clusters tr.crow", "r => r.map(x => [...x.cells].map(c => c.innerText))")
    for i, r in enumerate(rows):
        g = df[df.c == i]
        assert int(r[1]) == len(g) and abs(float(r[2].replace(",", "")) - g.serving_g.median()) <= 0.51, (r, i)
    print("Interface table matches Python for k = 3:", [r[1] for r in rows], "items")
    pg.mouse.move(5, 5); pg.screenshot(path=str(out / "clusters_k3.png"), full_page=True)
    pg.uncheck("#hideSweet")                                   # show desserts in the sugar chart
    pg.click("#clusters tr.crow[data-cl='0']"); pg.wait_for_timeout(600); pg.mouse.move(5, 5)
    pg.screenshot(path=str(out / "cluster_c1_selected.png"), full_page=True)
    b.close()
print("Screenshots saved to", out)
