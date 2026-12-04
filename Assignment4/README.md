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
## Task 2: Investigating the data

Numbers were read from the interface and recomputed by [`scripts/findings.py`](scripts/findings.py); [`scripts/reproduce_findings.py`](scripts/reproduce_findings.py) replays the steps and saves the screenshots in `screenshots/task2/`. Types combine only two or three restaurants each, so type results describe *these* restaurants.

### Finding 1: Calories follow portion size, not density (Q2)

**Question.** Are high-calorie items high because they are dense or because they are large? Is Fast Food the densest type?
**Process.** Read density from the dotted lines; set *Calories of at least* to 1,000 and read the Summary (29 items); compared the *Fast Food* and *Casual Dining* presets.
**Finding.** Items with 1,000+ calories are big, not dense: median serving 550 g vs 261 g for all items, median density 228 cal per 100 g, the same as all 98 items. 19 of the 29 weigh 450 g or more; only one is Fast Food. Serving size and calories correlate at r = 0.77, size and density at r = -0.39, density and calories at r = 0.18. Fast Food is the *densest* type but its items have far fewer calories because they are much smaller.

| Type (items) | Median serving | Median calories | Median cal per 100 g | Items of 1,000+ cal |
|---|---|---|---|---|
| Fast Food (42) | 175 g | 402 | 245 | 2% |
| Fast Casual (26) | 500 g | 828 | 187 | 38% |
| Casual Dining (30) | 400 g | 1,035 | 208 | 60% |

![Items with at least 1,000 calories](screenshots/task2/f1_calories_at_least_1000.png)
![Fast Food (left) and Casual Dining (right)](screenshots/task2/f1_fast_food_vs_casual_dining.png)

**Interpretation and limits.** A Casual Dining item has 2.6× the calories of a Fast Food one because it is 2.3× larger (400 g vs 175 g), although 15% less dense. Dense items (300+ cal per 100 g) exist in every type (5 FF, 5 FC, 9 CD), so density is not a type trait. Serving sizes are as listed (people share plates); only one Fast Food item reaches 1,000 calories.

### Finding 2: Restaurants differ far more in how much they serve than in what the food is made of (Q1)

**Question.** Do types differ in what their food is made of, or only in how much they serve?
**Process.** Read the Composition view for all seven restaurants (bars = share of calories, right number = median serving), then each type via the presets. Type shares pool all items of a type (`findings.py`).
**Finding.** Every restaurant gets 41% to 52% of calories from fat, 32% to 44% from carbs, 14% to 19% from protein. Types differ by only 0.9 points (protein), 5.0 (carbs), 5.5 (fat), while median servings differ 2.9× between types (175 to 500 g) and 4.0× between restaurants (156 to 620 g). The differences that exist split restaurants into two groups that ignore type: Chipotle, McDonald's, Taco Bell (41% to 44% fat, 41% to 44% carbs) vs Cheesecake Factory, Panera, Chili's, Wendy's (49% to 52% fat, 32% to 34% carbs).

![Composition view, all restaurants](screenshots/task2/f2_composition.png)

**Interpretation and limits.** Types differ mostly in how much they serve, with a modest, restaurant-specific fat difference; type is a poor predictor of composition. Shares use listed grams (4/4/9 kcal), ignoring fiber, alcohol and rounding, and pooled shares weigh large items more.

### Finding 3: Protein per dollar depends on the item far more than on the restaurant (Q3)

**Question.** Is the best protein value a property of the restaurant or of the item?
**Process.** Compared the median ticks across restaurants with the spread of dots in each row; pinned the best-value item of several restaurants and the best Cheesecake Factory item in the Pinned table.
**Finding.** Restaurant medians run from 1.3 (Cheesecake Factory) to 3.8 (Chipotle), a gap of 2.4 g per dollar, but a typical restaurant's own items span 4.3, and the restaurant explains only 16% of the variance. Nine items reach 5+ g per dollar, in five of seven restaurants (Wendy's 4, Chipotle 2, McDonald's, Panera, Taco Bell 1 each). The two best are opposites: Wendy's Crispy Chicken Sandwich (20 g for $2.67, 160 g) and Panera's Caesar Salad with Chicken (86 g for $11.49, 1,640 calories), both 7.5. Cheesecake Factory is the one clear restaurant effect: its best item (Fish & Chips, 3.2) is below the *median* of Wendy's (3.5) and Chipotle (3.8). Price follows size (r = 0.70); protein per dollar barely does (r = 0.22).

![Value view and pinned items](screenshots/task2/f3_value_and_pins.png)

**Interpretation and limits.** Choose the item, not the restaurant (Cheesecake Factory excepted). High value is not healthy: the Caesar Salad ties for first at 1,640 calories. Prices are one location and time; each restaurant has only 12 to 15 items; Wendy's range starts at 0 (one item has no protein).

### Finding 4: Sugar in non-sweet items sits in a few very large entrees, mostly at Cheesecake Factory (Q4)

**Question.** Which non-sweet items have dessert-level sugar, and is it because they are sweet or big?
**Process.** In the Sugar view (desserts left out, line at the median dessert, 46 g) we pinned the top bars and the Hotcakes and read serving, sugar and sugar per 100 g. The median dessert's 27.5 g per 100 g comes from `findings.py`.
**Finding.** Two Cheesecake Factory entrees exceed the median dessert: Jamaican Black Pepper Shrimp (70 g, third highest of all 98 items, more than 13 of 15 desserts) and Chinese Chicken Salad (63 g). They are not sweet per bite: at 665 g and 600 g they hold 10.5 g per 100 g vs 27.5 g for the median dessert. The Hotcakes (45 g) are the sweetest per bite of the eight non-sweet items above the 21.5 g limit from A2 (18.0 g per 100 g). Five of those eight are Cheesecake Factory's (5 of its 12 non-sweet items). Seven of the eight weigh 450 g or more, but only 7 of the 30 non-sweet items that large exceed the limit, so size alone does not explain them.

![Sugar view and pinned items](screenshots/task2/f4_sugar_and_pins.png)

**Interpretation and limits.** Ordering the shrimp gives more sugar than most desserts without tasting like dessert; per item (what is eaten) and per 100 g give different answers. We have totals only, no ingredients, so we cannot say where the sugar comes from. 15 desserts, 83 other items.

### Unresolved: is restaurant type a real driver, or only the restaurants we picked?

**Process.** Clicked the *Fast Casual* preset and read the per-restaurant Summary and Value view. The two Fast Casual restaurants disagree more than the types do: median cal per 100 g is 172 (Chipotle) vs 283 (Panera), a gap of 111, whereas the type medians are 245, 187, 208; median protein per dollar is 3.8 vs 2.4. Fast Food (220 to 248) and Casual Dining (200 to 228) are more consistent, but with two or three restaurants per type a type effect cannot be separated from a restaurant effect. It would need at least five restaurants per type, complete menus and prices from several locations.

![Fast Casual: Chipotle and Panera](screenshots/task2/unresolved_fast_casual.png)

---


