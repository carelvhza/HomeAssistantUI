/**
 * Inverter, Solar & Battery Web Component: <ha-inverter>
 *
 * Contains:
 * - Left: House Lighting Mode Selector (Day ☀️, Evening 🌤️, Night 🌙)
 * - Right: Solar wattage, Grid status (alert if power failure), Battery SOC & Rate
 */
class HAInverter extends HTMLElement {
  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  render() {
    this.innerHTML = // html
      `<div class="inverter-bar">
        <!-- Left: House Mode Selector Controls -->
        <div class="inverter-left">
          <ha-mode-selector></ha-mode-selector>
        </div>

        <!-- Right: Inverter, Solar & Battery Metrics -->
        <div class="inverter-right">
          <!-- Solar Status -->
          <div class="inverter-metric solar" id="solar-metric" title="Solar Power">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
            <span id="solar-val">2852 W</span>
          </div>

          <!-- Grid Status (Power Failure alert if off) -->
          <div class="inverter-metric grid idle" id="grid-metric" title="Grid Power Status">
            <svg id="grid-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
            <span id="grid-val">Grid Idle</span>
          </div>

          <!-- Battery Status & Rate -->
          <div class="inverter-metric battery" id="battery-metric" title="Battery State & Rate">
            <svg id="battery-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="7" width="16" height="10" rx="2" ry="2"/>
              <line x1="22" y1="11" x2="22" y2="13"/>
              <line x1="7" y1="12" x2="13" y2="12"/>
              <line x1="10" y1="9" x2="10" y2="15"/>
            </svg>
            <div class="battery-information">
              <span id="battery-soc">100%</span>
              <span class="battery-rate-tag" id="battery-rate">+0.9%</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  setupListeners() {
    const config = window.CONFIG.inverter;

    const updateUI = () => {
      // 1. Solar Power
      const solarState = window.ha.getState(config.solarPowerEntity);
      const solarVoltState = window.ha.getState(config.solarVoltEntity);
      const solarMetric = this.querySelector("#solar-metric");
      if (solarVoltState && solarMetric) {
        const volt = parseFloat(solarVoltState.state) || 0;
        if (volt < 1) {
          solarMetric.classList.add("no-voltage");
        }
      }
      const solarEl = this.querySelector("#solar-val");
      if (solarState && solarEl) {
        const val = parseFloat(solarState.state) || 0;
        solarEl.textContent = val > 1000 ? `${(val / 1000).toFixed(2)} kW` : `${Math.round(val)} W`;
      }

      // 2. Grid Status
      const gridVoltState = window.ha.getState(config.gridVoltEntity);
      const gridPowerState = window.ha.getState(config.gridPowerEntity);
      const gridMetric = this.querySelector("#grid-metric");
      const gridVal = this.querySelector("#grid-val");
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

      // 3. Battery SOC & Rate
      const socState = window.ha.getState(config.batterySocEntity);
      const socEl = this.querySelector("#battery-soc");
      if (socState && socEl) {
        socEl.textContent = `${Math.round(parseFloat(socState.state) || 0)}%`;
      }

      const rateState = window.ha.getState(config.batteryPowerEntity);
      const rateEl = this.querySelector("#battery-rate");
      const battMetric = this.querySelector("#battery-metric");
      if (rateState && rateEl) {
        const rateStatePerc = Math.round(parseFloat(rateState.state) / 16500 * 100);
        const rateStr = rateStatePerc > 0 ? `+${rateStatePerc}%` : `${rateStatePerc}%`;
        rateEl.textContent = rateStr;

        if (rateStr.startsWith("+")) {
          // Charging
          battMetric.style.color = "var(--color-battery-green)";
          battMetric.title = "Battery is Charging";
        } else if (rateStr.startsWith("-")) {
          // Discharging
          battMetric.style.color = "var(--color-battery-orange)";
          battMetric.title = "Battery is Discharging";
        } else {
          // Floating
          battMetric.style.color = "var(--color-text-main)";
          battMetric.title = "Battery is Floating / Idle";
        }
      }
    };

    window.addEventListener("ha-initial-states", updateUI);
    window.addEventListener("ha-state-changed", (e) => {
      const id = e.detail.entity_id;
      if (
        id === config.solarPowerEntity ||
        id === config.gridVoltEntity ||
        id === config.batterySocEntity ||
        id === config.batteryRateEntity
      ) {
        updateUI();
      }
    });
  }
}

customElements.define("ha-inverter", HAInverter);
