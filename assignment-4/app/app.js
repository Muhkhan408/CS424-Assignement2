/* Menu Explorer: linked views for the menu dataset (Assignment 4).
 *
 * One state object drives everything. Each change goes through update(), which recomputes
 * which items are "active" (pass the filters), which are "brushed" (inside the box drawn on the
 * size chart) and which are pinned, and pushes the result into every chart and table.
 */
(function () {
  "use strict";

  // ---------------------------------------------------------------- constants
  const ORDER = ["McDonald's", "Taco Bell", "Wendy's", "Chipotle", "Panera", "Chili's", "Cheesecake Factory"];
  const TYPES = ["Fast Food", "Fast Casual", "Casual Dining"];
  const TYPE_COLOR = { "Fast Food": "#d95f02", "Fast Casual": "#1b9e77", "Casual Dining": "#7570b3" };
  const SHAPE = { "McDonald's": "circle", "Taco Bell": "square", "Wendy's": "diamond", "Chipotle": "circle",
                  "Panera": "square", "Chili's": "circle", "Cheesecake Factory": "square" };
  const GLYPH = { circle: "●", square: "■", diamond: "◆" };
  const TYPE_OF = {};
  window.MENU.forEach(d => { TYPE_OF[d.restaurant] = d.type; });
  const MAX_PINS = 6;
  const X_MAX = 720, Y_MAX = 2000;
  const MEDIAN_DESSERT = median(window.MENU.filter(d => d.group === "Sweet").map(d => d.sugar));
  const CLUSTER_COLORS = ["#4e79a7", "#e15759", "#59a14f", "#edc948", "#b07aa1", "#9c755f"];
  const TYPE_SHORT = { "Fast Food": "FF", "Fast Casual": "FC", "Casual Dining": "CD" };
  const MACRO_COLOR = { Protein: "#3b6ea5", Carbs: "#e0b13a", Fat: "#8c8c8c" };

  const state = {
    restaurants: new Set(ORDER),
    diet: "all",
    minServing: 0, minCal: 0, minDens: 0,
    showLines: true, hideSweet: true,
    brush: null,          // {x:[a,b], y:[c,d]} in data units, or null
    cluster: false, k: 3, clusterSel: null,   // extra credit: k-means on size and density
    pinned: []            // item ids
  };

  // ---------------------------------------------------------------- helpers
  function median(a) {
    if (!a.length) return null;
    const s = a.slice().sort((x, y) => x - y), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  const fmt = (v, d = 0) => v == null ? "–" : Number(v).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: d });
  const jitter = id => (((id * 9301 + 49297) % 233280) / 233280 - 0.5) * 0.55;
  const isActive = d =>
    state.restaurants.has(d.restaurant) &&
    (state.diet === "all" || d.diet === state.diet) &&
    d.serving_g >= state.minServing && d.calories >= state.minCal && d.cal_per_100g >= state.minDens;
  const inBrush = d => state.brush &&
    d.serving_g >= state.brush.x[0] && d.serving_g <= state.brush.x[1] &&
    d.calories >= state.brush.y[0] && d.calories <= state.brush.y[1];

  // ---------------------------------------------------------------- k-means (extra credit)
  // Groups the items that pass the filters by two features, serving size and calories per 100 g (the two
  // quantities behind question Q2), each standardised to mean 0 and SD 1 so that neither dominates.
  // k-means++ start, 60 restarts with a fixed seed (so the same filters always give the same clusters),
  // keep the run with the lowest within-cluster sum of squares. Clusters are numbered by mean serving size.
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const dist2 = (a, b) => (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]);

  function kmeansOnce(P, k, rand) {
    const n = P.length, C = [P[Math.floor(rand() * n)].slice()];
    while (C.length < k) {                                   // k-means++: far-away points are more likely centres
      const w = P.map(p => Math.min(...C.map(c => dist2(p, c)))), tot = w.reduce((a, b) => a + b, 0);
      let r = rand() * tot, i = 0;
      while (i < n - 1 && (r -= w[i]) > 0) i++;
      C.push(P[i].slice());
    }
    let lab = new Array(n).fill(-1);
    for (let it = 0; it < 100; it++) {
      let changed = false;
      P.forEach((p, i) => {
        let b = 0, bd = Infinity;
        C.forEach((c, j) => { const d = dist2(p, c); if (d < bd) { bd = d; b = j; } });
        if (lab[i] !== b) { lab[i] = b; changed = true; }
      });
      for (let j = 0; j < k; j++) {
        const m = P.filter((_, i) => lab[i] === j);
        if (m.length) C[j] = [m.reduce((t, p) => t + p[0], 0) / m.length, m.reduce((t, p) => t + p[1], 0) / m.length];
      }
      if (!changed) break;
    }
    return { lab, inertia: P.reduce((t, p, i) => t + dist2(p, C[lab[i]]), 0) };
  }

  function silhouette(P, lab, k) {
    let tot = 0;
    P.forEach((p, i) => {
      const sum = new Array(k).fill(0), cnt = new Array(k).fill(0);
      P.forEach((q, j) => { if (i !== j) { sum[lab[j]] += Math.sqrt(dist2(p, q)); cnt[lab[j]]++; } });
      if (!cnt[lab[i]]) return;                              // a one-item cluster scores 0
      const a = sum[lab[i]] / cnt[lab[i]];
      let b = Infinity;
      for (let j = 0; j < k; j++) if (j !== lab[i] && cnt[j]) b = Math.min(b, sum[j] / cnt[j]);
      tot += (b - a) / Math.max(a, b);
    });
    return tot / P.length;
  }

  const clusterCache = new Map();
  function clusterModel() {
    const items = window.MENU.filter(isActive);
    const key = items.map(d => d.id).join(",");
    if (!clusterCache.has(key)) {
      const out = { items, byK: {} };
      if (items.length >= 8) {
        const mx = items.reduce((t, d) => t + d.serving_g, 0) / items.length, md = items.reduce((t, d) => t + d.cal_per_100g, 0) / items.length;
        const sx = Math.sqrt(items.reduce((t, d) => t + (d.serving_g - mx) ** 2, 0) / items.length) || 1;
        const sd = Math.sqrt(items.reduce((t, d) => t + (d.cal_per_100g - md) ** 2, 0) / items.length) || 1;
        const P = items.map(d => [(d.serving_g - mx) / sx, (d.cal_per_100g - md) / sd]);
        for (let k = 2; k <= Math.min(6, items.length - 1); k++) {
          const rand = rng(1234 + k); let best = null;
          for (let r = 0; r < 60; r++) { const m = kmeansOnce(P, k, rand); if (!best || m.inertia < best.inertia) best = m; }
          const order = [...Array(k).keys()].map(j => {       // number clusters by mean serving size
            const m = items.filter((_, i) => best.lab[i] === j); return { j, s: m.length ? m.reduce((t, d) => t + d.serving_g, 0) / m.length : 1e9 };
          }).sort((a, b) => a.s - b.s), rank = {}; order.forEach((o, r) => { rank[o.j] = r; });
          const lab = best.lab.map(j => rank[j]);
          out.byK[k] = { lab, inertia: best.inertia, sil: silhouette(P, lab, k) };
        }
      }
      if (clusterCache.size > 200) clusterCache.clear();
      clusterCache.set(key, out);
    }
    const m = clusterCache.get(key), r = m.byK[state.k];
    if (!r) return null;
    const cmap = new Map(); m.items.forEach((d, i) => cmap.set(d.id, r.lab[i]));
    const cents = [];
    for (let c = 0; c < state.k; c++) {
      const g = m.items.filter(d => cmap.get(d.id) === c);
      if (g.length) cents.push({ c, label: "C" + (c + 1), n: g.length, items: g });
    }
    return { cmap, cents, sil: Object.fromEntries(Object.entries(m.byK).map(([k, v]) => [k, v.sil])), inertia: r.inertia };
  }

  // ---------------------------------------------------------------- derived data
  const hasSel = () => !!state.brush || state.clusterSel != null;

  function derive() {
    const cm = state.cluster ? clusterModel() : null;
    const rows = window.MENU.map(d => {
      const active = isActive(d);
      const c = cm && cm.cmap.has(d.id) ? cm.cmap.get(d.id) : null;
      const brushed = active && (!state.brush || inBrush(d)) && (state.clusterSel == null || c === state.clusterSel);
      let op = 0.06;
      if (active) op = hasSel() ? (brushed ? 0.95 : 0.2) : 0.85;
      return Object.assign({}, d, {
        active, brushed, op,
        cl: c, clname: c == null ? "–" : "C" + (c + 1),
        fillc: c == null ? TYPE_COLOR[d.type] : CLUSTER_COLORS[c],
        pin: state.pinned.includes(d.id) ? 1 : 0,
        ypos: ORDER.indexOf(d.restaurant) + jitter(d.id)
      });
    });
    const current = rows.filter(d => hasSel() ? d.brushed : d.active);
    return { rows, current, cm };
  }

  function centroidData(cm) {
    if (!cm) return [];
    return cm.cents.map(g => {
      const s = g.items.reduce((t, d) => t + d.serving_g, 0) / g.n, dn = g.items.reduce((t, d) => t + d.cal_per_100g, 0) / g.n;
      return { label: g.label, x: s, y: s * dn / 100 };
    });
  }

  function densitySegment(dens) {         // line of constant calories per 100 g, clipped to the plot
    const x2 = Math.min(X_MAX, Y_MAX * 100 / dens);
    return { x: 0, y: 0, x2: x2, y2: x2 * dens / 100 };
  }

  function lineData() {
    const lines = [], labels = [];
    if (state.showLines) {
      [100, 200, 300, 400].forEach(dn => {
        const s = densitySegment(dn);
        lines.push(Object.assign({ kind: "density" }, s));
        labels.push({ x: s.x2, y: s.y2, text: dn + " cal / 100 g" });
      });
    }
    const guides = [];
    if (state.minServing > 0) guides.push({ x: state.minServing, y: 0, x2: state.minServing, y2: Y_MAX });
    if (state.minCal > 0) guides.push({ x: 0, y: state.minCal, x2: X_MAX, y2: state.minCal });
    if (state.minDens > 0) guides.push(Object.assign({}, densitySegment(state.minDens)));
    return { lines, labels, guides };
  }

  function mediansData(current) {
    return ORDER.map((r, i) => {
      const v = current.filter(d => d.restaurant === r).map(d => d.protein_per_dollar);
      return v.length ? { ypos: i, med: median(v) } : null;
    }).filter(Boolean);
  }

  function sugarData(current) {
    let pool = state.hideSweet ? current.filter(d => d.group !== "Sweet") : current;
    return pool.slice().sort((a, b) => b.sugar - a.sugar).slice(0, 12)
      .map(d => Object.assign({}, d, { label: d.item + " · " + d.restaurant }));
  }

  function compData(current) {
    const out = [];
    ORDER.forEach(r => {
      const s = current.filter(d => d.restaurant === r);
      if (!s.length) return;
      const sum = k => s.reduce((t, d) => t + d[k], 0);
      const p = 4 * sum("protein"), c = 4 * sum("carbs"), f = 9 * sum("fat"), t = p + c + f;
      const med = median(s.map(d => d.serving_g));
      let acc = 0;
      [["Protein", p], ["Carbs", c], ["Fat", f]].forEach(([macro, v]) => {
        const pct = 100 * v / t;
        out.push({ restaurant: r, macro, pct, start: acc, end: acc + pct, mid: acc + pct / 2, n: s.length, med });
        acc += pct;
      });
    });
    return out;
  }

  // ---------------------------------------------------------------- chart specs
  const axisBase = { grid: true, gridColor: "#e5e8ec", labelFontSize: 11, titleFontSize: 12, domainColor: "#9aa6b4", tickColor: "#9aa6b4" };
  const commonConfig = {
    view: { stroke: "#cfd5dc" },
    axis: axisBase,
    font: "system-ui, Segoe UI, Roboto, Helvetica, Arial, sans-serif"
  };
  const tooltipFields = [
    { field: "item", title: "Item" }, { field: "restaurant", title: "Restaurant" }, { field: "clname", title: "Cluster" },
    { field: "serving_g", title: "Serving (g)" }, { field: "calories", title: "Calories" },
    { field: "cal_per_100g", title: "Cal per 100 g", format: ".0f" },
    { field: "protein", title: "Protein (g)" }, { field: "sugar", title: "Sugar (g)" },
    { field: "price", title: "Price ($)", format: ".2f" },
    { field: "protein_per_dollar", title: "Protein per $", format: ".1f" }
  ];
  const colorEnc = { field: "type", type: "nominal", legend: null,
    scale: { domain: TYPES, range: TYPES.map(t => TYPE_COLOR[t]) } };
  const fillEnc = { field: "fillc", type: "nominal", scale: null, legend: null };   // type colour, or cluster colour when clustering is on
  const shapeEnc = { field: "restaurant", type: "nominal", legend: null,
    scale: { domain: ORDER, range: ORDER.map(r => SHAPE[r]) } };
  const pinStroke = { condition: { test: "datum.pin === 1", value: "#000" }, value: "#ffffff" };
  const pinWidth = { condition: { test: "datum.pin === 1", value: 2.6 }, value: 0.6 };
  const pinSize = { condition: { test: "datum.pin === 1", value: 190 }, value: 70 };
  const opEnc = { field: "op", type: "quantitative", scale: null, legend: null };

  function specScatter(init) {
    return {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      width: 470, height: 300, config: commonConfig,
      datasets: init,
      layer: [
        { data: { name: "lines" }, mark: { type: "rule", strokeDash: [2, 4], color: "#8a949f", strokeWidth: 1.1 },
          encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" },
                      x2: { field: "x2" }, y2: { field: "y2" } } },
        { data: { name: "labels" }, mark: { type: "text", align: "right", baseline: "bottom", dx: -3, dy: -3, fontSize: 10, color: "#6b7682" },
          encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" }, text: { field: "text" } } },
        { data: { name: "guides" }, mark: { type: "rule", strokeDash: [6, 4], color: "#d62728", strokeWidth: 1.6 },
          encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" },
                      x2: { field: "x2" }, y2: { field: "y2" } } },
        { data: { name: "rows" },
          params: [{ name: "brush", select: { type: "interval", encodings: ["x", "y"], mark: { fill: "#4a90d9", fillOpacity: 0.12, stroke: "#2b5fa5", strokeWidth: 1.2 } } }],
          mark: { type: "point", filled: true, strokeWidth: 0.6 },
          encoding: {
            x: { field: "serving_g", type: "quantitative", title: "Serving size (g)", scale: { domain: [0, X_MAX], nice: false }, axis: { tickCount: 9 } },
            y: { field: "calories", type: "quantitative", title: "Calories", scale: { domain: [0, Y_MAX], nice: false }, axis: { tickCount: 10 } },
            color: fillEnc, shape: shapeEnc, size: pinSize, opacity: opEnc,
            stroke: pinStroke, strokeWidth: pinWidth, order: { field: "op", type: "quantitative" },
            tooltip: tooltipFields
          } },
        { data: { name: "centroids" }, mark: { type: "point", shape: "cross", size: 320, color: "#111", strokeWidth: 3, filled: false },
          encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" } } },
        { data: { name: "centroids" }, mark: { type: "text", align: "left", dx: 9, dy: -9, fontSize: 12, fontWeight: "bold", color: "#111" },
          encoding: { x: { field: "x", type: "quantitative" }, y: { field: "y", type: "quantitative" }, text: { field: "label" } } }
      ]
    };
  }

  const restaurantAxisExpr = "[" + ORDER.map(r => JSON.stringify(r)).join(",") + "][datum.value]";

  function specValue(init) {
    return {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      width: 400, height: 300, config: commonConfig, datasets: init,
      layer: [
        { data: { name: "rows" }, mark: { type: "point", filled: true, strokeWidth: 0.6 },
          encoding: {
            x: { field: "protein_per_dollar", type: "quantitative", title: "Protein (g) per dollar", scale: { domain: [0, 8], nice: false }, axis: { tickCount: 9 } },
            y: { field: "ypos", type: "quantitative", title: null, scale: { domain: [6.55, -0.55] },
                 axis: { values: [0, 1, 2, 3, 4, 5, 6], labelExpr: restaurantAxisExpr, grid: true, labelFontSize: 12 } },
            color: fillEnc, shape: shapeEnc, size: pinSize, opacity: opEnc, stroke: pinStroke, strokeWidth: pinWidth,
            order: { field: "op", type: "quantitative" }, tooltip: tooltipFields
          } },
        { data: { name: "medians" }, mark: { type: "tick", color: "#000", thickness: 2.5, size: 24 },
          encoding: { x: { field: "med", type: "quantitative" }, y: { field: "ypos", type: "quantitative" } } }
      ]
    };
  }

  function specSugar(init) {
    return {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      width: 270, height: 300, config: commonConfig, datasets: init,
      layer: [
        { data: { name: "sugar" }, mark: { type: "bar", stroke: "#fff", cursor: "pointer" },
          encoding: {
            y: { field: "label", type: "nominal", sort: { field: "sugar", order: "descending" }, title: null,
                 axis: { labelLimit: 300, labelFontSize: 11, grid: false } },
            x: { field: "sugar", type: "quantitative", title: "Sugar per item (g)", scale: { domain: [0, 75], nice: false }, axis: { tickCount: 8 } },
            color: fillEnc,
            stroke: { condition: { test: "datum.pin === 1", value: "#000" }, value: "#fff" },
            strokeWidth: { condition: { test: "datum.pin === 1", value: 2.6 }, value: 0.6 },
            tooltip: tooltipFields
          } },
        { data: { values: [{ v: MEDIAN_DESSERT }] }, mark: { type: "rule", strokeDash: [5, 4], color: "#333", strokeWidth: 1.4 },
          encoding: { x: { field: "v", type: "quantitative" } } }
      ]
    };
  }

  function specComp(init) {
    return {
      $schema: "https://vega.github.io/schema/vega-lite/v5.json",
      width: 400, height: 300, config: commonConfig, datasets: init,
      layer: [
        { data: { name: "comp" }, mark: { type: "bar", stroke: "#fff", strokeWidth: 0.8 },
          encoding: {
            y: { field: "restaurant", type: "nominal", sort: ORDER, title: null, scale: { domain: ORDER }, axis: { grid: false, labelFontSize: 12 } },
            x: { field: "start", type: "quantitative", title: "Share of calories (%)", scale: { domain: [0, 132], nice: false },
                 axis: { values: [0, 25, 50, 75, 100], tickCount: 5 } },
            x2: { field: "end" },
            color: { field: "macro", type: "nominal", sort: ["Protein", "Carbs", "Fat"],
                     scale: { domain: ["Protein", "Carbs", "Fat"], range: ["Protein", "Carbs", "Fat"].map(m => MACRO_COLOR[m]) },
                     legend: { orient: "top", title: null, symbolType: "square", labelFontSize: 12 } },
            tooltip: [{ field: "restaurant", title: "Restaurant" }, { field: "macro", title: "Source" },
                      { field: "pct", title: "Share of calories (%)", format: ".1f" }, { field: "n", title: "Items" }]
          } },
        { data: { name: "comp" }, transform: [{ filter: "datum.pct > 9" }],
          mark: { type: "text", fontSize: 11, color: "#111" },
          encoding: { y: { field: "restaurant", type: "nominal", sort: ORDER }, x: { field: "mid", type: "quantitative" },
                      text: { field: "pct", type: "quantitative", format: ".0f" } } },
        { data: { name: "comp" }, transform: [{ filter: "datum.macro === 'Fat'" }],
          mark: { type: "text", align: "left", dx: 6, fontSize: 11, color: "#444" },
          encoding: { y: { field: "restaurant", type: "nominal", sort: ORDER }, x: { datum: 100, type: "quantitative" },
                      text: { field: "med", type: "quantitative", format: ".0f" } } },
        { data: { values: [{ t: "median g" }] }, mark: { type: "text", align: "left", dx: 6, fontSize: 10, color: "#6b7682", baseline: "bottom", dy: -2 },
          encoding: { x: { datum: 100, type: "quantitative" }, y: { value: 0 }, text: { field: "t" } } }
      ]
    };
  }

  // ---------------------------------------------------------------- views
  const views = {};
  const csReplace = rows => vega.changeset().remove(vega.truthy).insert(rows);

  function push(name, view, data) { view.change(name, csReplace(data)); }

  async function embed(id, spec) {
    const r = await vegaEmbed("#" + id, spec, { actions: false, renderer: "canvas", tooltip: { theme: "light" } });
    return r.view;
  }

  function onPinClick(view) {
    view.addEventListener("click", function (evt, item) {
      const d = item && item.datum;
      if (d && d.id !== undefined && item.mark && item.mark.marktype !== "text") togglePin(d.id);
    });
  }

  // The brush box sits on top of the dots and swallows clicks, so inside it we pin the nearest active dot instead.
  function addNearestPin(view) {
    view.addEventListener("click", function (evt, item) {
      if (item && item.datum && item.datum.id !== undefined) return;       // a dot was hit directly
      if (!state.brush || !evt || evt.offsetX === undefined) return;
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
  }

  async function buildCharts() {
    const { rows, current, cm } = derive();
    const ld = lineData();
    views.v1 = await embed("v1", specScatter({ rows, lines: ld.lines, labels: ld.labels, guides: ld.guides, centroids: centroidData(cm) }));
    views.v2 = await embed("v2", specValue({ rows, medians: mediansData(current) }));
    views.v3 = await embed("v3", specSugar({ sugar: sugarData(current) }));
    views.v4 = await embed("v4", specComp({ comp: compData(current) }));
    ["v1", "v2", "v3"].forEach(k => onPinClick(views[k]));
    addNearestPin(views.v1);

    // linked brushing: the box on the size chart becomes the selection in every other view
    views.v1.addSignalListener("brush", brushListener);
  }

  // ---------------------------------------------------------------- UI pieces
  function renderStatus(rows, current) {
    const act = rows.filter(d => d.active).length;
    const br = rows.filter(d => d.brushed).length;
    const selWhat = state.brush && state.clusterSel != null ? "selected with the brush and cluster C" + (state.clusterSel + 1)
                  : state.clusterSel != null ? "in cluster C" + (state.clusterSel + 1) : "selected with the brush";
    let t = "<b>" + act + "</b> of " + rows.length + " items pass the filters";
    t += hasSel() ? ' <span class="dim">&middot;</span> <b>' + br + "</b> " + selWhat
                     : ' <span class="dim">&middot; drag a box on the size chart to select items</span>';
    document.getElementById("status").innerHTML = t;
    document.getElementById("clearBrush").disabled = !state.brush;
    document.getElementById("clearPins").disabled = !state.pinned.length;
  }

  function renderStats(current) {
    const hint = document.getElementById("statsHint");
    hint.textContent = hasSel() ? "The " + current.length + " selected items (brush box and/or cluster)."
                                   : "The " + current.length + " items that pass the filters. Brush the size chart to summarise a region.";
    if (!current.length) { document.getElementById("stats").innerHTML = '<table><tr><td class="empty">No items match. Relax a filter or clear the brush.</td></tr></table>'; return; }
    const m = k => median(current.map(d => d[k]));
    let h = '<table><thead><tr><th>Median of the current items</th><th>Value</th></tr></thead><tbody>' +
      "<tr><td>Serving size (g)</td><td>" + fmt(m("serving_g")) + "</td></tr>" +
      "<tr><td>Calories</td><td>" + fmt(m("calories")) + "</td></tr>" +
      "<tr><td>Calories per 100 g</td><td>" + fmt(m("cal_per_100g")) + "</td></tr>" +
      "<tr><td>Protein per dollar</td><td>" + fmt(m("protein_per_dollar"), 1) + "</td></tr>" +
      "<tr><td>Sugar (g)</td><td>" + fmt(m("sugar")) + "</td></tr></tbody></table>" +
      '<table style="margin-top:10px"><thead><tr><th>Restaurant</th><th>Items</th><th>Median serving (g)</th><th>Median cal / 100 g</th></tr></thead><tbody>';
    ORDER.forEach(r => {
      const s = current.filter(d => d.restaurant === r);
      if (!s.length) return;
      h += "<tr><td>" + r + "</td><td>" + s.length + "</td><td>" + fmt(median(s.map(d => d.serving_g))) +
           "</td><td>" + fmt(median(s.map(d => d.cal_per_100g))) + "</td></tr>";
    });
    document.getElementById("stats").innerHTML = h + "</tbody></table>";
  }

  function renderPinned() {
    const el = document.getElementById("pinned");
    if (!state.pinned.length) { el.innerHTML = '<table><tr><td class="empty">Nothing pinned yet. Pin two or three items to compare them side by side.</td></tr></table>'; return; }
    let h = "<table><thead><tr><th>Item</th><th>Serv. (g)</th><th>Cal</th><th>Cal/100 g</th><th>Prot. (g)</th><th>Sugar (g)</th><th>Sugar/ 100 g</th><th>Price ($)</th><th>Prot./$</th><th></th></tr></thead><tbody>";
    state.pinned.forEach(id => {
      const d = window.MENU[id];
      h += '<tr class="pin-row"><td title="' + d.item.replace(/"/g, "&quot;") + ", " + d.restaurant + '"><b>' + d.item + "</b><br><span style='color:var(--muted)'>" + d.restaurant + "</span></td>" +
        "<td>" + fmt(d.serving_g) + "</td><td>" + fmt(d.calories) + "</td><td>" + fmt(d.cal_per_100g) + "</td><td>" + fmt(d.protein) + "</td><td>" + fmt(d.sugar) +
        "</td><td>" + fmt(100 * d.sugar / d.serving_g, 1) + "</td><td>" + fmt(d.price, 2) + "</td><td>" + fmt(d.protein_per_dollar, 1) +
        '</td><td><button class="x" data-unpin="' + id + '" title="Unpin" aria-label="Unpin ' + d.item.replace(/"/g, "&quot;") + '">×</button></td></tr>';
    });
    el.innerHTML = h + "</tbody></table>";
  }

  function renderClusters(cm) {
    const card = document.getElementById("clusterCard"), el = document.getElementById("clusters");
    card.hidden = !state.cluster;
    document.getElementById("kSlider").disabled = !state.cluster;
    document.getElementById("typeLegend").innerHTML = state.cluster && cm
      ? cm.cents.map(g => '<div><span class="sw" style="color:' + CLUSTER_COLORS[g.c] + '">●</span> ' + g.label + "</div>").join("")
      : TYPES.map(t => '<div><span class="sw" style="color:' + TYPE_COLOR[t] + '">●</span> ' + t + "</div>").join("");
    document.getElementById("legendNote").textContent = state.cluster
      ? "Color is the cluster (numbered from smallest to largest mean serving). Shape is still the restaurant."
      : "Color is the restaurant type. Shape tells restaurants of the same type apart.";
    if (!state.cluster) return;
    if (!cm) { el.innerHTML = '<table><tr><td class="empty">Too few items pass the filters to form ' + state.k + " clusters. Relax a filter or lower k.</td></tr></table>"; return; }
    let h = "<table><thead><tr><th>Cluster</th><th>Items</th><th>Median serving (g)</th><th>Median cal / 100 g</th><th>Median calories</th><th>Types (FF / FC / CD)</th></tr></thead><tbody>";
    cm.cents.forEach(g => {
      const mix = TYPES.map(t => g.items.filter(d => d.type === t).length).join(" / ");
      h += '<tr class="crow' + (state.clusterSel === g.c ? " sel" : "") + '" data-cl="' + g.c + '" tabindex="0" title="Click to select this cluster"><td><span class="sw" style="color:' + CLUSTER_COLORS[g.c] + '">●</span> <b>' + g.label + "</b></td><td>" + g.n +
        "</td><td>" + fmt(median(g.items.map(d => d.serving_g))) + "</td><td>" + fmt(median(g.items.map(d => d.cal_per_100g))) +
        "</td><td>" + fmt(median(g.items.map(d => d.calories))) + "</td><td>" + mix + "</td></tr>";
    });
    h += "</tbody></table>";
    const ks = Object.keys(cm.sil).map(Number);
    h += '<p class="hint" style="margin-top:8px"><b>Silhouette score</b> by number of clusters (higher means better separated; below about 0.25 means no clear cluster structure): ' +
      ks.map(k => (k === state.k ? "<b>k = " + k + ": " + cm.sil[k].toFixed(2) + "</b>" : "k = " + k + ": " + cm.sil[k].toFixed(2))).join(" &middot; ") + ".</p>";
    el.innerHTML = h;
  }

  // ---------------------------------------------------------------- update
  function update(fromBrush) {
    const { rows, current, cm } = derive();
    const ld = lineData();
    push("centroids", views.v1, centroidData(cm));
    push("rows", views.v1, rows); push("lines", views.v1, ld.lines); push("labels", views.v1, ld.labels); push("guides", views.v1, ld.guides);
    push("rows", views.v2, rows); push("medians", views.v2, mediansData(current));
    push("sugar", views.v3, sugarData(current));
    push("comp", views.v4, compData(current));
    ["v1", "v2", "v3", "v4"].forEach(k => views[k].runAsync());
    renderStatus(rows, current); renderStats(current); renderPinned(); renderClusters(cm);
  }

  function togglePin(id) {
    const i = state.pinned.indexOf(id);
    if (i >= 0) state.pinned.splice(i, 1);
    else { if (state.pinned.length >= MAX_PINS) state.pinned.shift(); state.pinned.push(id); }
    update();
  }

  async function clearBrush() {          // rebuild the size chart: simplest reliable way to drop the box
    state.brush = null;
    const { rows, cm } = derive(); const ld = lineData();
    views.v1.finalize();
    views.v1 = await embed("v1", specScatter({ rows, lines: ld.lines, labels: ld.labels, guides: ld.guides, centroids: centroidData(cm) }));
    onPinClick(views.v1); addNearestPin(views.v1);
    views.v1.addSignalListener("brush", brushListener);
    update();
  }
  function brushListener(_n, value) {
    const bx = value && value.serving_g, by = value && value.calories;
    const valid = bx && by && bx[1] > bx[0] && by[1] > by[0];
    state.brush = valid ? { x: bx.slice(), y: by.slice() } : null;
    setTimeout(update, 0);          // leave the brush's own dataflow run before redrawing the charts
  }

  // ---------------------------------------------------------------- controls
  function buildControls() {
    const list = document.getElementById("restaurantList");
    TYPES.forEach(t => {
      ORDER.filter(r => TYPE_OF[r] === t).forEach(r => {
        const l = document.createElement("label");
        l.innerHTML = '<input type="checkbox" value="' + r + '" checked><span class="sw" style="color:' + TYPE_COLOR[t] + '">' + GLYPH[SHAPE[r]] + "</span>" + r;
        list.appendChild(l);
      });
    });
    list.addEventListener("change", e => {
      if (e.target.matches("input[type=checkbox]")) {
        e.target.checked ? state.restaurants.add(e.target.value) : state.restaurants.delete(e.target.value);
        syncPresetButtons(); update();
      }
    });
    document.querySelectorAll("[data-preset]").forEach(b => b.addEventListener("click", () => {
      const p = b.dataset.preset;
      state.restaurants = new Set(p === "all" ? ORDER : ORDER.filter(r => TYPE_OF[r] === p));
      list.querySelectorAll("input").forEach(i => { i.checked = state.restaurants.has(i.value); });
      syncPresetButtons(); update();
    }));
    document.querySelectorAll("input[name=diet]").forEach(i => i.addEventListener("change", () => { state.diet = i.value; update(); }));
    const slider = (id, key, out, unit) => {
      const el = document.getElementById(id);
      el.addEventListener("input", () => { state[key] = +el.value; document.getElementById(out).textContent = fmt(+el.value) + unit; update(); });
    };
    slider("minServing", "minServing", "vServing", " g"); slider("minCal", "minCal", "vCal", ""); slider("minDens", "minDens", "vDens", "");
    document.getElementById("showLines").addEventListener("change", e => { state.showLines = e.target.checked; update(); });
    document.getElementById("hideSweet").addEventListener("change", e => { state.hideSweet = e.target.checked; update(); });
    document.getElementById("clearBrush").addEventListener("click", clearBrush);
    document.getElementById("useClusters").addEventListener("change", e => { state.cluster = e.target.checked; state.clusterSel = null; update(); });
    const ks = document.getElementById("kSlider");
    ks.addEventListener("input", () => { state.k = +ks.value; state.clusterSel = null; document.getElementById("vK").textContent = ks.value; update(); });
    const pick = e => { const r = e.target.closest("[data-cl]"); if (r) { const c = +r.dataset.cl; state.clusterSel = state.clusterSel === c ? null : c; update(); } };
    document.getElementById("clusters").addEventListener("click", pick);
    document.getElementById("clusters").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
    document.getElementById("clearPins").addEventListener("click", () => { state.pinned = []; update(); });
    document.getElementById("pinned").addEventListener("click", e => {
      const b = e.target.closest("[data-unpin]"); if (b) togglePin(+b.dataset.unpin);
    });
    document.getElementById("resetAll").addEventListener("click", resetAll);
    syncPresetButtons();
  }

  function syncPresetButtons() {
    document.querySelectorAll("[data-preset]").forEach(b => {
      const p = b.dataset.preset;
      const want = new Set(p === "all" ? ORDER : ORDER.filter(r => TYPE_OF[r] === p));
      b.classList.toggle("active", want.size === state.restaurants.size && [...want].every(r => state.restaurants.has(r)));
    });
  }

  function resetAll() {
    state.restaurants = new Set(ORDER); state.diet = "all"; state.minServing = state.minCal = state.minDens = 0;
    state.showLines = true; state.hideSweet = true; state.pinned = [];
    state.cluster = false; state.k = 3; state.clusterSel = null;
    document.getElementById("useClusters").checked = false; document.getElementById("kSlider").value = 3; document.getElementById("vK").textContent = "3";
    document.querySelectorAll("#restaurantList input").forEach(i => { i.checked = true; });
    document.querySelector("input[name=diet][value=all]").checked = true;
    ["minServing", "minCal", "minDens"].forEach(id => { document.getElementById(id).value = 0; });
    document.getElementById("vServing").textContent = "0 g"; document.getElementById("vCal").textContent = "0"; document.getElementById("vDens").textContent = "0";
    document.getElementById("showLines").checked = true; document.getElementById("hideSweet").checked = true;
    syncPresetButtons();
    clearBrush();
  }

  // ---------------------------------------------------------------- start
  buildControls();
  buildCharts().then(() => { update(); window.__menuExplorer = { state, update, togglePin, clusterModel }; })
    .catch(err => { console.error(err); document.getElementById("status").textContent = "The charts could not be drawn: " + err.message; });
})();
