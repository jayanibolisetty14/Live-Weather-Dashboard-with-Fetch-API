/* =========================================================
   ui.js - everything that touches the page (DOM injection)
   All user/API text goes in with textContent, never innerHTML.
   ========================================================= */

const UI = (function () {
  const els = {
    form: document.getElementById("form"),
    input: document.getElementById("city"),
    button: document.getElementById("submit"),
    status: document.getElementById("status"),
    current: document.getElementById("current"),
    forecastSection: document.getElementById("forecast-section"),
    forecast: document.getElementById("forecast"),
    suggestions: document.getElementById("suggestions"),
  };

  let loading = false;
  let currentSuggestions = [];
  let activeIndex = -1;

  /* ---------- small helpers ---------- */

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function cityLabel(c) {
    const parts = [c.name];
    if (c.region && c.region !== c.name) parts.push(c.region);
    if (c.country) parts.push(c.country);
    return parts.join(", ");
  }

  function formatTemp(value) {
    if (typeof value !== "number") return "--";
    return Math.round(value) + "\u00B0";
  }

  /* "2026-12-06" -> local Date (avoids the UTC off-by-one-day bug) */
  function parseDate(iso) {
    const p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  /* ---------- weather icons (inline SVG built with the DOM) ---------- */

  const SVG_NS = "http://www.w3.org/2000/svg";
  const CLOUD_PATH = "M18 46a9 9 0 0 1-1-17.95A13 13 0 0 1 42 25a10 10 0 0 1 4 21z";

  function svg(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  function rays(cx, cy, r1, r2) {
    const g = svg("g", { class: "ic-ray" });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.appendChild(svg("line", {
        x1: (cx + Math.cos(a) * r1).toFixed(1), y1: (cy + Math.sin(a) * r1).toFixed(1),
        x2: (cx + Math.cos(a) * r2).toFixed(1), y2: (cy + Math.sin(a) * r2).toFixed(1),
      }));
    }
    return g;
  }

  function cloud(cls) { return svg("path", { d: CLOUD_PATH, class: cls || "ic-cloud" }); }

  const ICONS = {
    sun: function () {
      return [svg("circle", { cx: 32, cy: 32, r: 11, class: "ic-sun" }), rays(32, 32, 16, 23)];
    },
    partly: function () {
      return [
        svg("circle", { cx: 24, cy: 24, r: 9, class: "ic-sun" }),
        rays(24, 24, 13, 18),
        svg("g", { transform: "translate(8 8) scale(.85)" }, [cloud()]),
      ];
    },
    cloud: function () { return [cloud()]; },
    rain: function () {
      const drops = svg("g", { class: "ic-drop" });
      [22, 32, 42].forEach(function (x) {
        drops.appendChild(svg("line", { x1: x, y1: 50, x2: x - 3, y2: 58 }));
      });
      return [cloud(), drops];
    },
    snow: function () {
      const flakes = svg("g", { class: "ic-snow" });
      [[22, 54], [32, 58], [42, 54]].forEach(function (p) {
        flakes.appendChild(svg("circle", { cx: p[0], cy: p[1], r: 2.6 }));
      });
      return [cloud(), flakes];
    },
    storm: function () {
      return [
        cloud("ic-cloud ic-dark"),
        svg("polygon", { points: "35,42 26,54 32,54 29,63 41,48 35,48", class: "ic-bolt" }),
      ];
    },
    fog: function () {
      const lines = svg("g", { class: "ic-fog" });
      [24, 34, 44].forEach(function (y, i) {
        lines.appendChild(svg("line", { x1: 12 + i * 3, y1: y, x2: 52 - i * 3, y2: y }));
      });
      return [lines];
    },
  };

  function createIcon(name) {
    const root = svg("svg", {
      viewBox: "0 0 64 64", class: "wx-icon", "aria-hidden": "true", focusable: "false",
    });
    (ICONS[name] || ICONS.cloud)().forEach(function (n) { root.appendChild(n); });
    return root;
  }

  /* ---------- status, loading ---------- */

  /* type: "" | "loading" | "error" | "success" */
  function setStatus(message, type) {
    els.status.textContent = message;
    els.status.className = "status" + (type ? " is-" + type : "");
  }

  function setLoading(isLoading) {
    loading = isLoading;
    els.button.disabled = isLoading;
    els.button.textContent = isLoading ? "Loading\u2026" : "Get weather";
    document.getElementById("app").setAttribute("aria-busy", String(isLoading));
  }

  function isLoading() { return loading; }

  /* ---------- results ---------- */

  function clearResults() {
    els.current.replaceChildren();
    els.current.hidden = true;
    els.forecast.replaceChildren();
    els.forecastSection.hidden = true;
    document.body.dataset.sky = "default";
  }

  function skyFor(icon) {
    return { sun: "clear", partly: "clear", cloud: "cloud", fog: "cloud",
             rain: "rain", snow: "snow", storm: "storm" }[icon] || "default";
  }

  function renderCurrent(city, current) {
    const info = describeWeather(current.code);

    const left = make("div", "current-main");
    left.appendChild(make("h2", "current-city", city.name));
    const where = [city.region && city.region !== city.name ? city.region : "", city.country]
      .filter(Boolean).join(", ");
    if (where) left.appendChild(make("p", "current-where", where));
    left.appendChild(make("p", "current-temp", formatTemp(current.temp) + "C"));
    left.appendChild(make("p", "current-label", info.label));

    const right = make("div", "current-icon");
    right.appendChild(createIcon(info.icon));

    els.current.replaceChildren(left, right);
    els.current.hidden = false;
    document.body.dataset.sky = skyFor(info.icon);
  }

  function renderForecast(days) {
    const cards = days.map(function (day, i) {
      const info = describeWeather(day.code);
      const date = parseDate(day.date);

      const card = make("article", "day");
      card.appendChild(make("h3", "day-name",
        i === 0 ? "Today" : date.toLocaleDateString(undefined, { weekday: "short" })));
      card.appendChild(make("p", "day-date",
        date.toLocaleDateString(undefined, { day: "numeric", month: "short" })));
      card.appendChild(createIcon(info.icon));
      card.appendChild(make("p", "day-label", info.label));

      const temps = make("p", "day-temps");
      temps.appendChild(make("span", "hi", formatTemp(day.max)));
      temps.appendChild(make("span", "lo", formatTemp(day.min)));
      card.appendChild(temps);
      return card;
    });
    els.forecast.replaceChildren.apply(els.forecast, cards);
    els.forecastSection.hidden = false;
  }

  /* ---------- suggestions (autocomplete list) ---------- */

  function hideSuggestions() {
    currentSuggestions = [];
    activeIndex = -1;
    els.suggestions.replaceChildren();
    els.suggestions.hidden = true;
    els.input.setAttribute("aria-expanded", "false");
    els.input.removeAttribute("aria-activedescendant");
  }

  function renderSuggestions(cities, onPick) {
    if (!cities.length) { hideSuggestions(); return; }
    currentSuggestions = cities;
    activeIndex = -1;

    const items = cities.map(function (c, i) {
      const li = make("li", "", cityLabel(c));
      li.id = "suggestion-" + i;
      li.setAttribute("role", "option");
      // mousedown (not click) so the input does not lose focus first
      li.addEventListener("mousedown", function (e) { e.preventDefault(); onPick(c); });
      return li;
    });
    els.suggestions.replaceChildren.apply(els.suggestions, items);
    els.suggestions.hidden = false;
    els.input.setAttribute("aria-expanded", "true");
  }

  function suggestionsVisible() { return !els.suggestions.hidden; }

  function moveActive(delta) {
    const n = currentSuggestions.length;
    if (!n) return;
    if (activeIndex === -1) activeIndex = delta > 0 ? 0 : n - 1;
    else activeIndex = (activeIndex + delta + n) % n;
    Array.prototype.forEach.call(els.suggestions.children, function (li, i) {
      li.setAttribute("aria-selected", String(i === activeIndex));
    });
    els.input.setAttribute("aria-activedescendant", "suggestion-" + activeIndex);
  }

  function getActiveSuggestion() {
    return activeIndex >= 0 ? currentSuggestions[activeIndex] : null;
  }

  return {
    els: els,
    cityLabel: cityLabel,
    setStatus: setStatus,
    setLoading: setLoading,
    isLoading: isLoading,
    clearResults: clearResults,
    renderCurrent: renderCurrent,
    renderForecast: renderForecast,
    renderSuggestions: renderSuggestions,
    hideSuggestions: hideSuggestions,
    suggestionsVisible: suggestionsVisible,
    moveActive: moveActive,
    getActiveSuggestion: getActiveSuggestion,
  };
})();
