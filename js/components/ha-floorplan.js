/**
 * Scalable Floorplan Web Component: <ha-floorplan>
 *
 * Dynamically renders rooms, dividers, interactive widgets, and entity state
 * rules from a JSON configuration (default: floorplan.json), allowing layouts
 * and entity bindings to be modified without editing component code.
 */
class HAFloorplan extends HTMLElement {
  constructor() {
    super();
    this.floorplanConfig = null;
    this.entityBindings = new Map();
    this.roomBindings = new Map();
    this.activeTimers = new Map();
    this._onInitialStates = null;
    this._onStateChanged = null;
  }

  connectedCallback() {
    this.attachStateListeners();

    if (this.floorplanConfig) {
      this.applyConfig(this.floorplanConfig);
    } else {
      this.loadConfig();
    }
  }

  disconnectedCallback() {
    this.detachStateListeners();
    this.clearTimers();
  }

  /**
   * Load floorplan JSON configuration from the src attribute or floorplan.json.
   */
  async loadConfig() {
    const baseSrc = this.getAttribute("src") || "floorplan.json";
    const version = window.APP_VERSION || "";
    const sep = baseSrc.includes("?") ? "&" : "?";
    const url = version ? `${baseSrc}${sep}v=${encodeURIComponent(version)}` : baseSrc;

    try {
      const response = await fetch(url, { cache: version ? "default" : "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} loading ${baseSrc}`);
      }
      const config = await response.json();
      if (!this.isConnected) return;
      this.setConfig(config);
    } catch (error) {
      console.error("[HAFloorplan] Failed to load floorplan configuration:", error);
    }
  }

  /**
   * Apply a parsed floorplan configuration object and replay cached HA states.
   */
  setConfig(config) {
    this.floorplanConfig = config;
    if (this.isConnected) {
      this.applyConfig(config);
    }
  }

  applyConfig(config) {
    this.clearTimers();
    this.entityBindings.clear();
    this.roomBindings.clear();

    this.render(config);
    this.indexBindings(config);
    this.bindEvents();
    this.replayCachedStates();
  }

  attachStateListeners() {
    if (this._onStateChanged) return;

    if (!window._stateCache) {
      window._stateCache = new Map();
    }

    this._onStateChanged = (event) => {
      const { entity_id, new_state } = event.detail || {};
      if (!entity_id || !new_state) return;
      window._stateCache.set(entity_id, new_state);
      this.handleStateChange(entity_id, new_state);
    };

    this._onInitialStates = (event) => {
      const states = event.detail?.states;
      if (!states) return;
      for (const [entity_id, stateObj] of states) {
        window._stateCache.set(entity_id, stateObj);
        this.handleStateChange(entity_id, stateObj);
      }
    };

    window.addEventListener("ha-state-changed", this._onStateChanged);
    window.addEventListener("ha-initial-states", this._onInitialStates);
  }

  detachStateListeners() {
    if (this._onStateChanged) {
      window.removeEventListener("ha-state-changed", this._onStateChanged);
      this._onStateChanged = null;
    }
    if (this._onInitialStates) {
      window.removeEventListener("ha-initial-states", this._onInitialStates);
      this._onInitialStates = null;
    }
  }

  replayCachedStates() {
    const sources = [window.ha?.states, window._stateCache];
    const merged = new Map();
    for (const src of sources) {
      if (!src) continue;
      for (const [entity_id, stateObj] of src) {
        merged.set(entity_id, stateObj);
      }
    }
    for (const [entity_id, stateObj] of merged) {
      this.handleStateChange(entity_id, stateObj);
    }
  }

  clearTimers() {
    for (const timer of this.activeTimers.values()) {
      if (Array.isArray(timer)) {
        timer.forEach((id) => clearTimeout(id));
      } else {
        clearTimeout(timer);
      }
    }
    this.activeTimers.clear();
  }

  escapeAttr(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  resolveEntity(binding) {
    if (!binding) return null;
    if (typeof binding === "string") return binding;
    if (binding.entity) return binding.entity;
    if (binding.configRef && window.CONFIG) {
      const parts = binding.configRef.split(".");
      let current = window.CONFIG;
      for (const part of parts) {
        if (current == null || typeof current !== "object") {
          current = null;
          break;
        }
        current = current[part];
      }
      return typeof current === "string" && current ? current : null;
    }
    return null;
  }

  renderSvgDefs() {
    return `
      <defs>
        <!-- Device Icon: Desktop PC with Tower -->
        <g id="icon-desktop" transform="translate(-11 -7) scale(1.5)">
          <rect x="2" y="2" width="28" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="16" y1="21" x2="16" y2="26" stroke="currentColor" stroke-width="2.5"/>
          <line x1="10" y1="26" x2="22" y2="26" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="33" y="7" width="9" height="19" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="37.5" cy="11" r="1.2" fill="currentColor"/>
        </g>

        <!-- Device Icon: Laptop -->
        <g id="icon-laptop" transform="translate(-8 -8.25) scale(1.5)">
          <rect x="4" y="5" width="24" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="1" y1="25" x2="31" y2="25" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        </g>

        <!-- Device Icon: TV / Screen -->
        <g id="icon-tv" transform="translate(-9 -7.5) scale(1.5)">
          <rect x="3" y="3" width="30" height="20" rx="2.5" fill="none" stroke="#60a5fa" stroke-width="2.5"/>
          <line x1="13" y1="27" x2="23" y2="27" stroke="#60a5fa" stroke-width="2.5"/>
          <line x1="18" y1="23" x2="18" y2="27" stroke="#60a5fa" stroke-width="2.5"/>
        </g>

        <!-- Device Icon: Chromecast -->
        <g id="icon-cast" transform="translate(-8 -7) scale(1.5)">
          <path d="M2 18A6 6 0 0 1 8 24M2 13A11 11 0 0 1 13 24M2 22h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="2" y="4" width="28" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/>
        </g>

        <!-- Device Icon: Door -->
        <g id="icon-door" transform="translate(-6.5 -8.5) scale(1.5)">
          <rect class="door-frame" x="3" y="3" width="20" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <circle class="door-knob" cx="17" cy="17" r="2" fill="currentColor"/>
        </g>

        <!-- Device Icon: Sliding Door (Vertical along wall) -->
        <g id="icon-sliding-door" transform="translate(-4.5 -9.5) scale(1.5)">
          <rect x="2" y="2" width="14" height="34" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="2" y1="18" x2="16" y2="18" stroke="currentColor" stroke-width="2"/>
          <line x1="8" y1="8" x2="8" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="8" y1="24" x2="8" y2="28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <!-- Detection glyphs (colour via currentColor) -->
        <g id="glyph-person">
          <circle cx="12" cy="5" r="4" fill="currentColor" />
          <path d="M12 11v12m-8-7 8-5 8 5m-8 7-6 10m6-10 6 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
        </g>
        <g id="glyph-vehicle" transform="scale(1.25)">
          <path d="M3 22v-7l4-8h14l4 8v7H3zm0-7h22M7 22v4m14-4v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="8" cy="19" r="1.5" fill="currentColor" />
          <circle cx="20" cy="19" r="1.5" fill="currentColor" />
        </g>
        <g id="glyph-pet">
          <ellipse cx="14" cy="24" rx="9" ry="7" fill="currentColor" />
          <ellipse cx="5" cy="13" rx="3.5" ry="5" fill="currentColor" />
          <ellipse cx="12" cy="8" rx="3.5" ry="5" fill="currentColor" />
          <ellipse cx="20" cy="8" rx="3.5" ry="5" fill="currentColor" />
          <ellipse cx="26" cy="13" rx="3.5" ry="5" fill="currentColor" />
        </g>
      </defs>
    `;
  }

  renderDivider(divider) {
    if (divider.type !== "line") return "";
    return `<line x1="${divider.x1}" y1="${divider.y1}" x2="${divider.x2}" y2="${divider.y2}" stroke="${this.escapeAttr(divider.stroke || "#ffffff")}" stroke-width="${divider.strokeWidth ?? 4}" stroke-linecap="${this.escapeAttr(divider.strokeLinecap || "round")}" />`;
  }

  renderRoom(room) {
    const s = room.shape || {};
    const shapeHtml = s.type === "polygon"
      ? `<polygon class="room-shape" points="${this.escapeAttr(s.points)}" />`
      : `<rect class="room-shape" x="${s.x}" y="${s.y}" width="${s.width}" height="${s.height}"${s.rx != null ? ` rx="${s.rx}"` : ""} />`;

    const titleHtml = room.title ? `<title>${this.escapeAttr(room.title)}</title>` : "";
    const temp = room.tempLabel;
    const tempHtml = temp
      ? `<text class="room-temp-text${temp.small ? " small" : ""}" x="${temp.x}" y="${temp.y}">${this.escapeAttr(temp.placeholder || "--.- °C")}</text>`
      : "";

    const roomKey = room.key || room.id;
    return `
      <g class="room" id="${this.escapeAttr(room.id)}" data-room="${this.escapeAttr(roomKey)}">
        ${titleHtml}
        ${shapeHtml}
        ${tempHtml}
      </g>
    `;
  }

  getWidgetClassAttr(widget, defaultClasses) {
    const classes = Array.isArray(widget.initialClasses)
      ? widget.initialClasses
      : [...defaultClasses, ...(Array.isArray(widget.extraClasses) ? widget.extraClasses : [])];
    return this.escapeAttr(classes.join(" "));
  }

  renderWidget(widget) {
    const idAttr = `id="${this.escapeAttr(widget.id)}"`;
    const titleAttr = widget.title ? ` title="${this.escapeAttr(widget.title)}"` : "";
    const transform = `translate(${widget.x}, ${widget.y})`;

    switch (widget.kind) {
      case "desktop":
      case "laptop":
      case "tv": {
        const iconId = widget.kind === "laptop" ? "icon-laptop" : widget.kind === "tv" ? "icon-tv" : "icon-desktop";
        return `
          <g class="${this.getWidgetClassAttr(widget, ["pc-item", "is-off"])}" ${idAttr} transform="${transform}"${titleAttr}>
            <use href="#${iconId}" />
          </g>
        `;
      }
      case "cast":
        return `
          <g class="${this.getWidgetClassAttr(widget, ["cast-item", "is-off"])}" ${idAttr} transform="${transform}"${titleAttr}>
            <use href="#icon-cast" />
          </g>
        `;
      case "door":
        return `
          <g class="${this.getWidgetClassAttr(widget, ["door-item"])}" ${idAttr} transform="${transform}"${titleAttr}>
            <use href="#icon-door" />
          </g>
        `;
      case "sliding-door":
        return `
          <g class="${this.getWidgetClassAttr(widget, ["door-item", "sliding"])}" ${idAttr} transform="${transform}"${titleAttr}>
            <use href="#icon-sliding-door" />
          </g>
        `;
      case "garage-door":
        return `
          <g class="${this.getWidgetClassAttr(widget, ["access-item", "garage-door-widget"])}" ${idAttr} transform="${transform}"${titleAttr}>
            <rect x="0" y="0" width="125" height="38" rx="4" class="garage-door-box" />
            <line class="garage-slat" x1="6" y1="10" x2="119" y2="10" stroke="currentColor" stroke-width="2"/>
            <line class="garage-slat" x1="6" y1="19" x2="119" y2="19" stroke="currentColor" stroke-width="2"/>
            <line class="garage-slat" x1="6" y1="28" x2="119" y2="28" stroke="currentColor" stroke-width="2"/>
            <text class="access-label" x="62" y="-5" text-anchor="middle">${this.escapeAttr(widget.label || "GARAGE DOOR")}</text>
          </g>
        `;
      case "gate": {
        const gridMarkup = `
          <rect x="0" y="0" width="125" height="42" rx="4" class="gate-track" />
          <g class="gate-sliding-panel">
            <line x1="8" y1="12" x2="117" y2="12" stroke="currentColor" stroke-width="2.5"/>
            <line x1="8" y1="30" x2="117" y2="30" stroke="currentColor" stroke-width="2.5"/>
            <line x1="16" y1="6" x2="16" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="32" y1="6" x2="32" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="48" y1="6" x2="48" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="64" y1="6" x2="64" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="80" y1="6" x2="80" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="96" y1="6" x2="96" y2="36" stroke="currentColor" stroke-width="2.2"/>
            <line x1="112" y1="6" x2="112" y2="36" stroke="currentColor" stroke-width="2.2"/>
          </g>
        `;
        if (widget.labelPos) {
          const lp = widget.labelPos;
          const labelHtml = widget.label
            ? `<text class="${this.escapeAttr(lp.className || "access-label")}" x="${lp.x}" y="${lp.y}" text-anchor="middle">${this.escapeAttr(widget.label)}</text>`
            : "";
          const scaleAttr = widget.scale != null ? ` transform="scale(${widget.scale})"` : "";
          return `
            ${labelHtml}
            <g transform="${transform}">
              <g class="access-item gate-south" ${idAttr}${scaleAttr}${titleAttr}>
                ${gridMarkup}
              </g>
            </g>
          `;
        }
        return `
          <g class="access-item gate-south" ${idAttr} transform="${transform}"${titleAttr}>
            ${gridMarkup}
            ${widget.label ? `<text class="access-label" x="62" y="-5" text-anchor="middle">${this.escapeAttr(widget.label)}</text>` : ""}
          </g>
        `;
      }
      case "detection": {
        const glyph = widget.glyph || "person";
        const ariaAttr = widget.ariaLabel ? ` aria-label="${this.escapeAttr(widget.ariaLabel)}"` : "";
        const titleEl = widget.title ? `<title>${this.escapeAttr(widget.title)}</title>` : "";
        return `
          <g class="detection-item" ${idAttr} transform="${transform}" role="img"${ariaAttr}>
            ${titleEl}
            <use href="#glyph-${this.escapeAttr(glyph)}" />
          </g>
        `;
      }
      default:
        return "";
    }
  }

  render(config = this.floorplanConfig) {
    if (!config) return;
    const viewBox = this.escapeAttr(config.viewBox || "0 110 940 940");
    const preserveAspectRatio = this.escapeAttr(config.preserveAspectRatio || "xMaxYMid meet");
    const dividersHtml = (config.dividers || []).map((d) => this.renderDivider(d)).join("\n");
    const roomsHtml = (config.rooms || []).map((r) => this.renderRoom(r)).join("\n");
    const widgetsHtml = (config.widgets || []).map((w) => this.renderWidget(w)).join("\n");

    this.innerHTML = `
      <svg class="floorplan-svg" viewBox="${viewBox}" preserveAspectRatio="${preserveAspectRatio}">
        ${this.renderSvgDefs()}
        ${roomsHtml}
        ${dividersHtml}
        ${widgetsHtml}
      </svg>
    `;
  }

  addBinding(entityId, binding) {
    if (!entityId) return;
    if (!this.entityBindings.has(entityId)) {
      this.entityBindings.set(entityId, []);
    }
    this.entityBindings.get(entityId).push(binding);
  }

  getRulesForWidget(widget) {
    if (Array.isArray(widget.rules)) return widget.rules;
    if (widget.rule) return [widget.rule];
    switch (widget.kind) {
      case "door":
      case "sliding-door":
      case "garage-door":
      case "gate":
        return [{ type: "toggleClass", class: "is-open", when: ["on", "open"] }];
      case "cast":
        return [{ type: "toggleClass", class: "is-on", when: ["playing", "paused"] }];
      case "desktop":
      case "laptop":
      case "tv":
        return [{ type: "toggleClass", class: "is-on", when: ["on", "home"] }];
      case "detection":
        return [{
          type: "detection",
          activeWhen: ["on", "detected"],
          clearWhen: ["off", "clear"],
          fadeAfterMs: 30000,
          hideAfterMs: 60000
        }];
      default:
        return [];
    }
  }

  getClassList(binding, fallback = []) {
    if (Array.isArray(binding.classes)) return binding.classes.filter(Boolean);
    if (binding.class) return [binding.class];
    return fallback;
  }

  matchesRule(binding, rawState, normalized) {
    let matched = true;
    let hasCondition = false;

    if (binding.when !== undefined) {
      hasCondition = true;
      const values = Array.isArray(binding.when) ? binding.when : [binding.when];
      matched = matched && values.some((v) => String(v).toLowerCase() === normalized);
    }

    if (binding.above !== undefined || binding.below !== undefined) {
      hasCondition = true;
      const num = parseFloat(rawState);
      if (isNaN(num)) return false;
      if (binding.above !== undefined) matched = matched && num > binding.above;
      if (binding.below !== undefined) matched = matched && num < binding.below;
    }

    return hasCondition ? matched : normalized === "on";
  }

  indexRule(defaultEntity, rule, el, keyPrefix) {
    const entityId = this.resolveEntity(rule) || defaultEntity;
    if (!entityId || !rule) return;

    this.addBinding(entityId, {
      ...rule,
      type: rule.type || "toggleClass",
      key: `${keyPrefix}-${rule.id || this.getClassList(rule).join("-") || "rule"}`,
      el
    });
  }

  indexBindings(config) {
    for (const room of config.rooms || []) {
      const roomEl = this.querySelector(`#${room.id}`);
      if (!roomEl) continue;

      const roomKey = room.key || room.id;
      const sensors = room.sensors || {};
      const lightEntity = this.resolveEntity(sensors.light);
      const motionEntity = this.resolveEntity(sensors.motion);
      const tempEntity = this.resolveEntity(sensors.temperature);

      this.roomBindings.set(roomKey, {
        room,
        el: roomEl,
        lightEntity
      });

      if (lightEntity) {
        this.addBinding(lightEntity, {
          type: "toggleClass",
          el: roomEl,
          class: sensors.light?.class,
          classes: sensors.light?.classes || (sensors.light?.class ? undefined : ["is-lit"]),
          when: sensors.light?.when || ["on"]
        });
      }

      if (motionEntity) {
        this.addBinding(motionEntity, {
          type: "motion",
          key: `motion-${room.id}`,
          el: roomEl,
          class: sensors.motion?.class,
          classes: sensors.motion?.classes || (sensors.motion?.class ? undefined : ["has-motion"]),
          when: sensors.motion?.when || ["on"],
          offDelayMs: sensors.motion?.offDelayMs ?? 25000
        });
      }

      if (tempEntity) {
        const textEl = roomEl.querySelector(".room-temp-text");
        if (textEl) {
          this.addBinding(tempEntity, {
            type: "temperature",
            el: textEl,
            unit: sensors.temperature?.unit ?? "°C",
            decimals: sensors.temperature?.decimals ?? 1
          });
        }
      }

      for (const rule of room.rules || []) {
        this.indexRule(null, rule, roomEl, `room-${room.id}`);
      }
    }

    for (const widget of config.widgets || []) {
      const el = this.querySelector(`#${widget.id}`);
      if (!el) continue;
      const defaultEntity = this.resolveEntity(widget);
      const rules = this.getRulesForWidget(widget);

      rules.forEach((rule, idx) => {
        const type = rule.type || (widget.kind === "detection" ? "detection" : "toggleClass");
        this.indexRule(defaultEntity, { ...rule, type }, el, `widget-${widget.id}-${idx}`);
      });
    }
  }

  bindEvents() {
    this.querySelectorAll(".room").forEach((roomEl) => {
      roomEl.addEventListener("click", () => {
        const roomKey = roomEl.dataset.room;
        this.handleRoomClick(roomKey, roomEl);
      });
    });
  }

  handleStateChange(entity_id, stateObj) {
    const bindings = this.entityBindings.get(entity_id);
    if (!bindings || !stateObj) return;

    const rawState = stateObj.state;
    const normalized = String(rawState ?? "").toLowerCase();

    for (const binding of bindings) {
      if (binding.type === "toggleClass") {
        const matches = this.matchesRule(binding, rawState, normalized);
        for (const cls of this.getClassList(binding)) {
          binding.el.classList.toggle(cls, matches);
        }
      } else if (binding.type === "motion") {
        const matches = this.matchesRule(binding, rawState, normalized);
        const classList = this.getClassList(binding, ["has-motion"]);
        const existingTimer = this.activeTimers.get(binding.key);
        if (matches) {
          classList.forEach((cls) => binding.el.classList.add(cls));
          if (existingTimer) {
            clearTimeout(existingTimer);
            this.activeTimers.delete(binding.key);
          }
        } else if (classList.some((cls) => binding.el.classList.contains(cls)) && !existingTimer) {
          const timeoutId = setTimeout(() => {
            classList.forEach((cls) => binding.el.classList.remove(cls));
            this.activeTimers.delete(binding.key);
          }, binding.offDelayMs ?? 25000);
          this.activeTimers.set(binding.key, timeoutId);
        }
      } else if (binding.type === "temperature") {
        const num = parseFloat(rawState);
        const unit = binding.unit ? ` ${binding.unit}` : "";
        binding.el.textContent = !isNaN(num) ? `${num.toFixed(binding.decimals ?? 1)}${unit}` : `${rawState}${unit}`;
      } else if (binding.type === "detection") {
        this.applyDetectionState(binding, normalized);
      }
    }
  }

  applyDetectionState(binding, normalized) {
    const el = binding.el;
    const isActive = (binding.activeWhen || ["on", "detected"]).some((v) => String(v).toLowerCase() === normalized);
    const isClear = (binding.clearWhen || ["off", "clear"]).some((v) => String(v).toLowerCase() === normalized);
    const existing = this.activeTimers.get(binding.key);

    if (isActive) {
      if (existing) {
        existing.forEach((id) => clearTimeout(id));
        this.activeTimers.delete(binding.key);
      }
      el.classList.add("is-visible", "is-active");
      el.classList.remove("is-faded");
      return;
    }

    if (isClear) {
      el.classList.remove("is-active");
      if (el.classList.contains("is-visible") && !existing) {
        const fadeAfterMs = binding.fadeAfterMs ?? 30000;
        const hideAfterMs = binding.hideAfterMs ?? 60000;
        const fadeTimer = setTimeout(() => {
          el.classList.add("is-faded");
        }, fadeAfterMs);
        const hideTimer = setTimeout(() => {
          el.classList.remove("is-visible", "is-active", "is-faded");
          this.activeTimers.delete(binding.key);
        }, hideAfterMs);
        this.activeTimers.set(binding.key, [fadeTimer, hideTimer]);
      }
      return;
    }

    if (existing) {
      existing.forEach((id) => clearTimeout(id));
      this.activeTimers.delete(binding.key);
    }
    el.classList.remove("is-visible", "is-active", "is-faded");
  }

  handleRoomClick(roomKey, roomEl) {
    const entry = this.roomBindings.get(roomKey);
    const action = entry?.room?.clickAction || { type: "toggleLight" };
    if (action.type !== "toggleLight") return;

    const entityId = action.entity || entry?.lightEntity || window.CONFIG.rooms?.[roomKey]?.lightEntity;
    if (entityId && window.ha) {
      window.ha.callService("light", "toggle", { entity_id: entityId });
    } else {
      roomEl.classList.toggle("is-lit");
    }
  }
}

customElements.define("ha-floorplan", HAFloorplan);
