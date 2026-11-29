/* BOL website-wide: Vienna-weather-controlled visual snow and frost.
 * Open-Meteo current conditions, central Vienna (48.2082 N, 16.3738 E).
 * No geolocation, API key, tracking, configurator or third-party snow script.
 * If current weather data is unavailable, never simulate snowfall.
 * No frost is shown on mild, snow-free days, even during winter months.
 */
(() => {
  "use strict";
  if (window.__BOL_VIENNA_WEATHER_ACTIVE) return;
  window.__BOL_VIENNA_WEATHER_ACTIVE = true;
  const stage = document.querySelector(".bol-welcome-stage, .page-header.photo-banner, .challenge-intro, .curiosity-hero, .page-header, .hero, .site-header") || document.querySelector("main");
  // We retain a season attribute for compatibility; effects depend only on live weather.
  const winterMonths = new Set([11, 12, 1, 2]);
  function updateSeason(){
    const month = Number(new Intl.DateTimeFormat("en-US", {timeZone:"Europe/Vienna",month:"numeric"}).format(new Date()));
    document.body.setAttribute("data-bol-season", winterMonths.has(month) ? "winter" : "regular");
  }
  updateSeason();
  const WEATHER_URL = "https://api.open-meteo.com/v1/forecast?latitude=48.2082&longitude=16.3738&current=temperature_2m%2Cweather_code%2Csnowfall&timezone=Europe%2FVienna&forecast_days=1";
  const REFRESH_MS = 15 * 60 * 1000;
  const STALE_MS = 30 * 60 * 1000;
  const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
  if (stage) stage.classList.add("bol-weather-anchor");
  const frostLayer = document.createElement("div");
  frostLayer.className = "bol-weather-frost-layer";
  frostLayer.setAttribute("aria-hidden", "true");
  for (const corner of ["tl","tr","bl","br"]) {
    const crystal = document.createElement("span");
    crystal.className = "bol-weather-frost-corner bol-weather-frost-corner--" + corner;
    frostLayer.appendChild(crystal);
  }
  document.body.appendChild(frostLayer);
  const snowfall = document.createElement("div");
  snowfall.className = "bol-weather-snowfall";
  snowfall.setAttribute("aria-hidden", "true");
  document.body.appendChild(snowfall);
  const status = document.createElement("span");
  status.className = "bol-weather-assistive";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  document.body.appendChild(status);

  let currentMode = "clear";
  let lastCheck = 0;
  let lastSuccess = 0;
  let requestActive = false;
  const seeded = (index, salt) => {
    let x = Math.imul(index + 1, 1103515245) ^ Math.imul(salt + 19, 12345);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967295;
  };
  function classify(current) {
    if (!current || current.temperature_2m === null || current.weather_code === null) return "clear";
    const temperature = Number(current.temperature_2m);
    const code = Number(current.weather_code);
    const snowfallCm = Number(current.snowfall);
    if (!Number.isFinite(temperature) || !Number.isFinite(code)) return "clear";
    if (SNOW_CODES.has(code) || (Number.isFinite(snowfallCm) && snowfallCm > 0)) return "snow";
    if (temperature < 0) return "frost";
    return "clear";
  }
  function prepareSnowflakes() {
    if (snowfall.childElementCount > 0) return;
    const count = window.innerWidth <= 650 ? 14 : 28;
    const glyphs = ["❄", "✻", "❅", "•", "❆", "·"];
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const flake = document.createElement("span");
      flake.className = "bol-weather-snowflake";
      flake.textContent = glyphs[i % glyphs.length];
      const size = 5 + Math.floor(seeded(i, 2) * 9);
      const duration = (14 + seeded(i, 3) * 12).toFixed(2);
      const delay = (-seeded(i, 4) * 27).toFixed(2);
      const opacity = (.16 + seeded(i, 5) * .28).toFixed(2);
      const drift = Math.round((seeded(i, 6) * 2 - 1) * 65);
      const initial = Math.round(seeded(i, 7) * 90);
      flake.style.setProperty("--flake-x", (seeded(i, 1) * 100).toFixed(2) + "%");
      flake.style.setProperty("--flake-size", size + "px");
      flake.style.setProperty("--flake-time", duration + "s");
      flake.style.setProperty("--flake-delay", delay + "s");
      flake.style.setProperty("--flake-opacity", opacity);
      flake.style.setProperty("--flake-drift", drift + "px");
      flake.style.setProperty("--flake-initial", initial + "vh");
      fragment.appendChild(flake);
    }
    snowfall.appendChild(fragment);
  }
  function display(mode) {
    if (!["clear", "frost", "snow"].includes(mode)) mode = "clear";
    if (mode === currentMode) return;
    currentMode = mode;
    document.body.setAttribute("data-vienna-weather", mode);
    snowfall.replaceChildren();
    if (mode === "snow") prepareSnowflakes();
    status.textContent = mode === "snow" ? "Vienna's current weather indicates snow. A decorative snowfall is displayed." :
      mode === "frost" ? "Vienna is below freezing without snowfall. A subtle frosted decoration is displayed." : "";
  }
  async function updateWeather() {
    updateSeason();
    const now = Date.now();
    if (requestActive || now - lastCheck < REFRESH_MS - 2000) return;
    if (document.hidden) return;
    lastCheck = now;
    requestActive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(WEATHER_URL, { method: "GET", cache: "no-store", signal: controller.signal, credentials: "omit" });
      if (!response.ok) throw new Error("Weather service unavailable");
      const json = await response.json();
      if (json.error || !json.current || !Number.isFinite(Number(json.current.temperature_2m)) ||
          !Number.isFinite(Number(json.current.weather_code))) throw new Error("Incomplete current weather");
      lastSuccess = Date.now();
      display(classify(json.current));
    } catch (_error) {
      // Never pretend that old readings are live. Keep brief network glitches discreet.
      if (!lastSuccess || Date.now() - lastSuccess > STALE_MS) display("clear");
    } finally {
      clearTimeout(timer);
      requestActive = false;
    }
  }
  document.body.setAttribute("data-vienna-weather", "clear");
  updateWeather();
  setInterval(updateWeather, REFRESH_MS);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && Date.now() - lastCheck >= REFRESH_MS - 2000) updateWeather();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted && Date.now() - lastCheck >= REFRESH_MS - 2000) updateWeather();
  });
  // Pure utility for regression testing; this is not a visitor configurator.
  window.BOLViennaWeather = Object.freeze({ classify });
})();