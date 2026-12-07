/**
 * House Lighting Mode Selector: <ha-mode-selector>
 *
 * Floating dock with 3 buttons:
 * ☀️ Day
 * 🌤️ Evening
 * 🌙 Night
 *
 * Reads and sets the Home Assistant mode entity (e.g. input_select.house_mode).
 */
class HAModeSelector extends HTMLElement {
  connectedCallback() {
    this.render();
    this.setupListeners();
  }

  render() {
    this.innerHTML = `
      <div class="mode-selector">
        <!-- Day Mode Button -->
        <button class="mode-btn" data-mode="day" title="Day Mode">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="1" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        </button>

        <!-- Evening Mode Button -->
        <button class="mode-btn" data-mode="evening" title="Evening Mode">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17 18a5 5 0 0 0-10 0"/>
            <line x1="12" y1="9" x2="12" y2="2"/>
            <line x1="4.22" y1="10.22" x2="5.64" y2="11.64"/>
            <line x1="1" y1="18" x2="3" y2="18"/>
            <line x1="21" y1="18" x2="23" y2="18"/>
            <line x1="18.36" y1="11.64" x2="19.78" y2="10.22"/>
            <line x1="23" y1="22" x2="1" y2="22"/>
            <polyline points="8 6 12 2 16 6"/>
          </svg>
        </button>

        <!-- Night Mode Button -->
        <button class="mode-btn" data-mode="night" title="Night Mode">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        </button>
      </div>
    `;

    // Button click handlers
    this.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        this.setMode(mode);
      });
    });
  }

  setupListeners() {
    const updateActiveButton = (currentMode) => {
      this.querySelectorAll(".mode-btn").forEach((btn) => {
        const mode = btn.dataset.mode;
        btn.className = `mode-btn ${mode === currentMode ? `active ${mode}` : ""}`;
      });
    };

    window.addEventListener("ha-initial-states", () => {
      const stateObj = window.ha.getState(window.CONFIG.modeEntity);
      if (stateObj) updateActiveButton(stateObj.state.toLowerCase());
    });

    window.addEventListener("ha-state-changed", (e) => {
      if (e.detail.entity_id === window.CONFIG.modeEntity) {
        updateActiveButton(e.detail.new_state.state.toLowerCase());
      }
    });
  }

  setMode(mode) {
    window.ha.callService("input_select", "select_option", {
      entity_id: window.CONFIG.modeEntity,
      option: mode
    });
  }
}

customElements.define("ha-mode-selector", HAModeSelector);
