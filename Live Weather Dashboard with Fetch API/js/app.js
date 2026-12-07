/* =========================================================
   app.js - wires the form, validation, debounce and storage
   ========================================================= */

(function () {
  const input = UI.els.input;

  let requestId = 0;     // lets us ignore out-of-date results
  let suggestionId = 0;

  /* ---------- helpers ---------- */

  function debounce(fn, wait) {
    let timer;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  /* Returns { ok, value } or { ok:false, message } */
  function validateCity(raw) {
    // "Pune, India" -> "Pune" (the geocoder searches by city name only)
    const value = raw.split(",")[0].trim().replace(/\s+/g, " ");

    if (!value) return { ok: false, message: "Type a city name to get its weather." };
    if (value.length < CONFIG.MIN_QUERY) {
      return { ok: false, message: "Enter at least " + CONFIG.MIN_QUERY + " letters." };
    }
    if (value.length > CONFIG.MAX_QUERY) {
      return { ok: false, message: "City names are limited to " + CONFIG.MAX_QUERY + " characters." };
    }
    if (!/^[\p{L}\p{M}][\p{L}\p{M}\s.'\u2019-]*$/u.test(value)) {
      return { ok: false, message: "Use letters, spaces, hyphens or apostrophes only." };
    }
    return { ok: true, value: value };
  }

  /* localStorage can be blocked (private mode), so always guard it */
  const store = {
    save: function (city) {
      try { localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(city)); } catch (e) { /* ignore */ }
    },
    load: function () {
      try {
        const c = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY));
        if (c && typeof c.name === "string" && typeof c.lat === "number" && typeof c.lon === "number") {
          return c;
        }
      } catch (e) { /* ignore corrupt data */ }
      return null;
    },
  };

  /* ---------- main flow ---------- */

  /* getCity() resolves to {name, country, region, lat, lon} */
  async function run(getCity) {
    const id = ++requestId;
    UI.hideSuggestions();
    UI.setLoading(true);
    UI.setStatus("Loading weather\u2026", "loading");

    try {
      const city = await getCity();
      if (id !== requestId) return;

      const weather = await API.getWeather(city.lat, city.lon);
      if (id !== requestId) return;

      UI.renderCurrent(city, weather.current);
      UI.renderForecast(weather.days);
      UI.setStatus("Showing live weather for " + UI.cityLabel(city) + ".", "success");
      store.save(city);
    } catch (err) {
      if (id !== requestId) return;
      UI.clearResults();
      if (err instanceof AppError) {
        UI.setStatus(err.message, "error");
      } else {
        console.error(err);
        UI.setStatus("Something went wrong. Please try again.", "error");
      }
    } finally {
      if (id === requestId) UI.setLoading(false);
    }
  }

  function pickSuggestion(city) {
    input.value = city.name;
    run(function () { return Promise.resolve(city); });
  }

  /* ---------- events ---------- */

  UI.els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (UI.isLoading()) return; // Enter key can still submit while the button is disabled

    const active = UI.getActiveSuggestion();
    if (active) { pickSuggestion(active); return; }

    const check = validateCity(input.value);
    if (!check.ok) {
      UI.hideSuggestions();
      UI.setStatus(check.message, "error");
      input.focus();
      return;
    }
    run(function () { return API.findCity(check.value); });
  });

  /* Debounced suggestions: one request after typing pauses, not one per key */
  const fetchSuggestions = debounce(async function (query) {
    const id = ++suggestionId;
    try {
      const cities = await API.searchCities(query, CONFIG.SUGGESTION_COUNT);
      if (id !== suggestionId || UI.isLoading()) return;
      UI.renderSuggestions(cities, pickSuggestion);
    } catch (err) {
      UI.hideSuggestions(); // suggestions are optional, so fail quietly
    }
  }, CONFIG.DEBOUNCE_MS);

  input.addEventListener("input", function () {
    suggestionId++; // cancel any pending suggestion result
    const check = validateCity(input.value);
    if (UI.els.status.classList.contains("is-error")) UI.setStatus("", "");
    if (check.ok && input.value.indexOf(",") === -1) {
      fetchSuggestions(check.value);
    } else {
      UI.hideSuggestions();
    }
  });

  input.addEventListener("keydown", function (e) {
    if (!UI.suggestionsVisible()) return;
    if (e.key === "ArrowDown") { e.preventDefault(); UI.moveActive(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); UI.moveActive(-1); }
    else if (e.key === "Escape") { UI.hideSuggestions(); }
  });

  input.addEventListener("blur", function () { UI.hideSuggestions(); });

  /* ---------- start-up: restore the last city ---------- */

  const saved = store.load();
  if (saved) {
    input.value = saved.name;
    run(function () { return Promise.resolve(saved); });
  } else {
    UI.setStatus("Search for a city to see its weather.", "");
  }
})();
