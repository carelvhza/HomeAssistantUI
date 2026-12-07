/**
 * Weather Card Web Component: <ha-weather>
 * Sleek, dark card matching the dashboard theme with vibrant colored condition icons.
 */
class HAWeather extends HTMLElement {
  constructor() {
    super();
    this.latestForecast = null;
    this.latestDailyForecast = null;
    this.unsubscribeForecast = null;
    this.unsubscribeDailyForecast = null;
    this._subscribedForecastEntity = null;
    this._forecastTimer = null;
    this._windowListeners = [];
  }

  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  disconnectedCallback() {
    this.cleanupForecastSubscription();
    if (this._forecastTimer) {
      clearInterval(this._forecastTimer);
      this._forecastTimer = null;
    }
    for (const [type, fn] of this._windowListeners) {
      window.removeEventListener(type, fn);
    }
    this._windowListeners = [];
  }

  cleanupForecastSubscription() {
    for (const key of ["unsubscribeForecast", "unsubscribeDailyForecast"]) {
      if (typeof this[key] === "function") {
        try {
          this[key]();
        } catch (_err) {}
      }
      this[key] = null;
    }
    this._subscribedForecastEntity = null;
  }

  normalizeCondition(condition = "sunny") {
    const norm = String(condition || "sunny").trim().toLowerCase().replace(/[\s_]+/g, "-");
    if (norm === "partly-cloudy" || norm.includes("partly") || norm.includes("few-clouds") || norm.includes("scattered-clouds") || norm.includes("broken-clouds")) return "partlycloudy";
    if (norm === "clear-night" || norm.includes("night")) return "clear-night";
    if (norm === "lightning-rainy" || ((norm.includes("lightning") || norm.includes("thunder")) && norm.includes("rain"))) return "lightning-rainy";
    if (norm === "lightning" || norm.includes("thunder") || norm.includes("lightning")) return "lightning";
    if (norm === "snowy-rainy" || (norm.includes("snow") && norm.includes("rain")) || norm.includes("sleet") || norm.includes("freezing")) return "snowy-rainy";
    if (norm === "snowy" || norm.includes("snow")) return "snowy";
    if (norm === "hail" || norm.includes("hail")) return "hail";
    if (norm === "pouring" || norm.includes("pour")) return "pouring";
    if (norm === "rainy" || norm.includes("rain") || norm.includes("shower") || norm.includes("drizzle")) return "rainy";
    if (norm === "windy-variant" || (norm.includes("wind") && (norm.includes("cloud") || norm.includes("variant") || norm.includes("overcast")))) return "windy-variant";
    if (norm === "windy" || norm.includes("wind")) return "windy";
    if (norm === "fog" || norm.includes("fog") || norm.includes("mist") || norm.includes("haze")) return "fog";
    if (norm === "cloudy" || norm.includes("cloud") || norm.includes("overcast")) return "cloudy";
    if (norm === "exceptional" || norm.includes("extreme")) return "exceptional";
    if (norm === "sunny" || norm.includes("clear")) return "sunny";
    return norm;
  }

  formatWeatherCondition(condition = "sunny") {
    const labels = {
      "clear-night": "Clear",
      cloudy: "Cloudy",
      exceptional: "Extreme Weather",
      fog: "Fog",
      hail: "Hail",
      lightning: "Thunderstorm",
      "lightning-rainy": "Rain & Lightning",
      partlycloudy: "Partly Cloudy",
      pouring: "Heavy Rain",
      rainy: "Rainy",
      snowy: "Snowy",
      "snowy-rainy": "Snow & Rain",
      sunny: "Sunny",
      windy: "Windy",
      "windy-variant": "Windy & Cloudy"
    };
    const key = this.normalizeCondition(condition);
    if (labels[key]) return labels[key];
    return String(condition || "Sunny")
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());
  }

  isNightMode() {
    const modeEntity = window.CONFIG?.modeEntity;
    if (!modeEntity) return false;
    const stateObj = window.ha?.getState?.(modeEntity)
      || window.haStates?.get?.(modeEntity)
      || (this._lastModeState !== undefined ? { state: this._lastModeState } : null);
    if (!stateObj || stateObj.state == null) return false;
    return String(stateObj.state).trim().toLowerCase() !== "day";
  }

  getWeatherIcon(condition = "sunny", isNight = this.isNightMode()) {
    const key = this.normalizeCondition(condition);

    const icons = {
      "clear-night": `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M19.5 13.5A7.8 7.8 0 0 1 10.5 4.5a7.8 7.8 0 1 0 9 9z" fill="#a855f7" stroke="#c084fc" stroke-width="1" stroke-linejoin="round" filter="drop-shadow(0 0 6px rgba(168, 85, 247, 0.65))"/>
          <path d="M16.5 4.5v2.4M15.3 5.7h2.4" stroke="#e9d5ff" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="19.5" cy="8.5" r="0.9" fill="#e9d5ff"/>
        </svg>
      `,
      cloudy: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M18.5 13H10a3.5 3.5 0 0 1-.2-6.98A4.2 4.2 0 0 1 17.8 5.8a3.2 3.2 0 0 1 .7 7.2z" fill="#64748b"/>
          <path d="M16.5 18.5H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 15.8 9a3.8 3.8 0 0 1 .7 9.5z" fill="#94a3b8" stroke="#475569" stroke-width="0.6"/>
        </svg>
      `,
      exceptional: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M12 3.2 21 19a1.4 1.4 0 0 1-1.2 2.1H4.2A1.4 1.4 0 0 1 3 19L12 3.2z" fill="rgba(239, 68, 68, 0.22)" stroke="#ef4444" stroke-width="1.8" stroke-linejoin="round" filter="drop-shadow(0 0 6px rgba(239, 68, 68, 0.65))"/>
          <line x1="12" y1="9" x2="12" y2="14" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
          <circle cx="12" cy="17.3" r="1.1" fill="#facc15"/>
        </svg>
      `,
      fog: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 12H6.5a3.8 3.8 0 0 1-.3-7.58A4.8 4.8 0 0 1 15.5 4a3.5 3.5 0 0 1 2 8z" fill="#94a3b8"/>
          <line x1="4" y1="15" x2="20" y2="15" stroke="#60a5fa" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="5.5" y1="18" x2="18.5" y2="18" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="7" y1="21" x2="16" y2="21" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      `,
      hail: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13.5H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5a3.6 3.6 0 0 1 1.5 8.5z" fill="#64748b"/>
          <polygon points="8,15.5 9.5,17.2 8,19 6.5,17.2" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9" stroke-linejoin="round"/>
          <polygon points="12.5,16.8 14,18.5 12.5,20.3 11,18.5" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9" stroke-linejoin="round"/>
          <polygon points="16.8,15.2 18.3,17 16.8,18.8 15.3,17" fill="#e0f2fe" stroke="#38bdf8" stroke-width="0.9" stroke-linejoin="round"/>
        </svg>
      `,
      lightning: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13.5H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5a3.6 3.6 0 0 1 1.5 8.5z" fill="#64748b"/>
          <path d="m13 11.5-3.8 5.2h3.1l-1 4.5 4.8-6.1h-3.1l1-3.6z" fill="#facc15" stroke="#eab308" stroke-width="0.6" stroke-linejoin="round" filter="drop-shadow(0 0 5px rgba(250, 204, 21, 0.7))"/>
        </svg>
      `,
      "lightning-rainy": `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13.5H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5a3.6 3.6 0 0 1 1.5 8.5z" fill="#64748b"/>
          <path d="m12.8 11.5-3.5 4.8h2.8l-.9 4.2 4.4-5.7h-2.8l.9-3.3z" fill="#facc15" stroke="#eab308" stroke-width="0.6" stroke-linejoin="round" filter="drop-shadow(0 0 5px rgba(250, 204, 21, 0.7))"/>
          <line x1="7.2" y1="15.5" x2="6" y2="19.5" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="17.5" y1="15.5" x2="16.3" y2="19.5" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      `,
      partlycloudy: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <circle cx="8.5" cy="8.5" r="4" fill="#facc15" filter="drop-shadow(0 0 5px rgba(250, 204, 21, 0.7))"/>
          <g stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round">
            <line x1="8.5" y1="2.2" x2="8.5" y2="3.4"/>
            <line x1="2.2" y1="8.5" x2="3.4" y2="8.5"/>
            <line x1="4.1" y1="4.1" x2="5" y2="5"/>
            <line x1="12.9" y1="4.1" x2="12" y2="5"/>
          </g>
          <path d="M17.8 18.5H8a3.8 3.8 0 0 1-.3-7.58A4.6 4.6 0 0 1 16.5 9.8a3.4 3.4 0 0 1 1.3 8.7z" fill="#94a3b8" stroke="#475569" stroke-width="0.6"/>
        </svg>
      `,
      "partlycloudy-night": `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M12.6 10A4.8 4.8 0 0 1 7.2 4.6a4.8 4.8 0 1 0 5.4 5.4z" fill="#a855f7" stroke="#c084fc" stroke-width="0.9" stroke-linejoin="round" filter="drop-shadow(0 0 5px rgba(168, 85, 247, 0.65))"/>
          <path d="M4.2 3.8v1.6M3.4 4.6H5" stroke="#e9d5ff" stroke-width="1.1" stroke-linecap="round"/>
          <circle cx="13.2" cy="5.2" r="0.8" fill="#e9d5ff"/>
          <path d="M17.8 18.5H8a3.8 3.8 0 0 1-.3-7.58A4.6 4.6 0 0 1 16.5 9.8a3.4 3.4 0 0 1 1.3 8.7z" fill="#94a3b8" stroke="#475569" stroke-width="0.6"/>
        </svg>
      `,
      pouring: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 4.8a3.6 3.6 0 0 1 1.5 8.2z" fill="#475569" stroke="#64748b" stroke-width="0.6"/>
          <line x1="6.8" y1="14.8" x2="4.8" y2="20.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          <line x1="10.4" y1="14.8" x2="8.4" y2="21.2" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round"/>
          <line x1="14" y1="14.8" x2="12" y2="20.5" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          <line x1="17.6" y1="14.8" x2="15.6" y2="21.2" stroke="#0ea5e9" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `,
      rainy: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13.5H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5a3.6 3.6 0 0 1 1.5 8.5z" fill="#64748b"/>
          <line x1="8" y1="15.5" x2="6.8" y2="19.5" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="12.2" y1="15.5" x2="11" y2="19.5" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="16.4" y1="15.5" x2="15.2" y2="19.5" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
        </svg>
      `,
      snowy: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 4.8a3.6 3.6 0 0 1 1.5 8.2z" fill="#94a3b8"/>
          <g stroke="#e0f2fe" stroke-width="1.3" stroke-linecap="round">
            <path d="M8 15.5v3.4M6.5 16.4l3 1.7M9.5 16.4l-3 1.7"/>
            <path d="M12.5 17v3.4M11 17.9l3 1.7M14 17.9l-3 1.7"/>
            <path d="M16.8 15.5v3.4M15.3 16.4l3 1.7M18.3 16.4l-3 1.7"/>
          </g>
        </svg>
      `,
      "snowy-rainy": `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 13H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 4.8a3.6 3.6 0 0 1 1.5 8.2z" fill="#64748b"/>
          <line x1="7.8" y1="15" x2="6.6" y2="19.2" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="16.5" y1="15" x2="15.3" y2="19.2" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <g stroke="#e0f2fe" stroke-width="1.4" stroke-linecap="round">
            <path d="M12 15.6v3.8M10.4 16.6l3.2 1.8M13.6 16.6l-3.2 1.8"/>
          </g>
        </svg>
      `,
      sunny: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="5" fill="#facc15" filter="drop-shadow(0 0 8px rgba(250, 204, 21, 0.75))"/>
          <g stroke="#fbbf24" stroke-width="2" stroke-linecap="round">
            <line x1="12" y1="1.5" x2="12" y2="3.5"/>
            <line x1="12" y1="20.5" x2="12" y2="22.5"/>
            <line x1="4.6" y1="4.6" x2="6" y2="6"/>
            <line x1="18" y1="18" x2="19.4" y2="19.4"/>
            <line x1="1.5" y1="12" x2="3.5" y2="12"/>
            <line x1="20.5" y1="12" x2="22.5" y2="12"/>
            <line x1="4.6" y1="19.4" x2="6" y2="18"/>
            <line x1="18" y1="6" x2="19.4" y2="4.6"/>
          </g>
        </svg>
      `,
      windy: `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M3 9h10.5a2.3 2.3 0 1 0-2.1-3.2" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          <path d="M2 13h16a2.5 2.5 0 1 1-2.2 3.7" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
          <path d="M5 17h7.5a2 2 0 1 1-1.8 2.8" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `,
      "windy-variant": `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M16.5 12H7a3.5 3.5 0 0 1-.2-6.98A4.4 4.4 0 0 1 15 4.6a3.2 3.2 0 0 1 1.5 7.4z" fill="#94a3b8"/>
          <path d="M3 15.5h14.5a2.2 2.2 0 1 1-2 3.1" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>
          <path d="M5 19.5h8.5a1.8 1.8 0 1 1-1.6 2.5" stroke="#60a5fa" stroke-width="1.9" stroke-linecap="round"/>
        </svg>
      `
    };

    if (key === "partlycloudy" && isNight) {
      return icons["partlycloudy-night"];
    }
    return icons[key] || icons.sunny;
  }

  render() {
    this.innerHTML = // html
    `<div class="weather-card">
        <div class="weather-main">
          <div class="weather-header">
            <div class="weather-icon-wrapper" id="weather-icon-box">
              ${this.getWeatherIcon("sunny")}
            </div>
            <div>
              <div class="weather-condition" id="weather-condition">Clear</div>
              <div class="weather-later" id="weather-later">--</div>
              <div class="weather-tomorrow" id="weather-tomorrow">--: --</div>
            </div>
          </div>

          <div class="weather-temp-section">
            <div class="weather-temp" id="weather-temp">--.-°C</div>
            <div class="weather-humidity">
              <span id="weather-humidity" class="straight-flex">💧 --%</span>
            </div>
          </div>
        </div>

        <div class="weather-details-bar">
          <div class="weather-detail-item" id="weather-rain-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="16" x2="7" y2="20" stroke-linecap="round"/>
              <line x1="12" y1="16" x2="11" y2="20" stroke-linecap="round"/>
              <line x1="16" y1="16" x2="15" y2="20" stroke-linecap="round"/>
              <path d="M17.5 14H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5.5a4 4 0 0 1 3.5 3.8A3.5 3.5 0 0 1 17.5 14z"/>
            </svg>
            <span id="weather-rain-val">0.0</span>
          </div>

          <div class="weather-detail-item" id="weather-pressure-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
            </svg>
            <span id="weather-pressure-val">1013</span>
          </div>

          <div class="weather-detail-item" id="weather-wind-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>
            </svg>
            <span id="weather-wind-val">0.0 @ 0</span>
          </div>
        </div>
      </div>
    `;
  }

  pickForecastEntry(forecast, nowMs = Date.now()) {
    if (!Array.isArray(forecast) || forecast.length === 0) return null;
    const valid = forecast.filter((item) => item && item.condition);
    if (valid.length === 0) return null;

    const targetMs = nowMs + 3 * 60 * 60 * 1000;
    const minHorizonMs = nowMs + 45 * 60 * 1000;

    const timed = valid
      .map((item) => ({ item, timeMs: Date.parse(item.datetime) }))
      .filter((entry) => Number.isFinite(entry.timeMs));

    if (timed.length === 0) {
      return valid[1] || valid[0];
    }

    const candidates = timed.filter((entry) => entry.timeMs >= minHorizonMs);
    const pool = candidates.length > 0
      ? candidates
      : timed.filter((entry) => entry.timeMs > nowMs);

    if (pool.length === 0) {
      return timed[timed.length - 1].item;
    }

    let best = pool[0];
    let bestDelta = Math.abs(best.timeMs - targetMs);
    for (let i = 1; i < pool.length; i++) {
      const delta = Math.abs(pool[i].timeMs - targetMs);
      if (delta < bestDelta) {
        best = pool[i];
        bestDelta = delta;
      }
    }
    return best.item;
  }

  isSameLocalDay(d1, d2) {
    return d1.getFullYear() === d2.getFullYear()
      && d1.getMonth() === d2.getMonth()
      && d1.getDate() === d2.getDate();
  }

  getNextDay(now = new Date()) {
    now.setDate(now.getDate() + 1);
    return now.toLocaleDateString(undefined, { weekday: 'short' });;
  }

  pickTomorrowEntry(dailyForecast, hourlyForecast = null, nowMs = Date.now()) {
    const tomorrowDate = new Date(nowMs);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);

    const endOfToday = new Date(nowMs);
    endOfToday.setHours(23, 59, 59, 999);

    const validDaily = Array.isArray(dailyForecast)
      ? dailyForecast.filter((item) => item && item.condition)
      : [];
    if (validDaily.length > 0) {
      const timedDaily = validDaily
        .map((item) => ({ item, timeMs: Date.parse(item.datetime) }))
        .filter((entry) => Number.isFinite(entry.timeMs));

      if (timedDaily.length === 0) {
        return validDaily[1] || validDaily[0];
      }
      const exactDay = timedDaily.find((entry) => this.isSameLocalDay(new Date(entry.timeMs), tomorrowDate));
      if (exactDay) return exactDay.item;
      const afterToday = timedDaily.find((entry) => entry.timeMs > endOfToday.getTime());
      if (afterToday) return afterToday.item;
      return timedDaily[timedDaily.length - 1].item;
    }

    const validHourly = Array.isArray(hourlyForecast)
      ? hourlyForecast.filter((item) => item && item.condition)
      : [];
    if (validHourly.length === 0) return null;

    const tomorrowNoon = new Date(tomorrowDate);
    tomorrowNoon.setHours(12, 0, 0, 0);
    const noonMs = tomorrowNoon.getTime();

    const tomorrowEntries = validHourly
      .map((item) => ({ item, timeMs: Date.parse(item.datetime) }))
      .filter((entry) => Number.isFinite(entry.timeMs) && this.isSameLocalDay(new Date(entry.timeMs), tomorrowDate));

    if (tomorrowEntries.length === 0) return null;

    let best = tomorrowEntries[0];
    let bestDelta = Math.abs(best.timeMs - noonMs);
    for (let i = 1; i < tomorrowEntries.length; i++) {
      const delta = Math.abs(tomorrowEntries[i].timeMs - noonMs);
      if (delta < bestDelta) {
        best = tomorrowEntries[i];
        bestDelta = delta;
      }
    }
    return best.item;
  }

  formatForecastText(forecast = this.latestForecast, nowMs = Date.now()) {
    const entry = this.pickForecastEntry(forecast, nowMs);
    if (!entry?.condition) return null;
    return `Later: <span style="color: var(--color-text-main)">${this.formatWeatherCondition(entry.condition)}</span>`;
  }

  formatTomorrowText(dailyForecast = this.latestDailyForecast, hourlyForecast = this.latestForecast, nowMs = Date.now()) {
    const entry = this.pickTomorrowEntry(dailyForecast, hourlyForecast, nowMs);
    if (!entry?.condition) return null;
    const nextDay = this.getNextDay(new Date(nowMs));
    return `${nextDay}: <span style="color: var(--color-text-main)">${this.formatWeatherCondition(entry.condition)}</span>`;
  }

  updateForecastLabel(forecast = this.latestForecast, dailyForecast = this.latestDailyForecast) {
    const laterEl = this.querySelector?.("#weather-later");
    if (laterEl) {
      const text = this.formatForecastText(forecast);
      laterEl.innerHTML = text || "--";
    }
    const tomorrowEl = this.querySelector?.("#weather-tomorrow");
    if (tomorrowEl) {
      const tomorrowText = this.formatTomorrowText(dailyForecast, forecast);
      tomorrowEl.innerHTML = tomorrowText || "--: --";
    }
  }

  async subscribeForecastType(forecastEntity, forecastType, onForecast) {
    return window.ha.subscribeMessage(
      {
        type: "weather/subscribe_forecast",
        entity_id: forecastEntity,
        forecast_type: forecastType
      },
      (event) => {
        if (Array.isArray(event?.forecast)) {
          onForecast(event.forecast);
        }
      }
    );
  }

  async subscribeForecast() {
    const forecastEntity = window.CONFIG?.weatherForecastEntity;
    if (!forecastEntity || !window.ha?.connected || typeof window.ha?.subscribeMessage !== "function") {
      return;
    }
    if (this.unsubscribeForecast && this._subscribedForecastEntity === forecastEntity) {
      return;
    }

    this.cleanupForecastSubscription();
    this._subscribedForecastEntity = forecastEntity;

    let primaryType = null;
    for (const forecastType of ["hourly", "twice_daily", "daily"]) {
      if (!this.isConnected || this._subscribedForecastEntity !== forecastEntity) return;
      try {
        const unsub = await this.subscribeForecastType(forecastEntity, forecastType, (forecast) => {
          if (forecastType === "daily") {
            this.latestDailyForecast = forecast;
          } else {
            this.latestForecast = forecast;
          }
          this.updateForecastLabel();
        });
        if (!this.isConnected || this._subscribedForecastEntity !== forecastEntity) {
          if (typeof unsub === "function") unsub();
          return;
        }
        this.unsubscribeForecast = unsub;
        primaryType = forecastType;
        break;
      } catch (_err) {
        // Try next forecast type (some weather entities only support daily/twice_daily)
      }
    }

    if (primaryType && primaryType !== "daily" && this.isConnected && this._subscribedForecastEntity === forecastEntity) {
      try {
        const dailyUnsub = await this.subscribeForecastType(forecastEntity, "daily", (forecast) => {
          this.latestDailyForecast = forecast;
          this.updateForecastLabel();
        });
        if (!this.isConnected || this._subscribedForecastEntity !== forecastEntity) {
          if (typeof dailyUnsub === "function") dailyUnsub();
          return;
        }
        this.unsubscribeDailyForecast = dailyUnsub;
      } catch (_err) {
        // Daily not supported; pickTomorrowEntry falls back to tomorrow midday from hourly forecast
      }
    }
  }

  setupListeners() {
    const forecastEntity = window.CONFIG?.weatherForecastEntity;

    const updateWeather = (weatherState, enviroStates) => {
      if (!weatherState) return;
      const rawCondition = weatherState.state || "sunny";

      const iconBox = this.querySelector("#weather-icon-box");
      const condEl = this.querySelector("#weather-condition");
      const tempEl = this.querySelector("#weather-temp");
      const humEl = this.querySelector("#weather-humidity");
      const windEl = this.querySelector("#weather-wind-val");
      const pressureEl = this.querySelector("#weather-pressure-val");
      const rainEl = this.querySelector("#weather-rain-val");
      const rainItem = this.querySelector("#weather-rain-item");
      const windItem = this.querySelector("#weather-wind-item");
      const pressureItem = this.querySelector("#weather-pressure-item");

      // Update icon and condition from weatherEntity
      if (iconBox) iconBox.innerHTML = this.getWeatherIcon(rawCondition);
      if (condEl) condEl.textContent = this.formatWeatherCondition(rawCondition);
      this.updateForecastLabel();

      // Update from enviroWeather entities
      if (enviroStates.temperature && tempEl) {
        const tempValue = parseFloat(enviroStates.temperature.state).toFixed(1);
        tempEl.innerHTML = `${tempValue}°C <div class="extra-info">${enviroStates.feelsLike?.state ? parseFloat(enviroStates.feelsLike.state).toFixed(1) : ''}°C</div>`;
      }
      if (enviroStates.humidity && humEl) {
        const humValue = parseInt(enviroStates.humidity.state);
        humEl.innerHTML = `💧 ${humValue}%`;
      }
      if (enviroStates.pressure && pressureEl) {
        const pressureValue = parseInt(enviroStates.pressure.state, 10);
        pressureEl.textContent = `${pressureValue}`;
        if (pressureItem && !isNaN(pressureValue)) {
          pressureItem.classList.remove("warning", "primary", "muted", "info");
          if (pressureValue > 1023 || pressureValue < 1004) {
            pressureItem.classList.add("warning");
          } else if ((pressureValue >= 1017 && pressureValue <= 1023) || (pressureValue >= 1004 && pressureValue <= 1009)) {
            pressureItem.classList.add("primary");
          } else {
            pressureItem.classList.add("muted");
          }
        }
      }
      if (enviroStates.windSpeed && enviroStates.windDirection && windEl) {
        const windSpeed = parseFloat(enviroStates.windSpeed.state);
        const windDir = parseInt(enviroStates.windDirection.state, 10);
        windEl.textContent = `${windDir} @ ${windSpeed.toFixed(1)} kph `;

        // Apply wind color based on speed
        if (windItem && !isNaN(windSpeed)) {
          windItem.classList.remove("warning", "primary", "muted", "info");
          if (windSpeed > 12) {
            windItem.classList.add("warning");
          } else if (windSpeed > 6) {
            windItem.classList.add("primary");
          } else {
            windItem.classList.add("muted");
          }
        }
      }
      if (enviroStates.rainRate && rainEl) {
        const rainRate = parseFloat(enviroStates.rainRate.state);
        rainEl.textContent = `${rainRate.toFixed(1)}`;

        // Apply rain color based on value: >0 & <0.5 = primary, >=0.5 = blue (.info), 0 = muted
        if (rainItem && !isNaN(rainRate)) {
          rainItem.classList.remove("warning", "primary", "muted", "info");
          if (rainRate >= 0.5) {
            rainItem.classList.add("info");
          } else if (rainRate > 0) {
            rainItem.classList.add("primary");
          } else {
            rainItem.classList.add("muted");
          }
        }
      }
    };

    const getEnviroStates = () => {
      const cfg = window.CONFIG.enviroWeather;
      if (!cfg) return {};

      return {
        temperature: window.haStates?.get(cfg.temperatureEntity),
        humidity: window.haStates?.get(cfg.humidityEntity),
        pressure: window.haStates?.get(cfg.pressureEntity),
        windSpeed: window.haStates?.get(cfg.windSpeedEntity),
        windDirection: window.haStates?.get(cfg.windDirectionEntity),
        rainRate: window.haStates?.get(cfg.rainRateEntity),
        feelsLike: window.haStates?.get(cfg.feelsLikeEntity),
        dewPoint: window.haStates?.get(cfg.dewPointEntity)
      };
    };

    const addWinListener = (type, fn) => {
      this._windowListeners.push([type, fn]);
      window.addEventListener(type, fn);
    };

    const syncForecastFromState = (stateObj) => {
      if (Array.isArray(stateObj?.attributes?.forecast)) {
        this.latestForecast = stateObj.attributes.forecast;
        this.updateForecastLabel(this.latestForecast);
      }
    };

    addWinListener("ha-connected", () => {
      this.subscribeForecast();
    });

    addWinListener("ha-disconnected", () => {
      this.cleanupForecastSubscription();
    });

    addWinListener("ha-initial-states", (e) => {
      window.haStates = e.detail.states;
      const modeEntity = window.CONFIG?.modeEntity;
      if (modeEntity && e.detail.states.has(modeEntity)) {
        this._lastModeState = e.detail.states.get(modeEntity)?.state;
      }
      const weatherState = e.detail.states.get(window.CONFIG.weatherEntity);
      const enviroStates = getEnviroStates();
      if (weatherState) updateWeather(weatherState, enviroStates);
      if (forecastEntity) {
        syncForecastFromState(e.detail.states.get(forecastEntity));
        this.subscribeForecast();
      }
    });

    addWinListener("ha-state-changed", (e) => {
      const cfg = window.CONFIG.enviroWeather;
      const modeEntity = window.CONFIG?.modeEntity;
      const isWeatherEntity = e.detail.entity_id === window.CONFIG.weatherEntity;
      const isForecastEntity = forecastEntity && e.detail.entity_id === forecastEntity;
      const isModeEntity = modeEntity && e.detail.entity_id === modeEntity;
      const isEnviroEntity = cfg && Object.values(cfg).includes(e.detail.entity_id);

      if (isModeEntity) {
        this._lastModeState = e.detail.new_state?.state;
        window.haStates?.set?.(modeEntity, e.detail.new_state);
      }

      if (isForecastEntity) {
        syncForecastFromState(e.detail.new_state);
      }

      if (isWeatherEntity || isEnviroEntity || isModeEntity) {
        const weatherState = window.haStates?.get(window.CONFIG.weatherEntity);
        const enviroStates = getEnviroStates();
        if (weatherState) updateWeather(weatherState, enviroStates);
      }
    });

    if (forecastEntity) {
      this._forecastTimer = setInterval(() => {
        if (this.latestForecast) this.updateForecastLabel(this.latestForecast);
      }, 5 * 60 * 1000);
      if (window.ha?.connected) {
        this.subscribeForecast();
      }
    }
  }
}

customElements.define("ha-weather", HAWeather);
