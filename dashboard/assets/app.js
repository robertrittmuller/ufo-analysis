/* Declassified UFO Files — overview, explorers, entities, full-text search.
   Data: data/index.json (compact corpus index) + data/reports/<id>.json loaded on demand (report.js). */
"use strict";
const SITE_NAME = "Declassified UFO Files";
const SITE_TITLE = "Declassified UFO Files: Search Every Government UAP Report";

const App = { index: null, reportById: new Map(), incidentsByReport: new Map(), land: null, shards: null };
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (n) => (n == null ? "—" : Number(n).toLocaleString("en-US"));
const cap = (s) => String(s || "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

const LABELS = {
  disposition: {
    "explained-in-record": "Explained in the record", "likely-explained": "Likely explained", "insufficient-information": "Insufficient information",
    "unexplained-in-record": "Unexplained in the record", "contains-incidents": "Contains incidents",
    "not-a-sighting-record": "Not a sighting record",
  },
  status: { identified: "Identified", "probably-identified": "Probably identified", unidentified: "Unidentified", "insufficient-information": "Insufficient information", "not-evaluated": "No evaluation in the record" },
  hynek: { NL: "Nocturnal light", DD: "Daylight disc", RV: "Radar-visual", CE1: "Close encounter I", CE2: "Close encounter II", CE3: "Close encounter III", "not-applicable": "Not applicable" },
  media: { pdf: "Document", image: "Image", video: "Video", audio: "Audio" },
  band: { strong: "Strong", moderate: "Moderate", limited: "Limited", minimal: "Minimal" },
  // how a map position was obtained: confirmed (named place found in the gazetteer, or coordinates printed in the record),
  // estimated (the model's approximate coordinates for a place the gazetteer does not hold), or a centroid
  precision: { city: "Named place", stated: "Coordinates in the record", estimated: "Estimated position", region: "State centroid", country: "Country centroid", none: "Not mapped" },
};
const POSITION = { city: "confirmed", stated: "confirmed", estimated: "estimated", region: "coarse", country: "coarse" };
// Colour follows the category, never its rank.
const COLORS = {
  disposition: { "explained-in-record": "var(--s3)", "likely-explained": "var(--s1)", "insufficient-information": "var(--s4)", "unexplained-in-record": "var(--s5)", "contains-incidents": "var(--s2)", "not-a-sighting-record": "var(--neutral)" },
  status: { identified: "var(--s3)", "probably-identified": "var(--s1)", "insufficient-information": "var(--s4)", unidentified: "var(--s5)", "not-evaluated": "var(--neutral)" },
};
const label = (kind, key) => (LABELS[kind] && LABELS[kind][key]) || cap(key) || "—";
const badge = (kind, key) => (key ? `<span class="badge"><i style="background:${(COLORS[kind] || {})[key] || "var(--neutral)"}"></i>${esc(label(kind, key))}</span>` : "");
const dateLabel = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return d ? `${+d} ${months[+m - 1]} ${y}` : m ? `${months[+m - 1]} ${y}` : y;
};

/* ---------- tooltip ---------- */
const tip = {
  el: null,
  show(html, ev) { this.el.innerHTML = html; this.el.hidden = false; this.move(ev); },
  move(ev) {
    const r = this.el.getBoundingClientRect();
    let x = ev.clientX + 14, y = ev.clientY + 14;
    if (x + r.width > innerWidth - 8) x = ev.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = ev.clientY - r.height - 14;
    this.el.style.left = Math.max(4, x) + "px"; this.el.style.top = Math.max(4, y) + "px";
  },
  hide() { this.el.hidden = true; },
};
function bindTips(root) {
  $$("[data-tip]", root).forEach((el) => {
    el.addEventListener("mouseenter", (ev) => tip.show(el.dataset.tip, ev));
    el.addEventListener("mousemove", (ev) => tip.move(ev));
    el.addEventListener("mouseleave", () => tip.hide());
    el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); tip.show(el.dataset.tip, { clientX: r.right, clientY: r.top }); });
    el.addEventListener("blur", () => tip.hide());
  });
}

/* ---------- routing ---------- */
function setMenu(open) {
  $(".menu-toggle").setAttribute("aria-expanded", String(open));
  $(".topbar").classList.toggle("menu-open", open);
}
function setupHeader() {
  const topbar = $(".topbar"), menu = $(".menu-toggle");
  $(".skip").addEventListener("click", (event) => {
    event.preventDefault();
    $("#main").focus();
  });
  for (const home of $$(".topbar [href='#/']")) home.addEventListener("click", () => window.scrollTo(0, 0));
  menu.addEventListener("click", (event) => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    setMenu(open);
    if (open && event.detail === 0) $(".nav a").focus();
  });
  topbar.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  // A tap on blank space may not emit a click on iOS.
  document.addEventListener("pointerdown", (event) => {
    if (topbar.classList.contains("menu-open") && !topbar.contains(event.target)) setMenu(false);
  });
  topbar.addEventListener("focusout", (event) => {
    // WebKit can blur the old link before a tap clicks the next one. When
    // there's no new focus target, let the click handler dismiss the menu.
    if (event.relatedTarget && !topbar.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menu.focus();
    }
    if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.matches("input, textarea, select, [contenteditable]") || $("dialog[open]")) return;
    event.preventDefault();
    if (parseHash().parts[0] === "search") $("#f input")?.focus();
    else location.hash = "#/search";
  });
  // The illustration lags behind the page. Only run ambient motion while visible.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let frame;
  function paint() {
    frame = null;
    const hero = $(".hero");
    const nav = $(".overview-nav");
    if (hero && nav) {
      const header = topbar.offsetHeight;
      const radar = $(".instrument.radar");
      const dial = radar.getBoundingClientRect();
      const visible = hero.getBoundingClientRect().bottom > header;
      const play = !document.hidden && !reduce.matches;
      nav.classList.toggle("visible", $(".metrics").getBoundingClientRect().bottom <= header + nav.offsetHeight);
      radar.classList.toggle("playing", play && dial.top < innerHeight && dial.bottom > header);
      hero.classList.toggle("playing", play && visible);
      if (visible) hero.style.setProperty("--drift", reduce.matches ? "0px" : Math.max(0, scrollY * 0.32) + "px");
    }
    const distance = document.documentElement.scrollHeight - innerHeight;
    $(".scroll-progress").style.transform = `scaleX(${distance > 0 ? Math.max(0, Math.min(scrollY / distance, 1)) : 0})`;
  }
  const update = () => { frame ??= requestAnimationFrame(paint); };
  document.addEventListener("visibilitychange", paint);
  window.addEventListener("hashchange", update);
  window.addEventListener("resize", update);
  window.addEventListener("scroll", update, { passive: true });
  reduce.addEventListener("change", update);
  new ResizeObserver(update).observe(document.body);
}
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query = ""] = raw.split("?");
  return { parts: path.split("/").filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(query) };
}
function setQuery(view, state) {
  const params = new URLSearchParams();
  Object.entries(state).forEach(([k, v]) => { if (v !== "" && v != null) params.set(k, v); });
  const next = `#/${view}${params.toString() ? "?" + params : ""}`;
  if (next !== location.hash) history.replaceState(null, "", next);
}
function route() {
  tip.hide();
  if (tip.el.closest("dialog")) document.body.append(tip.el);
  setMenu(false);
  App.overviewObserver?.disconnect();
  App.overviewObserver = null;
  const { parts, params } = parseHash();
  const view = parts[0] || "overview";
  const current = view === "report" ? "reports" : view === "events" ? "connections" : view;
  $$("[data-nav]").forEach((a) => {
    if (a.dataset.nav === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const main = $("#main");
  main.dataset.view = view;
  const views = { overview: viewOverview, reports: viewReports, incidents: viewIncidents, connections: window.viewConnections, events: window.viewConnections, entities: viewEntities, search: viewSearch, about: viewAbout };
  if (view === "report") return window.viewReport(main, parts[1], params);
  (views[view] || viewOverview)(main, params);
  const names = { events: "Connections", about: "Methods", entities: "People and organizations", search: "Full-text search" };
  document.title = view === "overview" ? SITE_TITLE : `${names[view] || cap(view)} | ${SITE_NAME}`;
  window.scrollTo(0, 0);
  if (view === "search") $("#f input").focus({ preventScroll: true });
}

/* ---------- charts ---------- */
// Rows use the available width at every breakpoint. The track and label form one target.
function barChart(rows, opts = {}) {
  if (!rows.length) return '<p class="muted small">No data.</p>';
  const max = Math.max(...rows.map((r) => r.value), 1);
  return `<div class="bars">${rows.map((r) => {
    const tag = r.href ? "a" : "div";
    return `<${tag} class="bar"${r.href ? ` href="${esc(r.href)}"` : ""}>
      <span>${esc(r.label)}</span><span class="track"><i style="width:${r.value * 100 / max}%;background:${r.color || "var(--s1)"}"></i></span>
      <b>${fmt(r.value)}<span class="sr-only"> ${esc(opts.unit)}</span></b>
    </${tag}>`;
  }).join("")}</div>`;
}

const timelineSeries = ["identified", "probably-identified", "insufficient-information", "unidentified", "not-evaluated"];
function timeline(incidents, interval, width) {
  const years = incidents.filter((i) => i.year).map((i) => i.year);
  if (!years.length) return '<p class="muted small">No dated incidents.</p>';
  // Fold sparse early years into a single column in the annual view.
  const distinct = [...new Set(years)].sort((a, b) => a - b);
  let start = distinct.at(-1);
  for (let k = distinct.length - 1; k > 0 && distinct[k] - distinct[k - 1] <= 10; k--) start = distinct[k - 1];
  const early = interval === 1 && distinct[0] < start;
  const bucket = (year) => Math.floor(year / interval) * interval;
  const lo = early ? start - 1 : bucket(distinct[0]), hi = bucket(distinct.at(-1));
  const counts = new Map();
  for (const i of incidents) {
    if (!i.year) continue;
    const yr = Math.max(bucket(i.year), lo);
    if (!counts.has(yr)) counts.set(yr, {});
    const group = counts.get(yr);
    group[i.status] = (group[i.status] || 0) + 1;
  }
  const span = 1 + (hi - lo) / interval;
  const W = Math.max(240, width), H = Math.round(Math.max(210, Math.min(W * 0.49, 395)));
  const left = 38, bottom = H - 28, top = 12;
  const slot = (W - left - 10) / span, bw = Math.max(1, Math.min(36, slot * 0.76));
  const total = (group) => Object.values(group).reduce((a, b) => a + b, 0);
  const ticks = niceTicks(Math.max(...Array.from(counts.values(), total)));
  const sy = (v) => bottom - (v / ticks.at(-1)) * (bottom - top);
  let out = ticks.map((t) => `<line class="gridl" x1="${left}" x2="${W}" y1="${sy(t)}" y2="${sy(t)}"></line><text x="${left - 8}" y="${sy(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join("");
  const step = [1, 5, 10, 20, 25, 50, 100].find((n) => n >= interval && n * slot / interval >= 48) || 100;
  let lastLabel = -Infinity;
  for (let y = lo; y <= hi; y += interval) {
    const x = left + (y - lo) / interval * slot;
    const before = early && y === lo;
    const name = before ? `Before ${start}` : interval === 10 ? `${y}s` : y;
    if ((before || y % step === 0) && x - lastLabel > 38 && x + slot / 2 < W - 14) {
      out += `<text x="${x + slot / 2}" y="${H - 7}" text-anchor="middle">${before ? "&lt;" + start : y}</text>`;
      lastLabel = x;
    }
    const group = counts.get(y);
    if (!group) continue;
    const href = before ? `to=${start - 1}` : `from=${y}&to=${y + interval - 1}`;
    const summary = `${fmt(total(group))} incident${total(group) === 1 ? "" : "s"}`;
    const lines = timelineSeries.filter((s) => group[s]).map((s) => `${esc(label("status", s))}: ${fmt(group[s])}`).join("<br>");
    const tip = `<b>${name} · ${summary}</b>${lines}`;
    let acc = 0;
    const marks = timelineSeries.filter((s) => group[s]).map((s) => {
      const base = sy(acc);
      acc += group[s];
      return `<rect fill="${COLORS.status[s]}" x="${x + (slot - bw) / 2}" y="${sy(acc)}" width="${bw}" height="${Math.max(1, base - sy(acc))}"></rect>`;
    }).join("");
    out += `<a class="row" href="#/incidents?${esc(href)}&amp;unique=1" aria-label="${name}, ${summary}" data-tip="${esc(tip)}">
      <rect class="hit" x="${x}" y="${top}" width="${slot}" height="${bottom - top}"></rect><g class="mark">${marks}</g></a>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" aria-label="Incidents by date and status in the record">${out}</svg>`;
}
function niceTicks(max) {
  const raw = Math.max(1, max / 5), mag = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) || mag;
  const ticks = []; for (let v = 0; v <= Math.ceil(max / step) * step; v += step) ticks.push(Math.round(v));
  return ticks.length > 1 ? ticks : [0, 1];
}
function bindChartLinks(root) {
  $$("[data-href]", root).forEach((el) => {
    const go = () => { location.hash = el.dataset.href; };
    el.addEventListener("click", go);
    el.addEventListener("keydown", (ev) => { if (ev.key === "Enter") go(); });
  });
}
const countBy = (items, fn) => { const m = new Map(); items.forEach((it) => [].concat(fn(it) ?? []).forEach((k) => { if (k !== "" && k != null) m.set(k, (m.get(k) || 0) + 1); })); return m; };
const topRows = (map, n, mk) => Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => mk(k, v));
// A chart that shows only the largest categories says so.
const topNote = (map, n) => (map.size > n ? ` The ${n} largest of ${map.size} categories are shown.` : "");

/* ---------- map ---------- */
async function drawMap(host, incidents) {
  const pts = incidents.filter((i) => i.lat != null && i.lon != null);
  if (!App.land) { try { App.land = await (await fetch("assets/land.geojson")).json(); } catch (e) { App.land = { features: [] }; } }
  const W = 1000, H = 500, px = (lon) => ((lon + 180) / 360) * W, py = (lat) => ((90 - lat) / 180) * H;
  const ring = (r) => "M" + r.map((p) => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join("L") + "Z";
  const land = App.land.features.map((f) => { const g = f.geometry; const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates; return polys.map((p) => p.map(ring).join("")).join(""); }).join("");
  // group co-located points so a dot's size shows how many incidents share that spot
  const groups = new Map();
  pts.forEach((i) => { const k = `${i.lat.toFixed(1)},${i.lon.toFixed(1)}`; (groups.get(k) || groups.set(k, []).get(k)).push(i); });
  // colour says how the position was obtained; a spot takes the best class among the incidents that share it
  const klass = (g) => (g.some((x) => POSITION[x.place_precision] === "confirmed") ? "confirmed" : g.some((x) => POSITION[x.place_precision] === "estimated") ? "estimated" : "coarse");
  const HOW = { confirmed: "confirmed position (named place or coordinates in the record)", estimated: "estimated position (approximate coordinates, not confirmed)", coarse: "approximate (state or country centroid)" };
  const dots = Array.from(groups.values()).sort((a, b) => b.length - a.length).map((g) => {
    const i = g[0], cls = klass(g);
    const names = g.slice(0, 4).map((x) => esc(x.title)).join("<br>") + (g.length > 4 ? `<br>… and ${g.length - 4} more` : "");
    const href = g.length === 1 ? `#/report/${encodeURIComponent(i.report)}?incident=${encodeURIComponent(i.id)}` : `#/incidents?near=${i.lat.toFixed(1)},${i.lon.toFixed(1)}&unique=1`;
    const tipHtml = `<b>${esc(i.place || "Unnamed place")}</b>${g.length} incident${g.length === 1 ? "" : "s"} · ${HOW[cls]}<div class="muted">${names}</div>`;
    const r = (2.4 + Math.sqrt(g.length) * 1.3).toFixed(1);
    return `<circle class="dot ${cls}" cx="${px(i.lon).toFixed(1)}" cy="${py(i.lat).toFixed(1)}" r="${r}" data-r="${r}" role="link" aria-label="${esc(i.place || "Unnamed place")}, ${g.length} incidents" data-href="${esc(href)}" tabindex="-1" data-tip="${esc(tipHtml)}"></circle>`;
  }).join("");
  const count = (cls) => pts.filter((x) => POSITION[x.place_precision] === cls).length;
  host.innerHTML = `<div class="map">
    <svg viewBox="0 0 ${W} ${H}" aria-label="World map of located incidents">
      <defs><pattern id="grid" width="${W / 12}" height="${W / 12}" patternUnits="userSpaceOnUse"><path d="M0 ${W/12}V0H${W/12}" fill="none" stroke="currentColor"/></pattern></defs>
      <path class="land" d="${land}"></path><rect width="${W}" height="${H}" fill="url(#grid)"/>${dots}
    </svg>
    <div class="mapctl">
      <button class="icon-button" data-z="1.6" aria-label="Zoom in">${icon("plus")}</button>
      <button class="icon-button" data-z="0.625" aria-label="Zoom out">${icon("minus")}</button>
      <button class="icon-button" data-z="0" aria-label="Reset map">${icon("reset")}</button>
    </div></div>
    <div class="legend maplegend"><span><i class="confirmed"></i>Confirmed (${fmt(count("confirmed"))})</span>
      <span><i class="estimated"></i>Estimated (${fmt(count("estimated"))})</span>
      <span><i class="coarse"></i>Centroid (${fmt(count("coarse"))})</span></div>
    <details class="more"><summary>How to read the map</summary>
      <p>${fmt(pts.length)} of ${fmt(incidents.length)} distinct incidents have mapped locations. Select a point to open its records. Use arrow keys to move between locations. Drag to pan after zooming with the buttons or Ctrl/⌘ + scroll.</p>
      <p>Confirmed positions come from coordinates in the record or a named place in the gazetteer. Estimates use approximate machine-generated coordinates checked only against the stated state or country. Centroids mark the centre of a state or country. A location may be the observer’s position.</p>
    </details>`;
  const svg = $(".map > svg", host); let vb = [0, 0, W, H];
  const apply = () => {
    svg.setAttribute("viewBox", vb.join(" "));
    svg.style.touchAction = vb[2] === W ? "pan-y" : "none";
    const k = vb[2] / W;
    $$(".dot", svg).forEach((d) => d.setAttribute("r", (+d.dataset.r * Math.max(k, 0.25)).toFixed(2)));
  };
  const zoom = (f, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => {
    if (!f) { vb = [0, 0, W, H]; return apply(); }
    const w = Math.min(W, Math.max(W / 24, vb[2] / f)), h = w / 2;
    vb = [Math.min(W - w, Math.max(0, cx - (cx - vb[0]) * (w / vb[2]))), Math.min(H - h, Math.max(0, cy - (cy - vb[1]) * (h / vb[3]))), w, h]; apply();
  };
  $$("[data-z]", host).forEach((b) => b.addEventListener("click", () => zoom(+b.dataset.z)));
  const toSvg = (ev) => {
    const point = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [point.x, point.y];
  };
  svg.addEventListener("wheel", (ev) => { if (!ev.ctrlKey && !ev.metaKey) return; ev.preventDefault(); const [x, y] = toSvg(ev); zoom(ev.deltaY < 0 ? 1.3 : 1 / 1.3, x, y); }, { passive: false });
  let drag = null;
  svg.addEventListener("pointerdown", (ev) => { if (vb[2] === W || ev.target.classList.contains("dot")) return; drag = { x: ev.clientX, y: ev.clientY, vb: vb.slice() }; svg.classList.add("drag"); svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener("pointermove", (ev) => {
    if (!drag) return;
    const scale = svg.getScreenCTM().a;
    vb[0] = Math.min(W - vb[2], Math.max(0, drag.vb[0] - (ev.clientX - drag.x) / scale));
    vb[1] = Math.min(H - vb[3], Math.max(0, drag.vb[1] - (ev.clientY - drag.y) / scale));
    apply();
  });
  svg.addEventListener("lostpointercapture", () => { drag = null; svg.classList.remove("drag"); });
  // The map has hundreds of locations. Use a single tab stop and arrow keys within it.
  const dotsByLongitude = $$(".dot", svg).sort((a, b) => a.cx.baseVal.value - b.cx.baseVal.value);
  const dotsByLatitude = [...dotsByLongitude].sort((a, b) => a.cy.baseVal.value - b.cy.baseVal.value);
  let current = $(".dot", svg);
  if (current) current.tabIndex = 0;
  svg.addEventListener("focusin", (event) => {
    if (!event.target.matches(".dot")) return;
    current.tabIndex = -1;
    current = event.target;
    current.tabIndex = 0;
  });
  svg.addEventListener("keydown", (event) => {
    if (!event.key.startsWith("Arrow") || !current) return;
    event.preventDefault();
    const horizontal = ["ArrowLeft", "ArrowRight"].includes(event.key);
    const dots = horizontal ? dotsByLongitude : dotsByLatitude;
    const step = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1;
    const next = dots[(dots.indexOf(current) + step + dots.length) % dots.length];
    if (vb[2] < W) {
      vb[0] = Math.max(0, Math.min(W - vb[2], next.cx.baseVal.value - vb[2] / 2));
      vb[1] = Math.max(0, Math.min(H - vb[3], next.cy.baseVal.value - vb[3] / 2));
      apply();
    }
    next.focus();
  });
  bindTips(host); bindChartLinks(host);
}

/* ---------- overview ---------- */
// Stencilled controls use the same orange reference marks as the instruments.
const icons = {
  filters: '<path d="M2 7h4m5 0h11M2 17h11m5 0h4"/><path class="signal" d="M6 4h5v6H6zM13 14h5v6h-5z"/>',
  pause: '<path d="M7 5v14M17 5v14" stroke-width="4"/>',
  play: '<path d="M6 4v16l13-8z" fill="currentColor"/>',
  arrow: '<path d="M2 12h2m3 0h14m-7-7 7 7-7 7"/>',
  external: '<path d="M12 5H5v14h14v-7M11 13 21 3m-8 0h8v8"/>',
  radar: '<circle cx="12" cy="12" r="10"/><path stroke-width="1.2" d="M18 12a6 6 0 1 1-6-6M12 2v2m10 8h-2M12 22v-2M2 12h2"/><path class="signal" d="M8 14h2"/><path class="signal sweep" d="m12 12 7-7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path class="signal" d="M2 16 22 8"/><circle cx="18" cy="9.6" r="1" class="signal"/>',
  chart: '<path d="M2 18h4V9h4v6h4V4h4v14h4"/><path class="signal" d="M2 21h20M2 5h4"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><path class="signal" d="M10 12h4"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  minus: '<path d="M4 12h16"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/><path class="signal" d="M11 13h3"/>',
};
const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;

// Choose once per page load so navigating back to Overview keeps the same scene.
function selectLandscape() {
  try {
    const reload = performance.getEntriesByType("navigation")[0]?.type === "reload";
    const scene = reload && sessionStorage.getItem("ufo.scene") === "valley" ? "crash" : "valley";
    sessionStorage.setItem("ufo.scene", scene);
    return scene;
  } catch {
    return "valley"; // Storage may be disabled.
  }
}

// Original artwork pixels. The first lamp is the dome beacon or the salvage robot's eye.
const sceneLamps = {
  "valley.webp": [[1673, 127], [1269, 275], [1414, 260], [1600, 251], [1773, 253], [1937, 262]],
  "valley-tablet.webp": [[1254, 229], [963, 339], [1069, 328], [1205, 322], [1328, 323], [1445, 330]],
  "valley-portrait.webp": [[659, 805], [308, 935], [434, 922], [599, 915], [750, 916], [890, 926]],
  "crash.webp": [[1948, 202], [1269, 324], [1517, 201], [1662, 135], [1796, 96], [1899, 88]],
  "crash-tablet.webp": [[1689, 369], [1106, 474], [1316, 370], [1439, 316], [1555, 281], [1644, 275]],
  "crash-portrait.webp": [[919, 884], [327, 982], [536, 881], [656, 827], [769, 793], [855, 785]],
};

function setupLandscape(main) {
  const photo = $(".hero img", main), layer = $(".atmosphere", main);
  function align() {
    const lamps = sceneLamps[photo.currentSrc.split("/").pop()];
    const { naturalWidth: w, naturalHeight: h } = photo;
    layer.hidden = !lamps || !w;
    if (layer.hidden) return;
    layer.style.setProperty("--ratio", `${w} / ${h}`);
    layer.innerHTML = '<div class="clouds"></div><div class="mist"></div>' +
      lamps.map(([x, y], i) => `<i class="${i ? "rim-light" : "beacon"}"
        style="left:${100 * x / w}%;top:${100 * y / h}%;animation-delay:${i * 420 - 2700}ms"></i>`).join("");
  }
  // A responsive picture can change its selected file without a route change.
  photo.addEventListener("load", align);
  if (photo.complete) align();

  // The main element survives route changes, so a paused scene stays paused.
  const control = $(".scene-toggle", main);
  function showToggle() {
    const paused = main.classList.contains("scene-paused");
    control.title = paused ? "Play scene and radar animation" : "Pause scene and radar animation";
    control.setAttribute("aria-label", control.title);
    control.innerHTML = icon(paused ? "play" : "pause");
  }
  control.addEventListener("click", () => {
    main.classList.toggle("scene-paused");
    showToggle();
  });
  showToggle();
}

// Once the totals pass the masthead, keep long overview sections within reach.
function setupOverviewNav(main) {
  const sections = [
    [".map-panel", "Map"], [".time-panel", "Timeline"], [".overview-split", "Analysis"],
    [".findings-panel", "Findings"], [".start-panel", "Reading list"], [".quality", "Data quality"],
  ].filter(([selector]) => $(selector, main));
  const nav = document.createElement("nav");
  nav.className = "overview-nav";
  nav.setAttribute("aria-label", "Overview sections");
  nav.innerHTML = `<select aria-label="Jump to section">
      <option value="">Jump to section</option>
      ${sections.map(([target, text]) => `<option value="${target}">${text}</option>`).join("")}
    </select>
    ${sections.map(([target, text]) => `<button data-jump="${target}">${text}</button>`).join("")}
    <button data-jump=".hero">Back to top ${icon("arrow")}</button>`;
  $(".metrics", main).after(nav);
  function jump(selector) {
    if (!selector) return;
    const target = $(selector, main);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    if (selector === ".hero") window.scrollTo(0, 0);
    else target.scrollIntoView();
  }
  nav.addEventListener("click", (event) => jump(event.target.closest("button")?.dataset.jump));
  $("select", nav).addEventListener("change", (event) => {
    jump(event.target.value);
    event.target.value = "";
  });
}

function viewOverview(main) {
  const scene = App.scene ??= selectLandscape();
  const ix = App.index, s = ix.stats, q = ix.quality, sum = ix.summary || {};
  const reports = ix.reports, accounts = ix.incidents;
  // The same event is often reported in several files. Every account is listed on the Incidents page; the figures here count each event once.
  const incidents = accounts.filter((i) => !i.repeat), repeats = accounts.length - incidents.length;
  const title = (id) => { const r = App.reportById.get(id); return r ? `<a href="#/report/${encodeURIComponent(id)}">${esc(r.title)}</a>` : ""; };
  const withIncidents = reports.filter((r) => r.incidents > 0).length;
  const dispRows = Object.keys(LABELS.disposition).map((k) => ({ label: label("disposition", k), value: reports.filter((r) => r.disposition === k).length, color: COLORS.disposition[k], href: `#/reports?disposition=${k}` })).filter((r) => r.value);
  const explMap = countBy(incidents, (i) => i.explanation), shapeMap = countBy(incidents.filter((i) => i.shape !== "not-described"), (i) => i.shape), modeMap = countBy(incidents, (i) => i.modes);
  const agencyMap = countBy(reports, (r) => r.agency), kindMap = countBy(reports, (r) => r.kind), themeMap = countBy(reports, (r) => r.themes);
  const explRows = topRows(explMap, 12, (k, v) => ({ label: cap(k), value: v, href: `#/incidents?explanation=${k}&unique=1` }));
  const shapeRows = topRows(shapeMap, 10, (k, v) => ({ label: cap(k), value: v, href: `#/incidents?shape=${k}&unique=1` }));
  const modeRows = topRows(modeMap, 12, (k, v) => ({ label: cap(k), value: v, href: `#/incidents?mode=${k}&unique=1` }));
  const agencyRows = topRows(agencyMap, 12, (k, v) => ({ label: k, value: v, href: `#/reports?agency=${encodeURIComponent(k)}` }));
  const kindRows = topRows(kindMap, 12, (k, v) => ({ label: cap(k), value: v, href: `#/reports?kind=${k}` }));
  const themeRows = topRows(themeMap, 12, (k, v) => ({ label: k, value: v, href: `#/reports?theme=${encodeURIComponent(k)}` }));
  const bandRows = ["strong", "moderate", "limited", "minimal"].map((k) => ({ label: label("band", k), value: incidents.filter((i) => i.band === k).length, href: `#/incidents?band=${k}&unique=1` }));
  const identified = incidents.filter((i) => i.status === "identified" || i.status === "probably-identified").length, unevaluated = incidents.filter((i) => i.status === "not-evaluated").length;
  const quotePct = q.quotes_total ? Math.round(((q.quotes_verified + q.quotes_approximate) / q.quotes_total) * 100) : null;
  const ocrTotal = Object.values(q.ocr_methods || {}).reduce((a, b) => a + b, 0);
  const modelTypes = (list) => [...new Set((Array.isArray(list) ? list : [list]).filter(Boolean).map((m) => String(m).replace(/^(remote|local) /, "")))].map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(", ") || "—";
  const methodName = { llm_ocr: "Vision-model OCR", native: "Born-digital text", manual: "Manual transcription", tesseract: "Tesseract fallback", text_layer: "Embedded text layer fallback", failed: "Unreadable", publisher: "Publisher description", frames: "Frame analysis", captions: "Official captions", asr: "Machine transcript" };

  const lastRelease = ix.releases.at(-1);
  const metrics = [
    ["folder", s.reports, "Source files", "#/reports"],
    ["radar", incidents.length, "Distinct incidents", "#/incidents?unique=1"],
    ["clipboard", s.pages, "Pages analysed", "#/search"],
    ["cassette", s.media_minutes, "Minutes of media", "#/reports?media=recordings"],
    ["trays", ix.releases.length, "Releases", "#/reports?sort=release"],
  ];
  main.innerHTML = `
  <section class="hero" aria-labelledby="archive-title">
    <div class="hero-scene" aria-hidden="true">
      <picture>
        <source media="(max-width: 700px)" srcset="assets/${scene}-portrait.webp">
        <source media="(max-width: 1100px)" srcset="assets/${scene}-tablet.webp">
        <img src="assets/${scene}.webp" alt="" fetchpriority="high">
      </picture>
      <div class="atmosphere" hidden></div>
    </div>
    <div class="hero-copy">
      <h1 id="archive-title">Declassified <span>UFO Files</span></h1>
      <p class="lead">An independent analysis of U.S. government records on unidentified aerial phenomena.</p>
      <div class="cta">
        <a class="btn primary" href="#/reports">Browse reports ${icon("arrow")}</a>
        <a class="btn" href="#/incidents">${icon("radar")} Explore incidents</a>
      </div>
    </div>
    <button type="button" class="icon-button scene-toggle"></button>
  </section>
  <div class="metrics" aria-label="Archive totals">
    ${metrics.map(([symbol, value, text, href]) => `<a class="metric" href="${href}"><i class="instrument ${symbol}" aria-hidden="true"></i><span><b>${fmt(value)}</b>${text}</span></a>`).join("")}
  </div>
  ${ix.partial ? `<div class="warnbox"><b>Partial build.</b> This site was built from a subset of the corpus.</div>` : ""}
  ${ix.pending.length ? `<div class="warnbox"><b>${ix.pending.length} source file${ix.pending.length === 1 ? " is" : "s are"} not analysed yet</b> and ${ix.pending.length === 1 ? "is" : "are"} missing from the figures below. <a href="#/about">See data quality</a>.</div>` : ""}

  <div class="explore">
    <section class="panel map-panel">
      <div class="chart-heading">
        <h2>${icon("globe")} Incident map</h2>
        <button type="button" class="icon-button" id="expand-map" aria-label="Expand map" aria-haspopup="dialog" title="Expand map">${icon("expand")}</button>
      </div>
      <div id="map"></div>
    </section>
    <dialog id="map-dialog" aria-label="Expanded incident map">
      <div class="chart-heading"><h2>${icon("globe")} Incident map</h2>
        <button type="button" class="icon-button" aria-label="Close map" autofocus>${icon("close")}</button>
      </div>
    </dialog>
    <section class="panel time-panel">
      <div class="chart-heading">
        <h2>${icon("chart")} Incidents over time</h2>
        <div class="interval" role="group" aria-label="Group incidents by">
          <button type="button" data-years="1" aria-pressed="true">Year</button>
          <button type="button" data-years="10" aria-pressed="false">Decade</button>
        </div>
      </div>
      <div id="timeline" class="chart"></div>
      <div class="legend">${timelineSeries.map((s) => `<span><i style="background:${COLORS.status[s]}"></i>${esc(label("status", s))}</span>`).join("")}</div>
      <details class="more"><summary>How incidents are counted</summary>
        <p>Each bar counts distinct dated incidents by status in the original record. Select a bar to see the incidents. ${repeats ? `The files describe ${fmt(accounts.length)} accounts. We count ${fmt(repeats)} repeat accounts only once with their original event.` : ""}</p>
        <p>Of ${fmt(incidents.length)} distinct incidents, ${fmt(unevaluated)} have no recorded evaluation and ${fmt(identified)} were identified or probably identified. “Unidentified” means the record explicitly says so.</p>
      </details>
    </section>
  </div>
  <div class="archive-note">
    <p>Independent analysis of the <a href="https://www.war.gov/ufo/" rel="noopener">Department of War’s PURSUE release</a>. No government affiliation or endorsement.</p>
    ${lastRelease ? `<a href="#/reports?release=${encodeURIComponent(lastRelease.date)}">Latest release · ${esc(dateLabel(lastRelease.date))} ${icon("arrow")}</a>` : ""}
  </div>
  <div class="overview-split${sum.overview ? "" : " no-narrative"}">
  ${sum.overview ? `<section class="panel prose narrative"><h2>What the files show</h2><p class="sub">Machine-generated summary of the individual reports</p>
     <div style="margin-top:10px">${sum.overview.split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("")}</div></section>` : ""}
  <div class="charts">
    <section class="panel"><h2>How the files resolve</h2><p class="sub">Analyst disposition per file. ${fmt(withIncidents)} of ${fmt(reports.length)} files contain at least one extracted incident; “Contains incidents” marks files that bundle or mention incidents without being a single sighting record; those incidents are assessed one by one.</p>${barChart(dispRows, { unit: "files" })}</section>
    <section class="panel"><h2>Most plausible explanations</h2><p class="sub">Best-fit conventional explanation category per incident, on the evidence in the record — a machine assessment, not an official finding.${topNote(explMap, 12)}</p>${barChart(explRows, { unit: "incidents" })}</section>
    <section class="panel"><h2>How incidents were observed</h2><p class="sub">Observation modes named in the record; an incident can have several.${topNote(modeMap, 12)}</p>${barChart(modeRows, { unit: "incidents" })}</section>
    <section class="panel"><h2>Reported shapes</h2><p class="sub">Normalised from witness wording; undescribed objects omitted.${topNote(shapeMap, 10)}</p>${barChart(shapeRows, { unit: "incidents" })}</section>
    <section class="panel"><h2>Documentation strength</h2><p class="sub">How well each incident is documented (sensors, witnesses, specificity, verifiable quotes) — not how anomalous it is.</p>${barChart(bandRows, { unit: "incidents" })}</section>
    <section class="panel"><h2>Releasing agencies</h2><p class="sub">Files by the agency credited in the release.${topNote(agencyMap, 12)}</p>${barChart(agencyRows, { unit: "files" })}</section>
    <section class="panel"><h2>Kinds of record</h2><p class="sub">What each file is.${topNote(kindMap, 12)}</p>${barChart(kindRows, { unit: "files" })}</section>
    <section class="panel"><h2>Themes</h2><p class="sub">A file can carry several themes.${topNote(themeMap, 12)}</p>${barChart(themeRows, { unit: "files" })}</section>
  </div>
  </div>

  ${sum.findings && sum.findings.length ? `<section class="panel findings-panel"><div class="findings-head"><div><h2>Cross-cutting findings</h2></div><p class="sub">${sum.findings.length} findings that hold across files, eras and agencies. Each lists the reports that support it.</p></div>
     <ol class="findings">${sum.findings.map((f, i) => {
       const links = f.report_ids.map(title).filter(Boolean);
       return `<li class="finding"><div class="fnum" aria-hidden="true">${String(i + 1).padStart(2, "0")}</div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p>${links.length ? `<details class="fsrc"><summary><span class="fcount">${links.length}</span> supporting report${links.length === 1 ? "" : "s"}</summary><ul>${links.map((l) => `<li>${l}</li>`).join("")}</ul></details>` : ""}</li>`;
     }).join("")}</ol></section>` : ""}


  ${sum.notable && sum.notable.length ? (() => {
    const picks = sum.notable.map((n) => ({ n, r: App.reportById.get(n.id) })).filter((x) => x.r);
    const yr = (r) => +(String(r.doc_date || "").slice(0, 4)) || r.year || null;
    const years = picks.map((x) => yr(x.r)).filter(Boolean);
    const span = years.length ? `${Math.min(...years)}–${Math.max(...years)}` : "";
    const size = (r) => r.pages ? `${fmt(r.pages)} pp` : r.duration ? `${Math.floor(r.duration / 60)}:${String(Math.round(r.duration % 60)).padStart(2, "0")} ${r.media === "audio" ? "audio" : "video"}` : label("media", r.media);
    return `<section class="panel start-panel"><div class="start-head"><div><h2>Suggested reading</h2><p class="sub">Files flagged as most worth reading first, and why.</p></div>
      <div class="start-stats"><span><b>${picks.length}</b> files</span>${span ? `<span><b>${span}</b> span</span>` : ""}<span><b>${new Set(picks.map((x) => x.r.agency)).size}</b> agencies</span></div></div>
      <ol class="dossiers">${picks.map(({ n, r }) => `<li class="dossier">
          <h3><a href="#/report/${encodeURIComponent(r.id)}">${esc(r.title)}</a></h3>
          <p class="dwhy">${esc(n.why)}</p>
          <div class="dmeta">${yr(r) ? `<span>${esc(yr(r))}</span>` : ""}<span>${esc(r.agency)}</span><span>${esc(cap(r.kind || ""))}</span><span>${size(r)}</span>${r.incidents ? `<span>${r.incidents} incident${r.incidents === 1 ? "" : "s"}</span>` : ""}</div>
          <div class="dfoot">${badge("disposition", r.disposition)}<span class="dgo" aria-hidden="true">Open report ${icon("arrow")}</span></div>
        </li>`).join("")}</ol></section>`;
  })() : ""}
  ${sum.caveats && sum.caveats.length ? `<section class="panel"><h2>Limits of this analysis</h2><ul class="tight">${sum.caveats.map((c) => `<li>${esc(c)}</li>`).join("")}</ul></section>` : ""}

  <section class="panel quality"><h2>Data quality</h2><p class="sub">How the text was obtained and how far the machine output could be checked.</p>
    <div class="grid g3" style="margin-bottom:0">
      <div><p class="sub-h">Text extraction (${fmt(ocrTotal)} pages)</p>${barChart(Object.entries(q.ocr_methods || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: methodName[k] || k, value: v })), { unit: "pages" })}</div>
      <div><p class="sub-h">Checks</p><dl class="kv">
        <dt>Quotes matched to page text</dt><dd>${quotePct == null ? "—" : quotePct + "%"} <span class="muted">(${fmt(q.quotes_verified)} exact, ${fmt(q.quotes_approximate)} approximate, ${fmt(q.quotes_unverified)} not found of ${fmt(q.quotes_total)}; quotes not found are hidden from the reports)</span></dd>
        <dt>Reports complete</dt><dd>${fmt(q.reports_complete)} of ${fmt(reports.length)}</dd>
        <dt>Incident accounts</dt><dd>${fmt(accounts.length)} <span class="muted">(${fmt(repeats)} repeat an event reported in another file, leaving ${fmt(incidents.length)} distinct incidents)</span></dd>
        <dt>Accounts dated</dt><dd>${fmt(q.dated_incidents)} of ${fmt(accounts.length)}</dd>
        <dt>Accounts placed on the map</dt><dd>${fmt(q.located_incidents)} of ${fmt(accounts.length)}${q.positions ? ` <span class="muted">(${fmt((q.positions.city || 0) + (q.positions.stated || 0))} confirmed, ${fmt(q.positions.estimated || 0)} estimated, ${fmt((q.positions.region || 0) + (q.positions.country || 0))} state or country centroids)</span>` : ""}</dd>
        ${q.corrections ? `<dt>Labels corrected for consistency</dt><dd><span class="muted">${fmt(q.corrections.status || 0)} statuses, ${fmt(q.corrections.hynek || 0)} Hynek classes, ${fmt(q.corrections.dates || 0)} placeholder dates — see <a href="#/about">Methods</a></span></dd>` : ""}
        <dt>Sources awaiting analysis</dt><dd>${fmt(q.pending_sources)}</dd></dl></div>
      <div><p class="sub-h">Model types</p><dl class="kv"><dt>OCR and analysis</dt><dd>${esc(modelTypes(q.models.review))}</dd><dt>Audio</dt><dd>${esc(modelTypes(q.models.audio))}</dd><dt>Embeddings</dt><dd>${esc(modelTypes(q.models.embedding))}</dd></dl></div>
    </div>
    ${q.issues.length ? `<details class="more"><summary>${q.issues.length} report${q.issues.length === 1 ? "" : "s"} with known gaps</summary><ul class="tight">${q.issues.map((i) => `<li><a href="#/report/${encodeURIComponent(i.id)}">${esc(i.title)}</a> — <span class="muted">${esc(i.problems.join("; "))}</span></li>`).join("")}</ul></details>` : ""}
  </section>`;
  setupOverviewNav(main);
  setupLandscape(main);
  const map = $("#map", main), dialog = $("#map-dialog", main);
  const mapPanel = $(".map-panel", main);
  $("#expand-map", main).addEventListener("click", () => {
    mapPanel.style.minHeight = mapPanel.offsetHeight + "px";
    dialog.append(map, tip.el);
    dialog.showModal();
  });
  $("button", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (!dialog.isConnected) return;
    tip.hide();
    mapPanel.append(map);
    mapPanel.style.minHeight = "";
    document.body.append(tip.el);
  });
  drawMap(map, incidents);

  const plot = $("#timeline", main), narr = $(".narrative", main);
  const buttons = $$("[data-years]", main);
  let interval = 1;
  function renderTimeline() {
    tip.hide();
    plot.innerHTML = timeline(incidents, interval, plot.clientWidth);
    bindTips(plot);
  }
  buttons.forEach((button) => button.addEventListener("click", () => {
    interval = Number(button.dataset.years);
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    renderTimeline();
  }));
  let plotWidth;
  // Redrawing the plot can change its height. Let the resize pass finish first.
  App.overviewObserver = new ResizeObserver((entries) => requestAnimationFrame(() => {
    if (!plot.isConnected) return;
    for (const { target } of entries) {
      if (target === narr) narr.style.setProperty("--narr-h", narr.offsetHeight + "px");
      if (target === plot && plotWidth !== plot.clientWidth) {
        plotWidth = plot.clientWidth;
        renderTimeline();
      }
    }
  }));
  App.overviewObserver.observe(plot);
  if (narr) App.overviewObserver.observe(narr);
}

/* ---------- generic filtered list ---------- */
function selectHtml(name, labelText, options, value) {
  return `<label>${esc(labelText)}<select name="${name}"><option value="">All</option>${options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(value) ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
}
const optionsFrom = (map, labeller = (k) => k) => Array.from(map.entries()).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, `${labeller(k)} (${v})`]);
const matchesText = (hay, q) => q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));

// Keep the query visible on phones, with secondary filters one tap away.
function setupFilters(form, reset) {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "btn filter-toggle";
  toggle.setAttribute("aria-expanded", "false");
  const update = () => {
    const count = Array.from(new FormData(form)).filter(([key, value]) => key !== "q" && value).length;
    toggle.innerHTML = `${icon("filters")} ${form.classList.contains("expanded") ? "Hide filters" : "Filters"}${count ? " (" + count + ")" : ""}`;
  };
  toggle.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", String(form.classList.toggle("expanded")));
    update();
  });
  form.firstElementChild.after(toggle);
  form.addEventListener("input", update);
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", (event) => {
    // A deep link initializes the controls to the linked values. Clear those too.
    event.preventDefault();
    for (const field of form.querySelectorAll("input, select")) field.value = "";
    reset();
    update();
  });
  update();
}

function viewReports(main, params) {
  const all = App.index.reports;
  const state = Object.fromEntries(["q", "media", "agency", "kind", "disposition", "release", "decade", "redaction", "theme", "country", "status", "sort"].map((k) => [k, params.get(k) || ""]));
  let shown = 30;
  const decade = (r) => (r.year ? Math.floor(r.year / 10) * 10 : "");
  main.innerHTML = `<h1>Reports</h1><p class="muted" style="margin:6px 0 16px">Each report includes the source file, transcript and analysis.</p>
  <form class="filters" id="f">
    <label>Search titles and summaries<input type="search" name="q" value="${esc(state.q)}" placeholder="e.g. Roswell, radar, Kabul"></label>
    ${selectHtml("media", "Media", [...optionsFrom(countBy(all, (r) => r.media), (k) => label("media", k)), ["recordings", "Audio and video"]], state.media)}
    ${selectHtml("agency", "Agency", optionsFrom(countBy(all, (r) => r.agency)), state.agency)}
    ${selectHtml("kind", "Record kind", optionsFrom(countBy(all, (r) => r.kind), cap), state.kind)}
    ${selectHtml("disposition", "Disposition", optionsFrom(countBy(all, (r) => r.disposition), (k) => label("disposition", k)), state.disposition)}
    ${selectHtml("decade", "Decade", Array.from(countBy(all, decade).entries()).sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, `${k}s (${v})`]), state.decade)}
    ${selectHtml("release", "Release", App.index.releases.map((r) => [r.date, `${dateLabel(r.date)} (${r.count})`]), state.release)}
    ${selectHtml("theme", "Theme", optionsFrom(countBy(all, (r) => r.themes)), state.theme)}
    ${selectHtml("redaction", "Redaction", optionsFrom(countBy(all, (r) => r.redaction), cap), state.redaction)}
    ${selectHtml("country", "Country", optionsFrom(countBy(all, (r) => r.countries)), state.country)}
    <label>Sort<select name="sort">${[["", "Research value"], ["year", "Year (oldest first)"], ["yeard", "Year (newest first)"], ["release", "Newest release"], ["incidents", "Most incidents"], ["score", "Best documented"], ["title", "Title"]].map(([v, l]) => `<option value="${v}"${v === state.sort ? " selected" : ""}>${l}</option>`).join("")}</select></label>
    <button type="reset" class="btn">Clear</button>
  </form><div class="resultbar"><span id="count"></span></div><div class="cards" id="list"></div><p style="text-align:center;margin-top:16px"><button class="btn" id="more">Show more</button></p>`;
  const hay = new Map(all.map((r) => [r.id, `${r.title} ${r.pub_title} ${r.file} ${r.snippet} ${r.doc_type} ${r.themes.join(" ")}`.toLowerCase()]));
  const sorters = {
    "": (a, b) => (b.value || 0) - (a.value || 0) || (b.doc_score || 0) - (a.doc_score || 0) || a.title.localeCompare(b.title),
    year: (a, b) => (a.year || 9999) - (b.year || 9999), yeard: (a, b) => (b.year || 0) - (a.year || 0), release: (a, b) => b.release.localeCompare(a.release) || a.title.localeCompare(b.title),
    incidents: (a, b) => b.incidents - a.incidents, score: (a, b) => (b.doc_score ?? -1) - (a.doc_score ?? -1), title: (a, b) => a.title.localeCompare(b.title),
  };
  function render() {
    const rows = all.filter((r) => (!state.q || matchesText(hay.get(r.id), state.q)) && (!state.media || r.media === state.media || (state.media === "recordings" && ["audio", "video"].includes(r.media))) && (!state.agency || r.agency === state.agency)
      && (!state.kind || r.kind === state.kind) && (!state.disposition || r.disposition === state.disposition) && (!state.release || r.release === state.release)
      && (!state.decade || String(decade(r)) === state.decade) && (!state.redaction || r.redaction === state.redaction) && (!state.theme || r.themes.includes(state.theme))
      && (!state.country || r.countries.includes(state.country)) && (!state.status || r.status === state.status)).sort(sorters[state.sort] || sorters[""]);
    $("#count").textContent = `${fmt(rows.length)} of ${fmt(all.length)} reports`;
    $("#list").innerHTML = rows.slice(0, shown).map(reportCard).join("") || `<p class="empty">No reports match these filters.</p>`;
    $("#more").hidden = rows.length <= shown;
    setQuery("reports", state);
  }
  const form = $("#f");
  form.addEventListener("input", () => { new FormData(form).forEach((v, k) => { state[k] = v; }); shown = 30; render(); });
  setupFilters(form, () => { Object.keys(state).forEach((k) => { state[k] = ""; }); shown = 30; render(); });
  $("#more").addEventListener("click", () => { shown += 30; render(); });
  render();
}
function reportCard(r) {
  const size = r.pages ? `${fmt(r.pages)} page${r.pages === 1 ? "" : "s"}` : r.duration ? `${Math.floor(r.duration / 60)}:${String(Math.round(r.duration % 60)).padStart(2, "0")}` : "";
  return `<a class="card" href="#/report/${encodeURIComponent(r.id)}">
    ${r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy">` : ""}
    <div class="meta"><span>${esc(label("media", r.media))}</span><span>${esc(r.agency)}</span>${r.year ? `<span>${r.year}</span>` : ""}${size ? `<span>${size}</span>` : ""}${r.incidents ? `<span>${r.incidents} incident${r.incidents === 1 ? "" : "s"}</span>` : ""}</div>
    <h3>${esc(r.title)}</h3><p>${esc(r.snippet)}${r.snippet.length >= 280 ? "…" : ""}</p>
    <div class="chips">${badge("disposition", r.disposition)}${r.value ? `<span class="chip gold" title="Research value 1–5">Value ${r.value}/5</span>` : ""}${r.status !== "complete" ? `<span class="chip" style="border-color:var(--warn);color:var(--warn)">Incomplete</span>` : ""}</div></a>`;
}

/* ---------- incidents ---------- */
function viewIncidents(main, params) {
  const all = App.index.incidents;
  const keys = ["q", "from", "to", "country", "shape", "mode", "status", "hynek", "explanation", "band", "witness", "agency", "unique", "near", "sort", "dir"];
  const repeats = all.filter((i) => i.repeat).length;
  const state = Object.fromEntries(keys.map((k) => [k, params.get(k) || ""]));
  const columns = [["date", "Date"], ["title", "Incident"], ["place", "Place"], ["shape", "Shape"], ["status", "Status in record"], ["explanation", "Best explanation"], ["strangeness", "Strangeness"], ["score", "Documentation"]];
  let shown = 100;
  main.innerHTML = `<h1>Incidents</h1><p class="muted" style="margin:6px 0 16px">Select an incident to open its source report. ${repeats ? `Choose “One per event” under Accounts to exclude ${fmt(repeats)} repeat accounts.` : ""}</p>
  <form class="filters" id="f">
    <label>Search<input type="search" name="q" value="${esc(state.q)}" placeholder="place, object, keyword"></label>
    <label>Year from<input type="number" name="from" value="${esc(state.from)}" min="1800" max="2100"></label>
    <label>Year to<input type="number" name="to" value="${esc(state.to)}" min="1800" max="2100"></label>
    ${selectHtml("country", "Country", optionsFrom(countBy(all, (i) => i.country)), state.country)}
    ${selectHtml("shape", "Shape", optionsFrom(countBy(all, (i) => i.shape), cap), state.shape)}
    ${selectHtml("mode", "Observed by", optionsFrom(countBy(all, (i) => i.modes), cap), state.mode)}
    ${selectHtml("witness", "Witness type", optionsFrom(countBy(all, (i) => i.witnesses), cap), state.witness)}
    ${selectHtml("status", "Status in record", optionsFrom(countBy(all, (i) => i.status), (k) => label("status", k)), state.status)}
    ${selectHtml("explanation", "Best explanation", optionsFrom(countBy(all, (i) => i.explanation), cap), state.explanation)}
    ${selectHtml("hynek", "Hynek class", optionsFrom(countBy(all, (i) => i.hynek), (k) => label("hynek", k)), state.hynek)}
    ${selectHtml("band", "Documentation", optionsFrom(countBy(all, (i) => i.band), (k) => label("band", k)), state.band)}
    ${selectHtml("agency", "Agency", optionsFrom(countBy(all, (i) => i.agency)), state.agency)}
    <label>Accounts<select name="unique"><option value="">All accounts</option><option value="1"${state.unique ? " selected" : ""}>One per event</option></select></label>
    <button type="reset" class="btn">Clear</button>
  </form>
  <div class="resultbar"><span id="count"></span><span><button class="btn small" id="csv">Download CSV</button> <button class="btn small" id="json">Download JSON</button></span></div>
  <label class="mobile-sort">Sort by <select id="incident-sort">${columns.map(([k, name]) => `<option value="${k}-">${name} ↑</option><option value="${k}-desc">${name} ↓</option>`).join("")}</select></label>
  <div class="tablewrap"><table><thead><tr>${columns
    .map(([k, l]) => `<th${k === "score" || k === "strangeness" ? ' class="num"' : ""}><button data-sort="${k}">${l}</button></th>`).join("")}</tr></thead><tbody id="rows"></tbody></table></div>
  <p style="text-align:center;margin-top:16px"><button class="btn" id="more">Show more</button></p>`;
  const hay = new Map(all.map((i) => [i.id, `${i.title} ${i.place} ${i.snippet} ${i.shape} ${i.date_text}`.toLowerCase()]));
  let current = [];
  function render() {
    const near = state.near ? state.near.split(",").map(Number) : null;
    current = all.filter((i) => (!state.q || matchesText(hay.get(i.id), state.q)) && (!state.from || (i.year && i.year >= +state.from)) && (!state.to || (i.year && i.year <= +state.to))
      && (!state.country || i.country === state.country) && (!state.shape || i.shape === state.shape) && (!state.mode || i.modes.includes(state.mode)) && (!state.witness || i.witnesses.includes(state.witness))
      && (!state.status || i.status === state.status) && (!state.hynek || i.hynek === state.hynek) && (!state.explanation || i.explanation === state.explanation) && (!state.band || i.band === state.band)
      && (!state.agency || i.agency === state.agency) && (!state.unique || !i.repeat) && (!near || (i.lat != null && i.lat.toFixed(1) == near[0].toFixed(1) && i.lon.toFixed(1) == near[1].toFixed(1))));
    const key = state.sort || "date", dir = state.dir === "desc" ? -1 : 1;
    $("#incident-sort").value = key + "-" + (dir === -1 ? "desc" : "");
    $$("[data-sort]", main).forEach((b) => b.parentElement.setAttribute("aria-sort", b.dataset.sort !== key ? "none" : dir === -1 ? "descending" : "ascending"));
    current.sort((a, b) => { const x = a[key] ?? "", y = b[key] ?? ""; if (x === "" && y !== "") return 1; if (y === "" && x !== "") return -1; return (typeof x === "number" ? x - y : String(x).localeCompare(String(y))) * dir; });
    const pool = state.unique ? all.length - repeats : all.length;
    $("#count").textContent = `${fmt(current.length)} of ${fmt(pool)} ${state.unique ? "distinct incidents" : "incident accounts"}${near ? " at the selected map position" : ""}`;
    $("#rows").innerHTML = current.slice(0, shown).map((i) => `<tr class="click" data-href="#/report/${encodeURIComponent(i.report)}?incident=${encodeURIComponent(i.id)}" tabindex="0">
      <td style="white-space:nowrap">${esc(dateLabel(i.date) || i.date_text || "undated")}</td><td><b>${esc(i.title)}</b>${i.repeat ? ' <span class="chip small">repeat account</span>' : i.accounts > 1 ? ` <span class="chip small">${i.accounts} accounts</span>` : ""}<div class="muted small">${esc(i.snippet)}${i.snippet.length >= 240 ? "…" : ""}</div></td>
      <td>${esc(i.place || "—")}${POSITION[i.place_precision] === "coarse" ? ' <span class="dim small">(centroid)</span>' : POSITION[i.place_precision] === "estimated" ? ' <span class="dim small">(estimated)</span>' : ""}</td><td>${esc(i.shape === "not-described" ? "—" : cap(i.shape))}</td>
      <td>${badge("status", i.status)}</td><td>${esc(cap(i.explanation))}${i.likelihood ? `<div class="muted small">${esc(i.likelihood)}</div>` : ""}</td><td class="num">${i.strangeness}/5</td><td class="num">${i.score}<div class="muted small">${esc(label("band", i.band))}</div></td></tr>`).join("")
      || `<tr><td colspan="8" class="empty">No incidents match these filters.</td></tr>`;
    $("#more").hidden = current.length <= shown;
    bindChartLinks($("#rows")); setQuery("incidents", state);
  }
  const form = $("#f");
  form.addEventListener("input", () => { new FormData(form).forEach((v, k) => { state[k] = v; }); shown = 100; render(); });
  setupFilters(form, () => {
    keys.forEach((k) => { state[k] = ""; });
    shown = 100;
    render();
  });
  $("#incident-sort").addEventListener("change", (event) => {
    [state.sort, state.dir] = event.target.value.split("-");
    render();
  });
  $$("[data-sort]", main).forEach((b) => b.addEventListener("click", () => { state.dir = state.sort === b.dataset.sort && state.dir !== "desc" ? "desc" : ""; state.sort = b.dataset.sort; render(); }));
  $("#more").addEventListener("click", () => { shown += 200; render(); });
  $("#json").addEventListener("click", () => download("uap-incidents.json", JSON.stringify(current, null, 1), "application/json"));
  $("#csv").addEventListener("click", () => {
    const cols = ["id", "report", "title", "date", "date_text", "date_precision", "place", "lat", "lon", "place_precision", "country", "shape", "modes", "witnesses", "witness_count", "status", "hynek", "explanation", "likelihood", "strangeness", "score", "band", "agency", "media", "event", "accounts", "repeat", "snippet"];
    const cell = (v) => `"${String(Array.isArray(v) ? v.join("; ") : v ?? "").replace(/"/g, '""')}"`;
    download("uap-incidents.csv", [cols.join(",")].concat(current.map((i) => cols.map((c) => cell(i[c])).join(","))).join("\n"), "text/csv");
  });
  render();
}
function download(name, text, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- entities ---------- */
function viewEntities(main, params) {
  const ent = App.index.entities;
  const tabs = [["people", "People"], ["organizations", "Organizations"], ["programs", "Programs and projects"], ["equipment", "Aircraft and equipment"]];
  const state = { tab: params.get("tab") || "people", q: params.get("q") || "", open: params.get("open") || "" };
  main.innerHTML = `<h1>People and organizations</h1><p class="muted" style="margin:6px 0 16px">Names as they appear in the records, with the reports that mention them. Spelling follows the documents; the same person may appear under more than one form.</p>
    <div class="tabs">${tabs.map(([k, l]) => `<button data-tab="${k}">${l} (${fmt(ent[k].length)})</button>`).join("")}</div>
    <form class="filters" id="f"><label>Filter names<input type="search" name="q" value="${esc(state.q)}"></label></form><div id="out"></div>`;
  function render() {
    $$("[data-tab]", main).forEach((b) => b.classList.toggle("on", b.dataset.tab === state.tab));
    const rows = ent[state.tab].filter((e) => !state.q || matchesText(`${e.name} ${e.role || ""} ${e.org || ""}`.toLowerCase(), state.q)).slice(0, 400);
    $("#out").innerHTML = `<div class="tablewrap"><table><thead><tr><th>Name</th>${state.tab === "people" ? "<th>Role / affiliation</th>" : ""}<th class="num">Reports</th><th>Mentioned in</th></tr></thead><tbody>${rows.map((e) => `<tr>
      <td><b>${esc(e.name)}</b></td>${state.tab === "people" ? `<td>${esc([e.role, e.org].filter(Boolean).join(" — "))}</td>` : ""}<td class="num">${e.reports.length}</td>
      <td class="small">${e.reports.slice(0, state.open === e.name ? 999 : 4).map((id) => { const r = App.reportById.get(id); return r ? `<a href="#/report/${encodeURIComponent(id)}">${esc(r.title)}</a>` : ""; }).filter(Boolean).join(" · ")}${e.reports.length > 4 && state.open !== e.name ? ` · <a href="#" data-open="${esc(e.name)}">+${e.reports.length - 4} more</a>` : ""}</td></tr>`).join("")
      || `<tr><td colspan="4" class="empty">Nothing matches.</td></tr>`}</tbody></table></div>`;
    $$("[data-open]", main).forEach((a) => a.addEventListener("click", (ev) => { ev.preventDefault(); state.open = a.dataset.open; render(); }));
    setQuery("entities", { tab: state.tab === "people" ? "" : state.tab, q: state.q });
  }
  $$("[data-tab]", main).forEach((b) => b.addEventListener("click", () => { state.tab = b.dataset.tab; render(); }));
  $("#f").addEventListener("input", (ev) => { state.q = ev.target.value; render(); });
  $("#f").addEventListener("submit", (ev) => ev.preventDefault());
  render();
}

/* ---------- full-text search ---------- */
async function loadShards(progress) {
  if (App.shards) return App.shards;
  const out = [], list = App.index.search_shards || [];
  for (let n = 0; n < list.length; n++) { progress(n, list.length); out.push(...(await (await fetch(list[n])).json())); }
  App.shards = out; return out;
}
function viewSearch(main, params) {
  const state = { q: params.get("q") || "" };
  main.innerHTML = `<h1>Full-text search</h1><p class="muted" style="margin:6px 0 16px">Searches the extracted text of every page and transcript (${fmt(App.index.stats.pages)} pages). The text is downloaded on first use. Use quotes for an exact phrase.</p>
    <form class="filters" id="f"><label>Search the page text<input type="search" name="q" value="${esc(state.q)}" placeholder='e.g. "green fireball" or Kirtland'></label><button class="btn primary">Search</button></form><div id="out"></div>`;
  async function run() {
    const out = $("#out"); const q = state.q.trim(); setQuery("search", state);
    if (q.length < 3) { out.innerHTML = `<p class="empty">Enter at least three characters.</p>`; return; }
    let pages;
    try { pages = await loadShards((n, t) => { out.innerHTML = `<p class="loading">Loading page text… ${n}/${t}</p>`; }); }
    catch (e) { out.innerHTML = `<p class="empty">The page text could not be loaded (${esc(e.message)}).</p>`; return; }
    const phrases = []; const rest = q.replace(/"([^"]+)"/g, (_, p) => { phrases.push(p.toLowerCase()); return " "; });
    const terms = phrases.concat(rest.toLowerCase().split(/\s+/).filter((w) => w.length > 1));
    const hits = [];
    for (const p of pages) {
      const low = p.t.toLowerCase(); let score = 0, first = -1;
      for (const term of terms) { const at = low.indexOf(term); if (at < 0) { score = 0; break; } if (first < 0 || at < first) first = at; let c = 0, i = at; while (i >= 0 && c < 20) { c++; i = low.indexOf(term, i + term.length); } score += c; }
      if (score) hits.push({ p, score, first });
    }
    hits.sort((a, b) => b.score - a.score);
    const reports = new Set(hits.map((h) => h.p.r));
    const re = new RegExp("(" + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
    out.innerHTML = `<div class="resultbar"><span>${fmt(hits.length)} page${hits.length === 1 ? "" : "s"} in ${fmt(reports.size)} report${reports.size === 1 ? "" : "s"}${hits.length > 200 ? " — showing the best 200" : ""}</span></div>
      <div class="panel hitlist" style="padding:0">${hits.slice(0, 200).map(({ p, first }) => {
        const r = App.reportById.get(p.r); const start = Math.max(0, first - 110); const snip = (start ? "…" : "") + p.t.slice(start, first + 230).replace(/\s+/g, " ") + "…";
        return `<a href="#/report/${encodeURIComponent(p.r)}?page=${p.p}&find=${encodeURIComponent(terms[0])}"><b>${esc(r ? r.title : p.r)}</b> <span class="muted small">· ${esc(p.l)}</span><div class="snip">${esc(snip).replace(re, "<mark>$1</mark>")}</div></a>`;
      }).join("") || `<p class="empty">No page contains all of those terms.</p>`}</div>`;
  }
  $("#f").addEventListener("submit", (ev) => { ev.preventDefault(); state.q = new FormData(ev.target).get("q"); run(); });
  if (state.q) run();
}

/* ---------- methods ---------- */
function viewAbout(main) {
  const q = App.index.quality;
  main.innerHTML = `<h1>Methods and limits</h1>
  <section class="panel prose" style="margin-top:16px"><h2>How this was built</h2>
    <p><b>1. Collection.</b> Files are downloaded from the Department of War PURSUE release manifest and checked for completeness (size, file signature, checksum). ${fmt(App.index.stats.reports)} files are analysed here${q.pending_sources ? `; ${q.pending_sources} more are awaiting analysis` : ""}.</p>
    <p><b>2. Text extraction.</b> Every scanned page is transcribed by a vision language model, which also notes handwriting, redactions, markings and pictures. Embedded text layers in scans are not trusted. If the primary model fails, a second local model is tried, then Tesseract OCR, then the embedded text layer; the path used is recorded per page. Video is sampled into frames that are described by the model; audio is transcribed in full, with official captions used where the publisher provides them.</p>
    <p><b>3. Analysis.</b> The whole text of each file is read in page-aligned parts — nothing is sampled. Each part is mined for constituent records, incidents, people, organizations and key passages, then a file-level report is written. Quoted passages are checked against the extracted page text and labelled exact or approximate; quotes that cannot be found in the page text are not shown.</p>
    <p><b>4. Consistency checks.</b> Each machine-assigned label is checked against the facts recorded beside it, by fixed rules rather than a model. ${q.corrections ? `In this build they changed ${fmt(q.corrections.status || 0)} statuses, ${fmt(q.corrections.hynek || 0)} Hynek classes, ${fmt(q.corrections.dates || 0)} dates and ${fmt(q.corrections.disposition || 0)} file dispositions. ` : ""}An incident is “unidentified” only where the record states that conclusion or the publisher designates the case unresolved; a report with no recorded evaluation is “no evaluation in the record”. A Hynek class must agree with the recorded light and sensors. A camera or system default timestamp (such as 12/31/99) is not used as a date. A likelihood is shown only for a named explanation. A file that bundles incidents is labelled as containing incidents rather than given one disposition.</p>
    <p><b>5. Normalisation.</b> Dates are parsed conservatively (impossible dates are dropped, not guessed). Places are matched to a gazetteer. A position is <em>confirmed</em> when the named place is found in the gazetteer or the record prints coordinates; <em>estimated</em> when it rests on approximate coordinates supplied by the model for a place the gazetteer does not hold, checked only against the stated state or country; otherwise a state or country centroid. Related reports are linked with text embeddings.</p>
    <p><b>6. Repeat accounts.</b> The same event is often reported in several files. Accounts are treated as one event when their texts match closely, their dates agree and their places do not conflict, with at most one account per file. Every account stays listed; the overview counts each event once, using its best-documented account${q.repeat_accounts != null ? ` (${fmt(q.repeat_accounts)} repeat accounts in this build)` : ""}. The matching is approximate, so the count of distinct incidents is an estimate.</p>
    <p><b>7. Connections.</b> Incidents are connected only by explicit factors, each stated on the link: same time and place (within a day and 150 km), matching description (same shape and colour within a week and 800 km), the same account in another file (the repeat accounts above), a named person, or a mission or vessel. Text similarity alone never connects two incidents.</p></section>
  <section class="panel"><h2>Scales used in the reports</h2><dl class="kv">
    <dt>Disposition</dt><dd>The analyst's reading of the file: explained in the record, likely explained, insufficient information, unexplained in the record, contains incidents (a compilation, study or correspondence file whose incidents are assessed one by one rather than as a whole), or not a sighting record. "Unexplained in the record" means the file offers no resolution — not that the event is anomalous.</dd>
    <dt>Status in record</dt><dd>What the record itself concludes about an incident, kept separate from the analyst assessment: identified, probably identified, unidentified (the record says so, or the publisher designates the case unresolved), insufficient information, or no evaluation in the record. Most reports were filed without an evaluation; that is not the same as officially unidentified.</dd>
    <dt>Likelihood wording</dt><dd>How likely the named conventional explanation is to be correct; not given when no explanation is identified. Almost no chance (1–5%), very unlikely (5–20%), unlikely (20–45%), roughly even chance (45–55%), likely (55–80%), very likely (80–95%), almost certain (95–99%) — the intelligence-community estimative scale.</dd>
    <dt>Hynek class</dt><dd>Nocturnal light (a distant light at night), daylight disc (a distant object in daylight, of any shape), radar-visual (radar with visual confirmation), and close encounters of the first (within about 150 m), second (physical effects) and third (occupants) kind. The first three are checked against the recorded light and sensors.</dd>
    <dt>Vallée class and SVP</dt><dd>Type AN (anomaly), FB (fly-by), MA (manoeuvre) or CE (close encounter), each 1–5. SVP rates source reliability, site visit and possible explanations 0–4 each; a higher last digit means fewer natural explanations fit.</dd>
    <dt>Admiralty code</dt><dd>Source reliability A (completely reliable) to F (cannot be judged); information credibility 1 (confirmed) to 6 (cannot be judged). The two are rated separately.</dd>
    <dt>Strangeness</dt><dd>1–5: how hard the incident <em>as reported</em> is to reconcile with known phenomena. It does not measure how reliable the report is.</dd>
    <dt>Documentation strength</dt><dd>0–100, computed (not model-judged) from four 25-point components: sensing (instrument data, visual plus instrument), witnesses (number, trained observers, first-hand), specificity (date, time, place, duration, description) and documentation (verified quotes, official action, instrument measurements, physical evidence). It measures how well an incident is documented, not how unusual it is.</dd>
    <dt>Claimed characteristics</dt><dd>The so-called "five observables" are a popular framing, not an official standard. They are listed only when the record itself makes the claim, with whether it rests on a witness estimate or an instrument.</dd></dl></section>
  <section class="panel prose"><h2>Limits</h2><ul class="tight">
    <li>Everything here is a machine-generated research aid. Check the cited page of the original file before quoting or relying on a claim.</li>
    <li>Transcription of poor scans, handwriting and teletype can be wrong; redacted text is never guessed.</li>
    <li>Sizes, speeds and altitudes in the records are usually witness estimates.</li>
    <li>Map positions are often approximate — estimated positions especially — and may mark the observer rather than the object.</li>
    <li>Counts depend on how files bundle or repeat incidents. Repeat accounts are matched automatically and imperfectly: some repeats are missed and a few distinct sightings may be merged.</li>
    <li>The corpus overview is written by a model from per-file summaries and corpus statistics. Its figures are checked against the data at build time, but its wording is a summary, not a finding.</li></ul></section>
  ${App.index.pending.length ? `<section class="panel"><h2>Awaiting analysis</h2><ul class="tight">${App.index.pending.map((p) => `<li>${esc(p.title)} <span class="muted">(${esc(p.media)}, ${esc(p.agency)})</span></li>`).join("")}</ul></section>` : ""}`;
}

/* ---------- boot ---------- */
async function boot() {
  tip.el = $("#tip");
  try {
    const res = await fetch("data/index.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    App.index = await res.json();
  } catch (err) {
    $("#main").innerHTML = `<p class="empty">The corpus index could not be loaded (${esc(err.message)}).<br>If you opened this file directly, serve the folder instead: <code>python3 -m http.server 8000 --directory dashboard</code></p>`;
    return;
  }
  App.index.reports.forEach((r) => App.reportById.set(r.id, r));
  App.index.incidents.forEach((i) => { (App.incidentsByReport.get(i.report) || App.incidentsByReport.set(i.report, []).get(i.report)).push(i); });
  $("#generated").textContent = `Data built ${dateLabel(App.index.generated.slice(0, 10))}.`;
  setupHeader();
  window.addEventListener("hashchange", route);
  route();
}
Object.assign(window, { App, $, $$, esc, fmt, cap, label, badge, dateLabel, bindTips, bindChartLinks, download, LABELS, COLORS, POSITION });
boot();
