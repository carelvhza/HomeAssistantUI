/**
 * Weather Card Web Component: <ha-weather>
 * Sleek, dark card matching the dashboard theme with vibrant colored condition icons.
 */
class HAWeather extends HTMLElement {
  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  getWeatherIcon(condition = "sunny") {
    const c = condition.toLowerCase();


    if (c.includes("few clouds") || c.includes("scattered clouds") || c.includes("partly cloudy") || c.includes("broken clouds")) {
      // Partly Cloudy
      return `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <circle cx="10" cy="9" r="7" fill="#fbbf24" filter="drop-shadow(0 0 4px rgba(251, 191, 36, 0.6))"/>
          <path d="M7 17a4 4 0 0 1-.4-7.97A5 5 0 0 1 16 8.5a4 4 0 0 1 3.9 3.55A3.5 3.5 0 0 1 18.5 19H7a2 2 0 0 1-2-2z" fill="#94a3b8" stroke="#334155" stroke-width="0.5"/>
        </svg>
      `;
    }

     if (c.includes("cloud") || c.includes("overcast")) {
      // Cloudy
      return `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 18H6.5a4.5 4.5 0 0 1-.3-8.98A5.5 5.5 0 0 1 17 6.5a4.5 4.5 0 0 1 3.5 4.3A4 4 0 0 1 17.5 18z" fill="#94a3b8"/>
        </svg>
      `;
    }

    if (c.includes("thunder") || c.includes("lightning")) {
      // Thunderstorm
      return `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 14H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5.5a4 4 0 0 1 3.5 3.8A3.5 3.5 0 0 1 17.5 14z" fill="#64748b"/>
          <path d="m13 13-4 5h3l-1 4 5-6h-3l1-3z" fill="#facc15" stroke="#eab308" stroke-width="0.6" stroke-linejoin="round"/>
          <line x1="7" y1="16" x2="6" y2="19" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="18" y1="16" x2="17" y2="19" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      `;
    }

    if (c.includes("mist") || c.includes("fog")) {
      // Mist / Fog
      return `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 12H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 3.5a4 4 0 0 1 3.5 3.8A3.5 3.5 0 0 1 17.5 12z" fill="#94a3b8"/>
          <path d="M4 15h16M6 18h12M8 21h8" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      `;
    }

    if (c.includes("rain") || c.includes("pour")) {
      // Rain
      return `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
          <path d="M17.5 14H6.5a4 4 0 0 1-.3-7.98A5 5 0 0 1 16 5.5a4 4 0 0 1 3.5 3.8A3.5 3.5 0 0 1 17.5 14z" fill="#64748b"/>
          <line x1="8" y1="16" x2="7" y2="20" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          <line x1="12" y1="16" x2="11" y2="20" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
          <line x1="16" y1="16" x2="15" y2="20" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `;
    }


    if (c.includes("night") || c.includes("clear-night")) {
      // Clear Night
      return `
        <svg width="38" height="38" viewBox="0 0 24 24" fill="none">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="#a855f7" stroke="#9333ea" stroke-width="1" filter="drop-shadow(0 0 6px rgba(168, 85, 247, 0.6))"/>
        </svg>
      `;
    }

    // Default: Sunny / Clear
    return `
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="5" fill="#facc15" filter="drop-shadow(0 0 8px rgba(250, 204, 21, 0.75))"/>
        <g stroke="#fbbf24" stroke-width="2" stroke-linecap="round">
          <line x1="12" y1="1" x2="12" y2="3"/>
          <line x1="12" y1="21" x2="12" y2="23"/>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
          <line x1="1" y1="12" x2="3" y2="12"/>
          <line x1="21" y1="12" x2="23" y2="12"/>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
        </g>
      </svg>
    `;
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
              <div class="weather-condition" id="weather-condition">Sunny</div>
              <div class="weather-city" id="weather-city">Pretoria</div>
            </div>
          </div>

          <div class="weather-temp-section">
            <div class="weather-temp" id="weather-temp">30.1°C</div>
            <div class="weather-humidity">
              <span id="weather-humidity">💧 16%</span>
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
            <span id="weather-wind-val">9.3 (180°)</span>
          </div>
        </div>
      </div>
    `;
  }

  setupListeners() {
    const updateWeather = (weatherState, enviroStates) => {
      if (!weatherState) return;
      const weatherAttrs = weatherState.attributes || {};
      let cond = (weatherState.state || "sunny").replace('-', ' ');

      const iconBox = this.querySelector("#weather-icon-box");
      const condEl = this.querySelector("#weather-condition");
      const cityEl = this.querySelector("#weather-city");
      const tempEl = this.querySelector("#weather-temp");
      const humEl = this.querySelector("#weather-humidity");
      const windEl = this.querySelector("#weather-wind-val");
      const pressureEl = this.querySelector("#weather-pressure-val");
      const rainEl = this.querySelector("#weather-rain-val");
      const rainItem = this.querySelector("#weather-rain-item");
      const windItem = this.querySelector("#weather-wind-item");
      const pressureItem = this.querySelector("#weather-pressure-item");

      // Update icon and condition from weatherEntity
      if (iconBox) iconBox.innerHTML = this.getWeatherIcon(cond);
      if (condEl) condEl.textContent = cond.replace(/\b\w/g, l => l.toUpperCase());
      if (cityEl) cityEl.textContent = "Pretoria";

      // Update from enviroWeather entities
      if (enviroStates.temperature && tempEl) {
        const tempValue = parseFloat(enviroStates.temperature.state).toFixed(1);
        tempEl.innerHTML = `${tempValue}°C <div style="display: inline" class="extra-info">(${weatherAttrs.temperature || ''}°C)</div><div class="extra-info">Feels like ${enviroStates.feelsLike?.state ? parseFloat(enviroStates.feelsLike.state).toFixed(1) : ''}°C</div>`;
      }
      if (enviroStates.humidity && humEl) {
        const humValue = parseInt(enviroStates.humidity.state);
        humEl.innerHTML = `💧 ${humValue}% <div style="display: inline" class="extra-info">(${enviroStates.dewPoint?.state ? parseFloat(enviroStates.dewPoint.state).toFixed(1) : ''}°C)</div>`;
      }
      if (enviroStates.pressure && pressureEl) {
        const pressureValue = parseInt(enviroStates.pressure.state);
        pressureEl.textContent = `${pressureValue}`;
        // Reset pressure color to muted
        if (pressureItem) pressureItem.classList.remove("warning", "primary");
        if (pressureItem) pressureItem.classList.add("muted");
      }
      if (enviroStates.windSpeed && enviroStates.windDirection && windEl) {
        const windSpeed = parseFloat(enviroStates.windSpeed.state).toFixed(1);
        const windDir = parseInt(enviroStates.windDirection.state);
        windEl.textContent = `${windDir} @ ${windSpeed} kph `;

        // Apply wind color based on speed
        if (windItem) {
          windItem.classList.remove("warning", "primary", "muted");
          if (parseFloat(enviroStates.windSpeed.state) > 12) {
            windItem.classList.add("warning");
          } else {
            windItem.classList.add("muted");
          }
        }
      }
      if (enviroStates.rainRate && rainEl) {
        const rainValue = parseFloat(enviroStates.rainRate.state).toFixed(1);
        rainEl.textContent = `${rainValue}`;

        // Apply rain color based on value
        if (rainItem) {
          rainItem.classList.remove("warning", "primary", "muted");
          if (parseFloat(enviroStates.rainRate.state) > 0) {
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

    window.addEventListener("ha-initial-states", (e) => {
      window.haStates = e.detail.states;
      const weatherState = e.detail.states.get(window.CONFIG.weatherEntity);
      const enviroStates = getEnviroStates();
      if (weatherState) updateWeather(weatherState, enviroStates);
    });

    window.addEventListener("ha-state-changed", (e) => {
      const cfg = window.CONFIG.enviroWeather;
      const isWeatherEntity = e.detail.entity_id === window.CONFIG.weatherEntity;
      const isEnviroEntity = cfg && Object.values(cfg).includes(e.detail.entity_id);

      if (isWeatherEntity || isEnviroEntity) {
        const weatherState = window.haStates?.get(window.CONFIG.weatherEntity);
        const enviroStates = getEnviroStates();
        if (weatherState) updateWeather(weatherState, enviroStates);
      }
    });
  }
}

customElements.define("ha-weather", HAWeather);
