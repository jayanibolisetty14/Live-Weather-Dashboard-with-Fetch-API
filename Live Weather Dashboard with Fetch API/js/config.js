/* =========================================================
   config.js - every URL, limit and weather code in one place
   ========================================================= */

const CONFIG = {
  // Keep API URLs together so they are easy to change
  GEOCODING_URL: "https://geocoding-api.open-meteo.com/v1/search",
  FORECAST_URL: "https://api.open-meteo.com/v1/forecast",

  STORAGE_KEY: "weatherDashboard.lastCity",
  FORECAST_DAYS: 5,
  SUGGESTION_COUNT: 5,

  DEBOUNCE_MS: 400,    // wait for typing to pause before asking for suggestions
  TIMEOUT_MS: 10000,   // give up on a request after 10 seconds

  MIN_QUERY: 2,
  MAX_QUERY: 60,
};

/* Weather codes (WMO) -> plain text label + icon name.
   Labels are text only (no emoji). Icons are drawn in ui.js. */
const WEATHER_CODES = {
  0:  { label: "Clear sky",             icon: "sun" },
  1:  { label: "Mainly clear",          icon: "sun" },
  2:  { label: "Partly cloudy",         icon: "partly" },
  3:  { label: "Overcast",              icon: "cloud" },
  45: { label: "Fog",                   icon: "fog" },
  48: { label: "Freezing fog",          icon: "fog" },
  51: { label: "Light drizzle",         icon: "rain" },
  53: { label: "Drizzle",               icon: "rain" },
  55: { label: "Heavy drizzle",         icon: "rain" },
  56: { label: "Freezing drizzle",      icon: "rain" },
  57: { label: "Heavy freezing drizzle", icon: "rain" },
  61: { label: "Light rain",            icon: "rain" },
  63: { label: "Rain",                  icon: "rain" },
  65: { label: "Heavy rain",            icon: "rain" },
  66: { label: "Freezing rain",         icon: "rain" },
  67: { label: "Heavy freezing rain",   icon: "rain" },
  71: { label: "Light snow",            icon: "snow" },
  73: { label: "Snow",                  icon: "snow" },
  75: { label: "Heavy snow",            icon: "snow" },
  77: { label: "Snow grains",           icon: "snow" },
  80: { label: "Light showers",         icon: "rain" },
  81: { label: "Showers",               icon: "rain" },
  82: { label: "Violent showers",       icon: "rain" },
  85: { label: "Snow showers",          icon: "snow" },
  86: { label: "Heavy snow showers",    icon: "snow" },
  95: { label: "Thunderstorm",          icon: "storm" },
  96: { label: "Thunderstorm with hail", icon: "storm" },
  99: { label: "Severe thunderstorm with hail", icon: "storm" },
};

/* Safe lookup: unknown codes never break the page */
function describeWeather(code) {
  return WEATHER_CODES[code] || { label: "Unknown conditions", icon: "cloud" };
}
