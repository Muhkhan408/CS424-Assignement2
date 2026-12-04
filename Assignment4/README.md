# Assignment 4: Findings

**Menu Explorer**, a linked visual analytics interface for the 98 menu items from 7 restaurants we collected in Assignment 1. Open [`app/index.html`](app/index.html) in a browser to use it ([Run it](#run-it)).

## Task 1: Final visual analytics interface

![Menu Explorer](screenshots/final_1_overview.png)

One page answers our four Assignment 2 questions together, so a pattern in one view can be checked in the others.

| View | Question | Encoding |
|---|---|---|
| **Size vs density** | Q2: are items high in calories because they are large or because they are dense? | Serving size (x), calories (y); color = restaurant type, shape = restaurant; dotted lines mark 100 to 400 cal per 100 g |
| **Value** | Q3: where is protein per dollar highest? | One dot per item, one row per restaurant; black tick = median of the items in view |
| **Hidden sugar** | Q4: which non-sweet items reach dessert-level sugar? | The 12 items with the most sugar; dashed line = median dessert (46 g) |
| **Composition** | Q1: do restaurants differ in what their food is made of, or only in how much they serve? | Share of calories from protein, carbs, fat (stacked to 100%); median serving at the right |

A **summary** table (medians and items per restaurant) and a **pinned items** table (side-by-side comparison) complete the page.

| Requirement | What we built |
|---|---|
| Multiple, complementary visualizations | The four charts above, each for a different question, plus two tables |
| Coordinated interaction | The **brush** on the size chart switches the other views, the summary and the status line to that selection; filters change every view; a **pinned** item is outlined in every chart |
| At least two analytical interactions | Filtering (restaurants, type presets, vegetarian only, three threshold sliders); brushing; hover details (nine fields); pin up to 6 items to compare |
| New beyond Assignment 3 | A3 had one scatterplot with filtering, zoom, pan and hover. Now: three more linked views (composition uses a new measure, share of calories by macronutrient), linked brushing, live summary, pin-and-compare, threshold sliders with guide lines |
| Integrated interface | One shared state drives all views; filtered-out items fade instead of disappearing; color and shape mean the same in every chart |

**Design decisions.** Filtered items fade so a restaurant is never judged from a few dots on an empty chart. The sugar chart leaves desserts out by default (a checkbox restores them) because they take the whole scale; the median dessert stays as a reference. Composition uses share of calories (4 per gram of protein or carbs, 9 per gram of fat), so it is comparable whatever the portion; portion is shown separately as the median serving. We did not carry over zoom and pan from A3; the brush and fading handle the dense lower-left of the size chart, though overlap remains there.

### Evaluation-driven refinements

Four changes come from the A3 study ([report](../assignment3/report.md)). We did not run another study, so we have not confirmed they fix the problems.

| # | What A3 showed | Change | Before | After |
|---|---|---|---|---|
| 1 | P01 and P04 struggled with the static small multiples, where axis numbers appear only on the outer panels (69 s and 50 s, both correct) | One panel per chart, numbered axes on both sides, gridlines | ![](screenshots/before_a3_static.png) | ![](screenshots/final_1_overview.png) |
| 2 | P07 struggled to work out the controls (slowest question, 75 s); they were described only in small text | "How to use" line, hint under every chart, labelled buttons, status line | ![](screenshots/before_a3_interactive.png) | ![](screenshots/final_2_brush_and_pin.png) |
| 3 | All four errors were on one static question (T2-A: more items over 400 g and 1,000 calories). Cause unknown; we suspect reading two thresholds across panels | Two sliders draw red dashed lines; the summary counts items per restaurant. 400 g and 1,000 cal gives Cheesecake Factory 7, Panera 1, the T2-A answer | (A3 static) | ![](screenshots/final_3_thresholds.png) |
| 4 | Our proposal: avoid building common comparisons by hand | Preset buttons for the three types and All | (none) | Filters panel |

### Install and run

**The interface needs no installation and no Curio.** Everything, including the charting libraries, is in `app/`. We did not use Curio, so there is no dataflow to reproduce.

1. Open `assignment-4/app/index.html` in Chrome, Edge or Firefox (double-click, or drag it into the browser). No server or internet access is needed.
2. If a browser blocks local files, run `python -m http.server 8000` inside `assignment-4/app` and open http://localhost:8000.

Libraries (already in `app/lib/`): Vega 5.30.0, Vega-Lite 5.23.0, Vega-Embed 6.29.0. We tested only in Chromium.

**Reproducing the data and analysis (optional; Python 3.10+).** From `assignment-4/`:

```
pip install -r requirements.txt
python scripts/build_data.py            # data/menu_clean.csv -> app/data.js (pandas)
python scripts/findings.py              # prints every number quoted in Task 2 (pandas)
python scripts/extra_credit.py          # k-means check against scikit-learn; also needs Playwright for the screenshots
python scripts/reproduce_findings.py    # replays the Task 2 steps in the interface, checks the numbers, saves screenshots
playwright install chromium             # once, only for the two scripts that drive the interface
```

`findings.py`, `build_data.py` and the first half of `extra_credit.py` need only pandas (and scikit-learn); `extra_credit.py` stops with a message if Playwright is missing after printing its numbers; `reproduce_findings.py` requires it. The raw collection files are in the [Assignment 1 repo](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations); `data/menu_clean.csv` is the cleaned file from Assignment 2.

```
assignment-4/
  README.md   requirements.txt   app/ (index.html, app.js, style.css, data.js, lib/)   data/menu_clean.csv
  scripts/  build_data.py (CSV -> data.js) · findings.py (recomputes Task 2 numbers, pandas)
            reproduce_findings.py (replays Task 2 in the interface, checks numbers, screenshots; playwright)
            extra_credit.py (checks k-means vs scikit-learn, screenshots; scikit-learn, playwright)
  screenshots/  before/after images; task2/, evolution/, extra/
```

---
