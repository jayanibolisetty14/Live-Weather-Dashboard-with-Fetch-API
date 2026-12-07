/* =========================================================
   api.js - talks to the Open-Meteo APIs (no key needed)
   ========================================================= */

/* An error whose message is safe to show to the user */
class AppError extends Error {
  constructor(message, kind) {
    super(message);
    this.name = "AppError";
    this.kind = kind; // "network" | "timeout" | "http" | "data" | "not-found"
  }
}

/* Build a URL; URLSearchParams runs encodeURIComponent-style encoding for us */
function buildUrl(base, params) {
  const query = new URLSearchParams(params);
  return base + "?" + query.toString();
}

/* fetch + timeout + response.ok check + friendly errors */
async function fetchJSON(url) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(function () {
    timedOut = true;
    controller.abort();
  }, CONFIG.TIMEOUT_MS);

  let res;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new AppError("The request took too long. Please try again.", "timeout");
    }
    // fetch only rejects when the network itself fails
    throw new AppError("Network problem. Check your internet connection and try again.", "network");
  } finally {
    clearTimeout(timer);
  }

  // Always check response.ok before reading the JSON
  if (!res.ok) {
    if (res.status === 429) {
      throw new AppError("Too many requests. Wait a minute, then try again.", "http");
    }
    throw new AppError("The weather service is not responding (error " + res.status + ").", "http");
  }

  try {
    return await res.json();
  } catch (err) {
    throw new AppError("The weather service sent an unreadable reply. Please try again.", "data");
  }
}

const API = {
  /* Search the geocoding API. Returns an array of simple city objects. */
  async searchCities(name, count) {
    const url = buildUrl(CONFIG.GEOCODING_URL, {
      name: name,
      count: count,
      language: "en",
      format: "json",
    });
    const data = await fetchJSON(url);
    const results = Array.isArray(data.results) ? data.results : [];
    return results.map(function (c) {
      return {
        name: c.name,
        country: c.country || "",
        region: c.admin1 || "",
        lat: c.latitude,
        lon: c.longitude,
      };
    });
  },

  /* First match for a name, or a friendly "not found" error */
  async findCity(name) {
    const cities = await API.searchCities(name, 1);
    if (!cities.length) {
      throw new AppError("City not found. Check the spelling or try a nearby larger city.", "not-found");
    }
    return cities[0];
  },

  /* Current temperature + weather code and daily max/min for 5 days */
  async getWeather(lat, lon) {
    const url = buildUrl(CONFIG.FORECAST_URL, {
      latitude: lat,
      longitude: lon,
      current: "temperature_2m,weather_code",
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      forecast_days: CONFIG.FORECAST_DAYS,
      timezone: "auto",
    });
    const data = await fetchJSON(url);

    // Make sure the reply has the shape we expect before using it
    const d = data && data.daily;
    if (!data || !data.current || !d || !Array.isArray(d.time)) {
      throw new AppError("The forecast came back incomplete. Please try again.", "data");
    }

    const days = d.time.map(function (date, i) {
      return {
        date: date, // "YYYY-MM-DD" in the city's own time zone
        code: d.weather_code[i],
        max: d.temperature_2m_max[i],
        min: d.temperature_2m_min[i],
      };
    });

    return {
      current: {
        temp: data.current.temperature_2m,
        code: data.current.weather_code,
      },
      days: days,
    };
  },
};
