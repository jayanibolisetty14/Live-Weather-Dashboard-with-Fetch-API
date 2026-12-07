# Live Weather Dashboard

Search for a city and see live conditions plus a 5-day forecast.
Built with plain HTML, CSS and JavaScript (fetch + async/await). Data comes from the free
[Open-Meteo](https://open-meteo.com/) Geocoding and Forecast APIs - no API key needed.

## Run it in VS Code
1. Unzip the folder and open it in VS Code (File > Open Folder).
2. Install the **Live Server** extension (VS Code will suggest it).
3. Right-click `index.html` > **Open with Live Server**.

(Opening `index.html` directly also works, but Live Server is recommended.)

## Publish with GitHub Pages
1. Create a GitHub repository and upload all files (keep `index.html` in the root).
2. Repository **Settings > Pages > Build and deployment**: Source = *Deploy from a branch*, branch = `main`, folder = `/ (root)`.
3. After a minute your live link appears at `https://<your-username>.github.io/<repo-name>/`.

## Project structure
```
index.html        page structure (form, status, current card, forecast area)
css/style.css     responsive layout and weather-tinted background
js/config.js      API URLs, limits, weather-code table
js/api.js         findCity, getWeather, fetch wrapper with timeout and errors
js/ui.js          DOM rendering (textContent only), SVG icons, suggestions
js/app.js         validation, debounce, loading flow, localStorage
```

## Requirements checklist
- [x] fetch + async/await (`api.js`, `app.js`)
- [x] Dynamic DOM injection with `textContent` (`ui.js`)
- [x] Input validation and error states (`validateCity` in `app.js`)
- [x] Loading, empty, not-found, network, timeout and success states
- [x] Button disabled while loading
- [x] Debounced city suggestions (400 ms) - no call on every key press
- [x] `response.ok` checked before `.json()`; `encodeURIComponent`-style encoding via `URLSearchParams`
- [x] All API URLs in one place (`config.js`)
- [x] Last city saved in `localStorage`
- [x] Responsive (cards become rows on phones)
- [x] Text weather labels, drawn SVG icons, no emoji
