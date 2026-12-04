"""Recompute every number quoted in the Task 2 findings from data/menu_clean.csv.

Run from the assignment-4 folder:  python scripts/findings.py
(needs pandas). Output is grouped by finding; the README quotes these numbers.
"""
from pathlib import Path

import pandas as pd

root = Path(__file__).resolve().parent.parent
d = pd.read_csv(root / "data" / "menu_clean.csv")
ORDER = ["McDonald's", "Taco Bell", "Wendy's", "Chipotle", "Panera", "Chili's", "Cheesecake Factory"]
TYPES = ["Fast Food", "Fast Casual", "Casual Dining"]
pd.set_option("display.width", 160)
pd.set_option("display.max_columns", 30)


def head(t):
    print("\n" + "=" * 8, t, "=" * 8)


# ------------------------------------------------------------ Finding 1: calories follow size, not density
head("Finding 1: size vs density (Q2)")
print("correlations: serving~calories %.2f | serving~density %.2f | density~calories %.2f" % (
    d.serving_g.corr(d.calories), d.serving_g.corr(d.cal_per_100g), d.cal_per_100g.corr(d.calories)))
hi = d[d.calories >= 1000]
print("all items: n=%d, median serving %.1f g, median density %.1f cal/100 g" % (len(d), d.serving_g.median(), d.cal_per_100g.median()))
print("items >= 1000 calories: n=%d, median serving %.1f g, median density %.1f, share >= 450 g: %d of %d (%.0f%%), Fast Food items: %d" % (
    len(hi), hi.serving_g.median(), hi.cal_per_100g.median(), (hi.serving_g >= 450).sum(), len(hi),
    100 * (hi.serving_g >= 450).mean(), (hi.type == "Fast Food").sum()))
t = d.groupby("type").agg(items=("item", "size"), median_serving=("serving_g", "median"), median_calories=("calories", "median"),
                          median_density=("cal_per_100g", "median"), share_over_1000=("calories", lambda s: (s >= 1000).mean())).loc[TYPES]
print(t.round(2))
print("calories ratio Casual Dining / Fast Food: %.1f | serving ratio: %.1f | density ratio: %.2f" % (
    t.loc["Casual Dining", "median_calories"] / t.loc["Fast Food", "median_calories"],
    t.loc["Casual Dining", "median_serving"] / t.loc["Fast Food", "median_serving"],
    t.loc["Casual Dining", "median_density"] / t.loc["Fast Food", "median_density"]))
dense = d[d.cal_per_100g >= 300]
print("items >= 300 cal/100 g: n=%d by type %s | median serving %.0f g" % (len(dense), dense.type.value_counts().to_dict(), dense.serving_g.median()))

# ------------------------------------------------------------ Finding 2: composition vs portion
head("Finding 2: composition vs portion (Q1)")


def shares(g):
    p, c, f = 4 * g.protein.sum(), 4 * g.carbs.sum(), 9 * g.fat.sum()
    tot = p + c + f
    return pd.Series({"protein_%": 100 * p / tot, "carbs_%": 100 * c / tot, "fat_%": 100 * f / tot,
                      "median_serving_g": g.serving_g.median(), "items": len(g)})


by_r = d.groupby("restaurant").apply(shares, include_groups=False).loc[ORDER]
by_t = d.groupby("type").apply(shares, include_groups=False).loc[TYPES]
print("share of calories (4 kcal/g protein and carbs, 9 kcal/g fat) by restaurant:\n", by_r.round(1))
print("by type:\n", by_t.round(1))
for col in ["protein_%", "carbs_%", "fat_%", "median_serving_g"]:
    print("%-17s type spread: %.1f to %.1f (range %.1f) | restaurant spread: %.1f to %.1f (range %.1f, ratio %.2f)" % (
        col, by_t[col].min(), by_t[col].max(), by_t[col].max() - by_t[col].min(),
        by_r[col].min(), by_r[col].max(), by_r[col].max() - by_r[col].min(), by_r[col].max() / by_r[col].min()))

# ------------------------------------------------------------ Finding 3: value
head("Finding 3: protein per dollar (Q3)")
g = d.groupby("restaurant").protein_per_dollar
v = pd.DataFrame({"median": g.median(), "min": g.min(), "max": g.max(), "range": g.max() - g.min()}).loc[ORDER]
print(v.round(2))
print("spread of restaurant medians: %.2f | median within-restaurant range: %.2f" % (v["median"].max() - v["median"].min(), v["range"].median()))
ss_within = sum(((x - x.mean()) ** 2).sum() for _, x in g)
ss_total = ((d.protein_per_dollar - d.protein_per_dollar.mean()) ** 2).sum()
print("share of variance in protein per dollar explained by restaurant: %.2f" % (1 - ss_within / ss_total))
print("correlations: price~serving %.2f | protein_per_dollar~serving %.2f | protein_per_dollar~price %.2f" % (
    d.price.corr(d.serving_g), d.protein_per_dollar.corr(d.serving_g), d.protein_per_dollar.corr(d.price)))
top = d[d.protein_per_dollar >= 5]
print("items >= 5 protein per dollar: %d, by restaurant %s" % (len(top), top.restaurant.value_counts().to_dict()))
print(d.sort_values("protein_per_dollar", ascending=False)[["item", "restaurant", "protein", "price", "serving_g", "protein_per_dollar"]].head(4).round(2))
cf = d[d.restaurant == "Cheesecake Factory"]
print("Cheesecake Factory best item %.2f (%s) vs medians of Wendy's %.2f and Chipotle %.2f" % (
    cf.protein_per_dollar.max(), cf.loc[cf.protein_per_dollar.idxmax(), "item"], g.median()["Wendy's"], g.median()["Chipotle"]))

# ------------------------------------------------------------ Finding 4: hidden sugar
head("Finding 4: hidden sugar (Q4)")
d["sugar_per_100g"] = d.sugar / d.serving_g * 100
sweet = d[d.group == "Sweet"]
non = d[d.group != "Sweet"]
print("desserts: n=%d, median sugar %.0f g, median sugar per 100 g %.1f" % (len(sweet), sweet.sugar.median(), sweet.sugar_per_100g.median()))
print(non.sort_values("sugar", ascending=False)[["item", "restaurant", "sugar", "serving_g", "sugar_per_100g"]].head(4).round(1))
shrimp = d[d.item == "Jamaican Black Pepper Shrimp"].iloc[0]
print("Jamaican Black Pepper Shrimp: %.0f g sugar, rank %d of %d items, more than %d of %d desserts" % (
    shrimp.sugar, (d.sugar > shrimp.sugar).sum() + 1, len(d), (sweet.sugar < shrimp.sugar).sum(), len(sweet)))
out = non[non.sugar > 21.5]
print("non-sweet items above 21.5 g (Assignment 2 outlier limit): %d | >= 450 g: %d | by restaurant %s" % (
    len(out), (out.serving_g >= 450).sum(), out.restaurant.value_counts().to_dict()))
print("non-sweet items >= 450 g: %d, of which above the limit: %d" % ((non.serving_g >= 450).sum(), (non[non.serving_g >= 450].sugar > 21.5).sum()))
cfn = non[non.restaurant == "Cheesecake Factory"]
print("Cheesecake Factory non-sweet items: %d, above the limit: %d" % (len(cfn), (cfn.sugar > 21.5).sum()))
print("Hotcakes: %.0f g, %.1f g per 100 g" % (d[d.item == "Hotcakes"].sugar.iloc[0], d[d.item == "Hotcakes"].sugar_per_100g.iloc[0]))

# ------------------------------------------------------------ Unresolved: type or restaurant?
head("Unresolved: restaurant type vs restaurant")
print("median calories per 100 g by restaurant, grouped by type:")
for ty in TYPES:
    print("  %-14s %s" % (ty, d[d.type == ty].groupby("restaurant").cal_per_100g.median().round(0).to_dict()))
print("median protein per dollar by restaurant, Fast Casual:", d[d.type == "Fast Casual"].groupby("restaurant").protein_per_dollar.median().round(2).to_dict())
print("items per restaurant:", d.restaurant.value_counts().loc[ORDER].to_dict())
