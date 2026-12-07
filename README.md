# Live Weather Dashboard

A responsive weather website built with plain HTML, CSS and JavaScript. Search for any city to see the current temperature.

## Features

- Search any city and see current temperature, conditions and a 5-day forecast
- Weather icons drawn as SVG, with plain text labels (Clear sky, Rain, Thunderstorm, and so on)
- Debounced city suggestions while typing, with keyboard support (arrow keys, Enter, Escape)
- Input validation with friendly messages for empty, too-short and invalid names
- Clear states for loading, city not found, network problem, timeout and success
- Remembers your last searched city using `localStorage`
- Page background changes with the current weather
- Responsive layout that works on phones, tablets and desktops
- Safe rendering: all text is added with `textContent`, never `innerHTML`

## Built with

- HTML5, CSS3 and vanilla JavaScript
- Fetch API with `async`/`await`
- Open-Meteo Geocoding API and Forecast API

## Project structure
weather-dashboard/
├── index.html          Page structure: form, status area, current card, forecast area
├── css/
│   └── style.css       Responsive layout and weather-tinted background
└── js/
    ├── config.js       API URLs, limits and the weather-code table
    ├── api.js          findCity, getWeather and the fetch wrapper with error handling
    ├── ui.js           DOM rendering, SVG icons and the suggestions list
    └── app.js          Validation, debounce, loading flow and localStorage
