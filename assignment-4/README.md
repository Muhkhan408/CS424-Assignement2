# Assignment 4: Findings

**Menu Explorer**, a linked visual analytics interface for the 98 menu items from 7 restaurants we collected in Assignment 1.

## How to run it

**Option 1: live page (nothing to install or download).** Open https://muhkhan408.github.io/CS424-Assignement2/assignment-4/app/ in Chrome, Edge or Firefox.

**Option 2: run it locally.** The interface is a static web page with no dependencies to install. Do not open `app/index.html` from the GitHub file viewer or download that one file alone: it needs `style.css`, `app.js`, `data.js` and `lib/` beside it, and without them it shows as plain unstyled text.
1. On the [repository page](https://github.com/Muhkhan408/CS424-Assignement2) click **Code → Download ZIP** and unzip it (or run `git clone https://github.com/Muhkhan408/CS424-Assignement2.git`).
2. Open the folder `assignment-4/app/` and double-click `index.html` (or drag it into the browser).
3. If the browser blocks local files, run `python -m http.server 8000` inside `assignment-4/app` and open http://localhost:8000.


**Contents:** [Task 1](#task-1-final-visual-analytics-interface) · [Task 2](#task-2-investigating-the-data) · [Task 3](#task-3-evolution-of-the-project) · [Task 4](#task-4-development-process-and-individual-contributions) · [Extra credit](#extra-credit-interactive-clustering-of-size-and-density)

---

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

## Task 3: Evolution of the project

Earlier work: [A1 repo](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations) (write-up, `AllSketches.pdf`) and [A2/A3 repo](https://github.com/Muhkhan408/CS424-Assignement2). Artifacts are in `screenshots/evolution/`.

**A1** 98 items, 4 questions, 6 sketches + 2 refined → **A2** cleaned data, 3 plot directions, a linked Plotly view → **A3** study with 10 participants, Curio prototype → **A4** four linked views for all four questions.

### (a) Questions and data

Our first questions were rankings (which restaurant has the most protein or calories). With the full data we saw that rankings hide context, so we asked four questions about relationships and unexpected patterns, and sharpened each after exploring in A2:

| A1 question | After A2 exploration | A4 wording |
|---|---|---|
| Q1 How do calories, protein, sodium differ by type? | Totals track size (median calories 402/828/1,035 by type, per 100 g 245/187/207): separate *portion* from *composition* | Different food, or only different portions? |
| Q2 How does serving size relate to calories? | Focus on *density* | Large or dense? |
| Q3 How does price relate to protein? | Price mostly reflects size: use *protein per dollar* | Where is protein per dollar highest? |
| Q4 How is sugar distributed by category? | Averages hide items: look at *individual items* | Which non-sweet items reach dessert-level sugar? |

Sodium, dietary type and main ingredient are not used in the final interface. The 14 attributes did not change after the pilot; A2 added per-100 g columns, protein per dollar and six food groups, and corrected one value (Black Bean Burrito 50 → 380 calories, in `corrections_log.csv`). No data was added after A2.

| A1 data dictionary | Raw source (Panera) | A2: type vs restaurant | A2: sugar by group |
|---|---|---|---|
| ![](screenshots/evolution/a1_data_dictionary.png) | ![](screenshots/evolution/a1_raw_panera_source.png) | ![](screenshots/evolution/fig4_type_vs_restaurant.png) | ![](screenshots/evolution/fig6_sugar_by_group.png) |

The last two A2 plots moved Q1 to portion-vs-composition and Q4 to items.

### (b) Visualization design

| Idea | A1 sketch | What happened | Final view |
|---|---|---|---|
| Size vs calories | Sketch 2, Refined 1 (density guide lines) | Worked; guide lines separate size from density | Size vs density, plus brush and sliders |
| Sugar | Sketch 3 heatmap, Refined 2 matrix | **Failed on real data**: empty cells, cells with 1 to 3 items, and the Sweet row (25 to 75 g) takes the whole color scale. Replaced by item dots, then ranked bars | Hidden sugar: top 12 items |
| Price vs protein | Sketch 4 | Replaced by protein per dollar | Value view |
| Composition | Sketch 6 (average bars), Sketch 5 (radar) | Averages hid the portion effect; radar never built | Composition view |
| Distributions | Sketch 1 | Exploration only | not used |

| A1 Sketch 3: heatmap | A1 Refined 1 | A1 Refined 2 |
|---|---|---|
| ![](screenshots/evolution/a1_sketch3_heatmap.png) | ![](screenshots/evolution/a1_refined1_density_lines.png) | ![](screenshots/evolution/a1_refined2_sugar_matrix.png) |

Other sketches: [1](screenshots/evolution/a1_sketch1_strip.png), [2](screenshots/evolution/a1_sketch2_size_calories.png), [4](screenshots/evolution/a1_sketch4_price_protein.png), [6](screenshots/evolution/a1_sketch6_small_multiples.png). The sugar view changed three times in A2:

| Heatmap (abandoned) | Item dots | Ranked bars | Marks link views | A2 end state |
|---|---|---|---|---|
| ![](screenshots/evolution/fig9_directionC_heatmap_attempt.png) | ![](screenshots/evolution/fig10_directionC_sugar_items.png) | ![](screenshots/evolution/fig13_iteration1_ranked.png) | ![](screenshots/evolution/fig14_iteration2_marked.png) | ![](screenshots/evolution/fig15_current_design.png) |

The A2 end state linked only two questions. A4 links all four through one selection (brush, pins, presets, sliders). We moved from a Plotly notebook to a standalone Vega-Lite page so it runs without Jupyter and supports brush, pins and sliders together.

### (c) Evaluation: what A3 taught us

A3 compared static small multiples with an interactive version (10 participants, 2 tasks, [report](../assignment3/report.md)): 16/20 correct (80%) static vs 20/20 (100%) interactive, mean time 36.4 s vs 33.4 s, identical medians (30.5 s). We claim no time benefit and no significance.

| A3 static | A3 interactive | A3 accuracy |
|---|---|---|
| ![](screenshots/evolution/a3_static.png) | ![](screenshots/evolution/a3_interactive.png) | ![](screenshots/evolution/a3_accuracy.png) |

| What A3 showed | Change in the final interface |
|---|---|
| P01, P04 struggled with axis numbers only on outer panels | Numbered axes on every chart |
| P07 needed 75 s to learn the controls | "How to use" line, hints, labelled buttons, status line |
| All 4 errors were on one static question (two thresholds) | Threshold sliders and per-restaurant counts (untested) |
| Our density-line task was too hard to explain, so we dropped it | Guide lines kept, plus median density in numbers |

Before/after images are in Task 1. We ran no A4 study, so these changes address observed problems but are unconfirmed. The Curio prototype taught us that selection must be a real interaction edge; the final interface keeps all selection in one shared `state` object.

### (d) Findings: assumptions and new questions

| We assumed | The data showed |
|---|---|
| Rankings answer "who has the most?" | Totals follow size: Casual Dining items have 2.6× the calories of Fast Food because they are 2.3× larger (F1) |
| Fast Food is the unhealthy type | Densest type (245 cal per 100 g), but 2% of its items exceed 1,000 calories vs 60% in Casual Dining (F1) |
| Types differ in what the food is made of | 14 to 19% of calories from protein everywhere; servings differ 2.9× (F2) |
| Some restaurants are best value | Restaurant explains 16% of protein-per-dollar variance (F3) |
| Sugar problems are desserts | Two Cheesecake Factory entrees beat the median dessert in total sugar but not per 100 g, 10.5 vs 27.5 g (F4) |

| F1 | F2 | F3 | F4 | Open question |
|---|---|---|---|---|
| ![](screenshots/task2/f1_calories_at_least_1000.png) | ![](screenshots/task2/f2_composition.png) | ![](screenshots/task2/f3_value_and_pins.png) | ![](screenshots/task2/f4_sugar_and_pins.png) | ![](screenshots/task2/unresolved_fast_casual.png) |

**New questions:** Is type a real driver or just our restaurants (needs at least five per type)? Where does the sugar in large entrees come from (we have totals only)? Does protein per dollar still stand out once calories are considered? Do results hold with full menus and prices from several locations?

**How our approach changed:** from ranking to explaining; from averages to individual items; from sketches made before seeing the data to designs shaped by it; from "is interaction better?" to "can people find and use it?"; from one view per question to linked views.

---

## Task 4: Development process and individual contributions

### Challenge 1: Linking the brush to the other charts

**Problem.** Dragging a box on the size chart must update all four views. Our first version called `update()` from the `brush` signal listener; Vega failed with a "Dataflow already running" error and the charts stopped updating.
**Why hard.** The listener fires *inside* the dataflow run the drag started, and we pushed data into the same view then. The error does not name the cause and depended on drag speed.
**Attempts.** Re-embedding every chart per brush change flickered and lost the box; a synchronous `view.run()` gave the same error. What worked: the listener only stores the box in the shared `state`, and the redraw is deferred.

```js
function brushListener(_n, value) {
  const bx = value && value.serving_g, by = value && value.calories;
  const valid = bx && by && bx[1] > bx[0] && by[1] > by[0];
  state.brush = valid ? { x: bx.slice(), y: by.slice() } : null;
  setTimeout(update, 0);   // leave the brush's own dataflow run before redrawing the charts
}
// update(): view.change(name, vega.changeset().remove(vega.truthy).insert(rows)); view.runAsync();
```

**Evidence and limits.** Code: `app/app.js` (`brushListener`, `update`). We did not save a screenshot of the original error, and the old version does not fail reliably when replayed in headless Chromium, so we cannot show it. Clearing the brush still rebuilds the size chart (`clearBrush`); we found no reliable way to reset the box in place. **Learned:** never change a view from its own signal listener; derive every chart from one `state` and redraw after the run.

### Challenge 2: The brush box swallowed clicks, so items inside it could not be pinned

**Problem.** Clicking a dot pins it, but after drawing a brush, clicks on dots inside the box did nothing.
**Why hard.** The brush rectangle sits above the dots and receives the click, so Vega never reports the dot underneath, and these are the items users want to pin.
**Attempts.** Moving the dot layer above the brush broke dragging; disabling the brush on click lost the selection. Fix: with no dot hit and a brush present, convert the pointer to chart coordinates and pin the nearest visible dot within 10 px.

```js
view.addEventListener("click", function (evt, item) {
  if (item && item.datum && item.datum.id !== undefined) return;   // a dot was hit directly
  if (!state.brush) return;
  const o = view.origin(), sx = view.scale("x"), sy = view.scale("y");
  const px = evt.offsetX - o[0], py = evt.offsetY - o[1];
  let best = null, bd = 10;
  window.MENU.forEach(d => {
    if (!isActive(d) || !inBrush(d)) return;
    const dist = Math.hypot(sx(d.serving_g) - px, sy(d.calories) - py);
    if (dist < bd) { bd = dist; best = d; }
  });
  if (best) togglePin(best.id);
});
```

**Evidence.** The same brush and click on the version without the handler (left, no pin) and the final version (right, pinned):

![Click inside the brush, before and after](screenshots/evolution/t4_click_before_after.png)

**Limits.** The 10 px radius is our choice; where dots overlap, the nearest is pinned. **Learned:** a declarative chart hides layering details; reading the scales fixed it, and selecting and pinning need separate paths.

**Other issues.** The pinned table clipped the card (nine columns): shorter headers, smaller padding, wider column (`style.css`). In Curio (A3 extra credit) the brush linked nothing because the edge was a data edge; it needed an interaction edge between `in`/`out` handles (`assignment3/curio/menu_density_explorer.json`).

### Individual contributions

**How we worked.** We built every part of this project together, in person, mostly at our apartment, on mostly one computer, and then pushed the files to GitHub. Working side by side meant that each assignment was divided by *focus* (who led which piece), while ideas, decisions and testing were shared. We checked each other's work as we went, so both of us can explain every part of the project. We consider our contributions equal. This still meets the assignment's criteria: it asks that contributions be visible through commits **and supporting documentation**, so for each assignment we give the division of work below and point to the files and commits that show it. Because we worked at one computer, the commit history shows who *pushed* files, which is not always who led the work; the table and the write-ups record the latter. We also describe our process in the [Assignment 1 write-up](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/blob/main/Writeup.docx.pdf) (Task 7, Collaboration).

| Assignment | Muhammad Asjad Khan | Omais Ahmed | Supporting evidence |
|---|---|---|---|
| **A1** Data and sketches | Collected the data for his half of the seven restaurants (searching online and visiting restaurants); drew half of the sketches | Collected the data for his half of the restaurants; drew half of the sketches | A1 commits [`8809b38`](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/commit/8809b38), [`7c25381`](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/commit/7c25381) (Muhkhan408) and [`ba08107`](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/commit/ba08107), [`fea2a28`](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/commit/fea2a28) (Omais); `ArtifactExampleRawData/`, `AllSketches.pdf`, A1 write-up Task 7 |
| **A2** Data and plots | Explored the data (exploratory data analysis); added the interaction and the linked views | Cleaned the data (missing values) and aggregated it; implemented the visual alternatives | `Assignment_2.ipynb` (A2 history), `writeup.md`, `corrections_log.csv`, `menu_clean.csv` |
| **A3** Evaluation | Built the interactive version and wrote its question; analysed completion time | Built the static version and wrote its question; produced summary statistics and the task-accuracy visualization | `assignment3/report.md`, `assignment3/notebooks/`, `assignment3/results_figures/`, `assignment3/visualizations/` |
| **A3** Study sessions | Ran the evaluation with participants at school, together | Ran the evaluation with participants at school, together | A3 report (procedure and participants) |
| **A4** Final interface, findings, report | Built together at the apartment; pushed the files listed below | Built together at the apartment; pushed the files listed below | Commits below; `assignment-4/` |

Assignments 2 and 3 were pushed from one account (Muhkhan408), since that is where we worked, so the commits for those assignments carry one name; the division of work above is documented in the write-ups and files listed.

**Assignment 4 commits** (the work was done together at the apartment; each row shows who pushed which files):

| Pushed by | Files | Commits |
|---|---|---|
| Omais Ahmed | `menu_clean.csv` (data) | [`55d2f31`](https://github.com/Muhkhan408/CS424-Assignement2/commit/55d2f31) |
| Omais Ahmed | `app/app.js` (interface code) | [`ebadc4e`](https://github.com/Muhkhan408/CS424-Assignement2/commit/ebadc4e) |
| Omais Ahmed | `scripts/build_data.py`, `scripts/reproduce_findings.py` | [`c13ca03`](https://github.com/Muhkhan408/CS424-Assignement2/commit/c13ca03) |
| Omais Ahmed | 20 evolution images and 6 Task 2 evidence images | [`355b0e1`](https://github.com/Muhkhan408/CS424-Assignement2/commit/355b0e1), [`5be594e`](https://github.com/Muhkhan408/CS424-Assignement2/commit/5be594e) |
| Omais Ahmed | README: project details and run instructions, Task 3 (evolution), extra credit (clustering) | [`d3fcc91`](https://github.com/Muhkhan408/CS424-Assignement2/commit/d3fcc91), [`000efe1`](https://github.com/Muhkhan408/CS424-Assignement2/commit/000efe1), [`66dbe6a`](https://github.com/Muhkhan408/CS424-Assignement2/commit/66dbe6a) |
| Muhammad Asjad Khan | `app/index.html`, `app/style.css`, `app/data.js`, `requirements.txt` | [`aec2527`](https://github.com/Muhkhan408/CS424-Assignement2/commit/aec2527), [`09d3bbb`](https://github.com/Muhkhan408/CS424-Assignement2/commit/09d3bbb), [`c08a6e5`](https://github.com/Muhkhan408/CS424-Assignement2/commit/c08a6e5) |
| Muhammad Asjad Khan | `scripts/findings.py`, `scripts/extra_credit.py` | [`029e78d`](https://github.com/Muhkhan408/CS424-Assignement2/commit/029e78d) |
| Muhammad Asjad Khan | before/after and extra-credit screenshots | [`d6e9c63`](https://github.com/Muhkhan408/CS424-Assignement2/commit/d6e9c63) |
| Muhammad Asjad Khan | README: Tasks 1 and 2 and later edits | [`fadc4c8`](https://github.com/Muhkhan408/CS424-Assignement2/commit/fadc4c8), [`0809665`](https://github.com/Muhkhan408/CS424-Assignement2/commit/0809665), [`f694127`](https://github.com/Muhkhan408/CS424-Assignement2/commit/f694127), [`2734415`](https://github.com/Muhkhan408/CS424-Assignement2/commit/2734415) |
| Muhammad Asjad Khan | Final reorganisation into `assignment-4/` | [`d04b393`](https://github.com/Muhkhan408/CS424-Assignement2/commit/d04b393) |

On Dec 3 we reorganised the folder: we deleted the first `Assignment4/` upload and re-uploaded everything as `assignment-4/`, because the interface did not open correctly from the first upload. The commits above, from the first upload, remain in the history; the final folder therefore shows one uploader in its file history. Full lists: [commit history of the A2 to A4 repository](https://github.com/Muhkhan408/CS424-Assignement2/commits/main) and [Assignment 1 repository](https://github.com/Muhkhan408/CS424---Assignment-1-Collecting-data-and-sketching-visualizations/commits/main).

![GitHub contributors page for the A2 to A4 repository: Muhkhan408 38 commits, CodeOA 27 commits](https://github.com/Muhkhan408/CS424-Assignement2/blob/main/assignment-4/screenshots/commitHistory.JPG)

*GitHub's contributors page for the A2 to A4 repository (CodeOA is Omais Ahmed's account). Commit counts count uploads, which for us reflects who pushed files at the shared computer, not how much work each person did.*


---

## Extra credit: interactive clustering of size and density

**What it adds.** An "Analytics" group in the filter panel: **k-means** with an adjustable **k (2 to 6)**, which creates groups from the data instead of the groups we defined (type, restaurant).

**Link to our questions.** It extends Q2. Features are the two quantities behind Q2, serving size and calories per 100 g, each standardised. Sugar, protein, price and type are **not** used, so we can ask whether size-and-density groups also say something about Q3, Q4 and restaurant type.

**Integration** (`app/app.js`: `kmeansOnce`, `silhouette`, `clusterModel`, `renderClusters`)
- Clusters use the items that pass the filters, so presets, checkboxes and sliders change them.
- All charts recolor by cluster; crosses label each cluster's mean on the size chart; a table lists size, medians and type mix. Clicking a row selects that cluster in every view (combinable with a brush).
- **Verifying the output:** the table shows contents, tooltips show each dot's cluster, and a **silhouette score** is shown for every k (below about 0.25 means no clear structure, Kaufman and Rousseeuw's rule of thumb). Start is k-means++ with 60 restarts and a fixed seed, so the same filters always give the same clusters; clusters are numbered by mean serving.
- `scripts/extra_credit.py` checks the interface against scikit-learn: same partitions and silhouette scores for k = 2 to 5; at k = 6 the two find slightly different solutions (2 items differ, silhouette 0.42 for both).

![All items, k = 3](screenshots/extra/clusters_k3.png)

### Example: size and density alone separate the desserts

*Question.* Grouping items only by size and density, what groups appear, and do they match Q4 (hidden sugar) and restaurant type? *Process.* k = 3 (highest silhouette, 0.51; k = 2 is 0.50, k = 4 is 0.45), desserts shown in the sugar chart, each cluster row clicked.

| Cluster | Items | Median serving | Median cal / 100 g | Median calories | Median sugar | Types (FF / FC / CD) |
|---|---|---|---|---|---|---|
| C1 small, dense | 9 | 180 g | 486 | 720 | **50 g** | 2 / 2 / 5 |
| C2 small to medium, light | 51 | 190 g | 252 | 470 | 5 g | 37 / 8 / 6 |
| C3 large | 38 | 575 g | 173 | 985 | 10.5 g | 3 / 16 / 19 |

- **C1 is almost all desserts:** 8 of 9 (Brownie, Cookie, Molten Chocolate Cake, Cheesecake, Tiramisu, ...); the ninth is the corrected Black Bean Burrito. Cluster explains **36% of the variance in sugar**, more than for calories (26%) or protein per dollar (16%), although sugar was not used. Here, high density mostly goes with desserts.
- **C3 is the large-portion group:** 19 of the 29 items of 1,000+ calories (C1 has 4, C2 has 6), as in Finding 1. The two Cheesecake Factory sugar outliers of Finding 4 are in C3, not C1: large, not dense, matching their low sugar per 100 g.
- **Clusters are not types:** C2 holds 37 of 42 Fast Food items but also 8 Fast Casual and 6 Casual Dining; C3 has 3 Fast Food items (e.g. the Wendy's Frosty). This supports the unresolved question in Task 2.

![Cluster C1 selected, desserts shown in the sugar chart](screenshots/extra/cluster_c1_selected.png)

### Limitations

- Two standardised features; serving size is right-skewed, so large items have strong influence. Other features would give other groups.
- k-means assumes round, similar-sized groups and always returns k clusters. A silhouette of 0.51 is moderate and k = 2, 3, 5 are close (0.50, 0.51, 0.47), so k = 3 is reasonable, not unique. Small clusters (C1 has 9 items) change when one item moves.
- Filters change the clusters, so a cluster number is not comparable across filter settings.
- Description, not prediction: we named the clusters after reading the table, and "8 of 9 are desserts" is an observation on 98 items from 7 restaurants. No held-out validation; we only checked the implementation against scikit-learn.
