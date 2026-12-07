# How I handle errors (short note for submission)

- **Empty or invalid input:** `validateCity()` trims the text and checks length (2-60) and allowed characters before any request is made, then shows a message such as "Type a city name to get its weather."
- **City not found:** the geocoding API returns no `results`; `findCity()` throws a friendly "City not found" error and the old weather is cleared.
- **Network problem:** `fetch` rejects when offline, which I catch and turn into "Network problem. Check your internet connection and try again."
- **Slow server:** an `AbortController` cancels any request after 10 seconds and shows a timeout message.
- **Bad HTTP status:** `response.ok` is checked before `.json()`; a 429 gets its own "too many requests" message.
- **Unexpected data:** the forecast reply is checked for the fields I need before rendering.
- **Race conditions:** a request counter ignores results from out-of-date searches; the button is disabled while loading.
- **Security:** all text is added with `textContent`, never `innerHTML`.
- **Storage:** `localStorage` calls are wrapped in `try/catch` and saved data is validated before use.

All error messages are plain text shown in one status area (`role="status"`) so screen readers announce them.
