/**
 * Topbar Web Component: <ha-topbar>
 * Displays update alerts badge, system status metric, live clock,
 * connection status indicator, and a fullscreen toggle button on the top right.
 */
class HATopbar extends HTMLElement {
  connectedCallback() {
    this.render();
    this.setupListeners();
    this.startClock();
  }

  formatDate(date) {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    const dayName = days[date.getDay()];
    const dayNum = date.getDate();
    const monthName = months[date.getMonth()];
    const year = date.getFullYear();

    // Format day with suffix (1st, 2nd, 3rd, 4th, etc.)
    let daySuffix = "th";
    if (dayNum === 1 || dayNum === 21 || dayNum === 31) daySuffix = "st";
    else if (dayNum === 2 || dayNum === 22) daySuffix = "nd";
    else if (dayNum === 3 || dayNum === 23) daySuffix = "rd";

    return `${dayName}, ${dayNum}${daySuffix} of ${monthName} ${year}`;
  }

  formatTime(date) {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  }

  render() {
    this.innerHTML = // html
    `<header class="topbar">
        <div class="topbar-left">
          <div class="topbar-datetime">
            <div class="topbar-time" id="time-display">00:00:00</div>
            <div class="topbar-date" id="date-display">Mon, 1st of January 2026</div>
          </div>

          <div class="topbar-nav-buttons">
            <button class="topbar-nav-btn" data-view="main" title="Main View">
              Main
            </button>
            <button class="topbar-nav-btn" data-view="house" title="House View">
              House
            </button>
            <button class="topbar-nav-btn" data-view="cameras" title="Cameras View">
              Cameras
            </button>
          </div>
        </div>

        <div class="topbar-center">
          <div class="topbar-inverter-compact">
            <!-- Solar Status -->
            <div class="inverter-metric solar" id="topbar-solar-metric" title="Solar Power">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
              </svg>
              <span id="topbar-solar-val">2852 W</span>
            </div>

            <!-- Grid Status -->
            <div class="inverter-metric grid idle" id="topbar-grid-metric" title="Grid Power Status">
              <svg id="topbar-grid-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
              </svg>
              <span id="topbar-grid-val">Grid Idle</span>
            </div>

            <!-- Battery Status -->
            <div class="inverter-metric battery" id="topbar-battery-metric" title="Battery State & Rate">
              <svg id="topbar-battery-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="7" width="16" height="10" rx="2" ry="2"/>
                <line x1="22" y1="11" x2="22" y2="13"/>
                <line x1="7" y1="12" x2="13" y2="12"/>
                <line x1="10" y1="9" x2="10" y2="15"/>
              </svg>
              <div class="battery-information">
                <span id="topbar-battery-soc">100%</span>
                <span class="battery-rate-tag" id="topbar-battery-rate">+0.9%</span>
              </div>
            </div>
          </div>
          <ha-internet></ha-internet>
        </div>

        <div class="topbar-right">
          <div class="conn-status-dot" id="conn-dot" title="Connection Status"></div>

          <!-- Refresh Button -->
          <button class="icon-badge-btn" id="refresh-btn" title="Refresh Page" aria-label="Refresh Page">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 7v5h-5M4 17v-5h5"/>
              <path d="M5.6 9a7 7 0 0 1 11.55-2.6L20 12M4 12l2.85 5.6A7 7 0 0 0 18.4 15"/>
            </svg>
          </button>

          <!-- Fullscreen Toggle Button -->
          <button class="icon-badge-btn" id="fullscreen-btn" title="Toggle Fullscreen Mode">
            <svg id="fs-icon-enter" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
            </svg>
            <svg id="fs-icon-exit" style="display:none;" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/>
            </svg>
          </button>
        </div>
      </header>
    `;

    const rfBtn = this.querySelector("#refresh-btn");
    rfBtn.addEventListener("click", () => {
      if (window.refreshPage) {
        window.refreshPage();
      }
    });

    // Fullscreen toggle event
    const fsBtn = this.querySelector("#fullscreen-btn");
    fsBtn.addEventListener("click", () => {
      if (window.toggleFullscreen) {
        window.toggleFullscreen();
      }
    });

    const updateFsIcon = () => {
      const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
      const enterIcon = this.querySelector("#fs-icon-enter");
      const exitIcon = this.querySelector("#fs-icon-exit");
      if (enterIcon && exitIcon) {
        enterIcon.style.display = isFs ? "none" : "block";
        exitIcon.style.display = isFs ? "block" : "none";
      }
    };

    document.addEventListener("fullscreenchange", updateFsIcon);
    document.addEventListener("webkitfullscreenchange", updateFsIcon);

    // Setup navigation buttons
    const navBtns = this.querySelectorAll(".topbar-nav-btn");
    navBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const view = btn.dataset.view;
        window.dispatchEvent(new CustomEvent("view-changed", { detail: { view } }));
      });
    });
  }

  setupListeners() {
    const connDot = this.querySelector("#conn-dot");

    window.addEventListener("ha-connected", () => {
      connDot.className = "conn-status-dot connected";
      connDot.title = window.CONFIG.useMock ? "Connected (Mock Mode)" : "Connected to Home Assistant WebSocket";
      this.setupInverterMetrics();
    });

    window.addEventListener("ha-disconnected", (e) => {
      connDot.className = "conn-status-dot disconnected";
      const reason = e.detail?.reason || "Disconnected";
      connDot.title = `Disconnected: ${reason}`;
      console.warn(`[Topbar] Connection status: Disconnected (${reason})`);
    });

    window.addEventListener("ha-initial-states", () => {
      this.updateInverterMetrics();
    });

    window.addEventListener("ha-state-changed", (e) => {
      const { entity_id, new_state } = e.detail;
      if (entity_id === "sensor.system_updates") {
        const countEl = this.querySelector("#updates-count");
        if (countEl) countEl.textContent = new_state.state;
      }

      // Update inverter metrics on state change
      const config = window.CONFIG.inverter;
      if (
        entity_id === config.solarPowerEntity ||
        entity_id === config.gridVoltEntity ||
        entity_id === config.batterySocEntity ||
        entity_id === config.batteryPowerEntity
      ) {
        this.updateInverterMetrics();
      }
    });
  }

  setupInverterMetrics() {
    this.updateInverterMetrics();
  }

  updateInverterMetrics() {
    const config = window.CONFIG.inverter;
    if (!config) return;

    // Solar
    const solarState = window.ha?.getState(config.solarPowerEntity);
    const solarVoltState = window.ha?.getState(config.solarVoltEntity);
    const solarMetric = this.querySelector("#topbar-solar-metric");
    const solarEl = this.querySelector("#topbar-solar-val");

    if (solarVoltState && solarMetric) {
      const volt = parseFloat(solarVoltState.state) || 0;
      if (volt < 1) {
        solarMetric.classList.add("no-voltage");
      } else {
        solarMetric.classList.remove("no-voltage");
      }
    }

    if (solarState && solarEl) {
      const val = parseFloat(solarState.state) || 0;
      solarEl.textContent = val > 1000 ? `${(val / 1000).toFixed(2)} kW` : `${Math.round(val)} W`;
    }

    // Grid
    const gridVoltState = window.ha?.getState(config.gridVoltEntity);
    const gridPowerState = window.ha?.getState(config.gridPowerEntity);
    const gridMetric = this.querySelector("#topbar-grid-metric");
    const gridVal = this.querySelector("#topbar-grid-val");
    const gridVolt = parseFloat(gridVoltState?.state) || 0;
    const gridPower = parseFloat(gridPowerState?.state) || 0;

    if (gridMetric && gridVal) {
      const isGridOn = gridVolt > 150;
      if (isGridOn) {
        gridMetric.classList.remove("power-fail");
        gridMetric.classList.remove("idle");
        if (gridPower > 0) {
          gridMetric.classList.remove("idle");
        } else {
          gridMetric.classList.add("idle");
        }
        gridVal.textContent = `Grid ${gridPower > 0 ? "→ Load" : "Idle"}`;
        gridMetric.title = "Grid connected and supplying power";
      } else {
        gridMetric.classList.add("power-fail");
        gridVal.textContent = "POWER FAILURE";
        gridMetric.title = "Grid offline / Load shedding active!";
      }
    }

    // Battery
    const socState = window.ha?.getState(config.batterySocEntity);
    const socEl = this.querySelector("#topbar-battery-soc");
    if (socState && socEl) {
      socEl.textContent = `${Math.round(parseFloat(socState.state) || 0)}%`;
    }

    const rateState = window.ha?.getState(config.batteryPowerEntity);
    const rateEl = this.querySelector("#topbar-battery-rate");
    const battMetric = this.querySelector("#topbar-battery-metric");
    if (rateState && rateEl) {
      const rateStatePerc = Math.round(parseFloat(rateState.state) / 16500 * 100);
      const rateStr = rateStatePerc > 0 ? `+${rateStatePerc}%` : `${rateStatePerc}%`;
      rateEl.textContent = rateStr;

      if (rateStr.startsWith("+")) {
        battMetric.style.color = "var(--color-battery-green)";
        battMetric.title = "Battery is Charging";
      } else if (rateStr.startsWith("-")) {
        battMetric.style.color = "var(--color-battery-orange)";
        battMetric.title = "Battery is Discharging";
      } else {
        battMetric.style.color = "var(--color-text-main)";
        battMetric.title = "Battery is Floating / Idle";
      }
    }
  }

  startClock() {
    const timeEl = this.querySelector("#time-display");
    const dateEl = this.querySelector("#date-display");
    const update = () => {
      const now = new Date();
      timeEl.textContent = this.formatTime(now);
      dateEl.textContent = this.formatDate(now);
    };
    update();
    setInterval(update, 1000);
  }
}

customElements.define("ha-topbar", HATopbar);
