/**
 * Cooler Panel Web Component: <ha-cooler>
 * Three stateless Home Assistant `button` entities: Power, Swing, Speed.
 * Each click calls button.press; no state is displayed.
 */
const COOLER_ICONS = {
  // Power symbol: broken ring with a vertical bar
  power: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3v8"/>
      <path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>
    </svg>`,
  // Fan with oscillation arcs on either side
  swing: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 8c0 4 2 7 4 8"/>
      <path d="M21 8c0 4-2 7-4 8"/>
      <path d="M12 12c-1.5-1.5-1.5-4.5 0-6 1.5 1.5 1.5 4.5 0 6z"/>
      <path d="M12 12c1.5-1.5 4.5-1.5 6 0-1.5 1.5-4.5 1.5-6 0z"/>
      <path d="M12 12c1.5 1.5 1.5 4.5 0 6-1.5-1.5-1.5-4.5 0-6z"/>
      <path d="M12 12c-1.5 1.5-4.5 1.5-6 0 1.5-1.5 4.5-1.5 6 0z"/>
    </svg>`,
  // Speedometer gauge with needle
  speed: `
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4.5 18a9 9 0 1 1 15 0"/>
      <path d="M12 14l4-5"/>
      <circle cx="12" cy="14" r="1" fill="currentColor"/>
      <path d="M12 6.5v1M6.5 9l.8.8M17.5 9l-.8.8" stroke-width="1.5"/>
    </svg>`
};

class HACooler extends HTMLElement {
  connectedCallback() {
    this.render();
  }

  render() {
    this.innerHTML = `
      <div class="cooler-panel">
        <div class="cooler-header">
          <span class="cooler-label">Cooler</span>
        </div>
        <div class="cooler-buttons">
          <button class="mode-btn" data-action="power" title="Power">${COOLER_ICONS.power}</button>
          <button class="mode-btn" data-action="swing" title="Swing">${COOLER_ICONS.swing}</button>
          <button class="mode-btn" data-action="speed" title="Speed">${COOLER_ICONS.speed}</button>
        </div>
      </div>
    `;

    this.querySelectorAll(".mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => this.press(btn.dataset.action));
    });
  }

  press(action) {
    const entityId = window.CONFIG.cooler && window.CONFIG.cooler[action];
    if (!entityId) {
      console.warn(`ha-cooler: no entity configured for "${action}"`);
      return;
    }
    window.ha.callService("button", "press", { entity_id: entityId });
  }
}

customElements.define("ha-cooler", HACooler);
