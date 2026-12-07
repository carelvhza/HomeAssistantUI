/**
 * Internet Status Web Component: <ha-internet>
 * Displays connectivity, average ping, and current download speed.
 */
class HAInternet extends HTMLElement {
  connectedCallback() {
    this.config = window.CONFIG.internet;
    this.render();
    this.updateUI();

    this._onInitialStates = () => this.updateUI();
    this._onStateChanged = (event) => {
      const entityId = event.detail?.entity_id;
      if (
        entityId === this.config.connectionEntity ||
        entityId === this.config.pingEntity ||
        entityId === this.config.downloadSpeedEntity
      ) {
        this.updateUI();
      }
    };

    window.addEventListener("ha-initial-states", this._onInitialStates);
    window.addEventListener("ha-state-changed", this._onStateChanged);
  }

  disconnectedCallback() {
    window.removeEventListener("ha-initial-states", this._onInitialStates);
    window.removeEventListener("ha-state-changed", this._onStateChanged);
  }

  render() {
    this.innerHTML = // html
      `<div class="internet-metric" data-status="off" title="Internet status">
        <button popovertarget="internet-details-popover" class="internet-status-wrapper">
          <span class="internet-status-icons" aria-hidden="true">
            <svg class="internet-status-icon connected" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12.5a10 10 0 0 1 14 0"/>
              <path d="M8.5 16a5 5 0 0 1 7 0"/>
              <path d="M12 19h.01"/>
              <path d="m17 5 2 2 4-4"/>
            </svg>
            <svg class="internet-status-icon slow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12.5a10 10 0 0 1 14 0"/>
              <path d="M8.5 16a5 5 0 0 1 7 0"/>
              <path d="M12 19h.01"/>
              <path d="M19 4v5m0 3v.01"/>
            </svg>
            <svg class="internet-status-icon off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 12.5a10 10 0 0 1 14 0"/>
              <path d="M8.5 16a5 5 0 0 1 7 0"/>
              <path d="M12 19h.01"/>
              <path d="m4 4 16 16"/>
            </svg>
          </span>
          <span class="internet-label">Internet</span>
        </button>
        <div id="internet-details-popover" popover="auto">
          <div class="internet-speed-wrapper">
            <span class="internet-ping-value">-- ms</span>
            <svg class="internet-speed-gauge" viewBox="0 0 100 8" role="img" aria-label="Download speed">
              <rect class="internet-speed-track" x="0" y="1" width="100" height="6" rx="3"/>
              <rect class="internet-speed-fill" x="0" y="1" width="0" height="6" rx="3"/>
            </svg>
            <span class="internet-speed-value">-- Mbps</span>
          </div>
        </div>
      </div>`;

    this.metricEl = this.querySelector(".internet-metric");
    this.pingEl = this.querySelector(".internet-ping-value");
    this.speedEl = this.querySelector(".internet-speed-value");
    this.speedBarEl = this.querySelector(".internet-speed-fill");
  }

  updateUI() {
    if (!this.config || !this.metricEl) return;

    const connection = window.ha?.getState(this.config.connectionEntity);
    const ping = window.ha?.getState(this.config.pingEntity);
    const speed = window.ha?.getState(this.config.downloadSpeedEntity);
    const connectionValue = connection?.state?.toLowerCase();
    const connected = ["on", "true", "connected", "online"].includes(connectionValue);
    const pingMs = Number.parseFloat(ping?.state);
    const hasPing = Number.isFinite(pingMs) && pingMs >= 0;
    const downloadMbps = Number.parseFloat(speed?.state);
    const hasSpeed = Number.isFinite(downloadMbps) && downloadMbps >= 0;
    const lowMbps = Number(this.config.lowDownloadMbps) || 0;
    const highMbps = Number(this.config.highDownloadMbps) || 200;
    const speedRange = Math.max(highMbps - lowMbps, 1);
    const slowPingThresholdMs = Math.max(Number(this.config.slowPingThresholdMs) || 0, 0);
    const status = !connected
      ? "off"
      : (hasPing && pingMs >= slowPingThresholdMs ? "slow" : "connected");

    this.metricEl.dataset.status = status;
    this.metricEl.title = status === "off"
      ? "Internet disconnected"
      : status === "slow" ? "Internet connected, but slow" : "Internet connected";
    this.pingEl.textContent = hasPing ? `${pingMs.toFixed(0)} ms` : "-- ms";
    this.speedEl.textContent = hasSpeed ? `${downloadMbps.toFixed(1)} Mbps` : "-- Mbps";
    const progress = hasSpeed ? Math.min(Math.max((downloadMbps - lowMbps) / speedRange * 100, 0), 100) : 0;
    this.speedBarEl.setAttribute("width", String(progress));
  }
}

customElements.define("ha-internet", HAInternet);