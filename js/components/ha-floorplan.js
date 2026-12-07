/**
 * Scalable Floorplan Web Component: <ha-floorplan>
 *
 * Dynamically renders rooms, dividers, interactive widgets, and entity state
 * rules from a JSON configuration (default: floorplan.json), allowing layouts,
 * icon kinds, and state-to-color rules to be modified without editing code.
 */

const FLOORPLAN_NAMED_HEX = {
  yellow: "#fbbf24",
  orange: "#ff5722",
  "orange-pulse": "#ff5722",
  purple: "#a855f7",
  green: "#22c55e",
  blue: "#38bdf8",
  red: "#ef4444",
  "red-pulse": "#ef4444",
  amber: "#f59e0b",
  white: "#f9fafb",
  gray: "#334155"
};

const FLOORPLAN_NAMED_COLORS = new Set(Object.keys(FLOORPLAN_NAMED_HEX));

const FLOORPLAN_KIND_ALIASES = {
  pc: "desktop",
  nas: "server",
  plug: "smart-plug",
  pihole: "pi-hole",
  "adguard-home": "adguard",
  vpn: "wireguard",
  ha: "home-assistant",
  hass: "home-assistant",
  pve: "proxmox",
  zigbee: "iot-hub",
  zwave: "iot-hub",
  matter: "iot-hub",
  hub: "iot-hub",
  mesh: "deco",
  "mesh-node": "deco",
  ap: "access-point",
  "wifi-ap": "access-point",
  "unifi-ap": "access-point",
  "wifi-point": "access-point",
  "wifi-router": "wifi",
  switch: "network-switch",
  "ethernet-switch": "network-switch",
  "poe-switch": "network-switch",
  firewall: "gateway",
  shutter: "blinds",
  curtains: "blinds",
  "smart-lock": "lock",
  cast: "chromecast",
  avr: "amplifier",
  receiver: "amplifier",
  dstv: "dstv-stream",
  f1: "f1tv",
  "f1-tv": "f1tv",
  "fia-wec": "wec",
  "wec-tv": "wec",
  garage: "garage-door",
  refrigator: "refrigerator",
  fridge: "refrigerator",
  ac: "air-conditioner",
  cooler: "air-cooler",
  stove: "plate",
  hob: "plate",
  hotplate: "plate",
  washer: "washing-machine",
  geyser: "water-heater",
  boiler: "water-heater",
  kettle: "coffee-maker",
  coffee: "coffee-maker",
  pump: "pool-pump"
};

const FLOORPLAN_WIDGET_KINDS = {
  // Tech / Computing (Yellow when active)
  desktop: { icon: "icon-desktop", classes: ["pc-item", "device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home"] } },
  laptop: { icon: "icon-laptop", classes: ["pc-item", "device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home"] } },
  phone: { icon: "icon-phone", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home"] } },
  tablet: { icon: "icon-tablet", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home"] } },
  router: { icon: "icon-router", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home", "connected"] } },
  modem: { icon: "icon-modem", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home", "connected"] } },
  server: { icon: "icon-server", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home", "connected", "running"] } },
  printer: { icon: "icon-printer", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "printing", "idle"] } },
  camera: { icon: "icon-camera", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "recording", "streaming", "idle"] } },
  "smart-plug": { icon: "icon-smart-plug", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on"] } },
  "pi-hole": { icon: "icon-pi-hole", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "enabled", "active", "connected", "running"] } },
  adguard: { icon: "icon-adguard", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "enabled", "active", "connected", "running"] } },
  wireguard: { icon: "icon-wireguard", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "active", "running"] } },
  "home-assistant": { icon: "icon-home-assistant", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "active", "running", "home"] } },
  proxmox: { icon: "icon-proxmox", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "connected", "active"] } },
  docker: { icon: "icon-docker", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "connected", "active"] } },
  "iot-hub": { icon: "icon-iot-hub", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "active", "online", "running"] } },
  deco: { icon: "icon-deco", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "home", "connected", "online", "active"] } },
  "access-point": { icon: "icon-access-point", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "online", "active"] } },
  wifi: { icon: "icon-wifi", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "online", "active"] } },
  "network-switch": { icon: "icon-network-switch", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "online", "active", "running"] } },
  gateway: { icon: "icon-gateway", classes: ["device-tech", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "connected", "online", "active", "running"] } },

  // Doors & Openings (Orange pulsing when open/unlocked, blue when closed/locked)
  door: { custom: "door", classes: ["door-item", "device-door"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  "sliding-door": { custom: "sliding-door", classes: ["door-item", "device-door", "sliding"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  "double-door": { custom: "double-door", classes: ["door-item", "device-door"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  window: { icon: "icon-window", classes: ["door-item", "device-door"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  blinds: { icon: "icon-blinds", classes: ["door-item", "device-door"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  lock: { icon: "icon-lock", classes: ["door-item", "device-door"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open", "unlocked"] } },

  // Access / Gates (Orange pulsing when open, blue when closed)
  "garage-door": { custom: "garage-door", classes: ["access-item", "garage-door-widget"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  gate: { custom: "gate", classes: ["access-item", "gate-south"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },
  "pedestrian-gate": { custom: "pedestrian-gate", classes: ["access-item", "pedestrian-gate"], defaultRule: { type: "toggleClass", class: "is-open", when: ["on", "open"] } },

  // Media (Purple when playing/paused/on/idle)
  chromecast: { icon: "icon-cast", classes: ["cast-item", "device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  tv: { icon: "icon-tv", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  radio: { icon: "icon-radio", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  speaker: { icon: "icon-speaker", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  projector: { icon: "icon-projector", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  amplifier: { icon: "icon-amplifier", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  soundbar: { icon: "icon-soundbar", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  plex: { icon: "icon-plex", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  kodi: { icon: "icon-kodi", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  jellyfin: { icon: "icon-jellyfin", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  emby: { icon: "icon-emby", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  spotify: { icon: "icon-spotify", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  youtube: { icon: "icon-youtube", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  netflix: { icon: "icon-netflix", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  "dstv-stream": { icon: "icon-dstv-stream", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  f1tv: { icon: "icon-f1tv", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },
  wec: { icon: "icon-wec", classes: ["device-media", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["playing", "paused", "on", "idle"] } },

  // Appliances & Climate (Green when active)
  "air-conditioner": { icon: "icon-air-conditioner", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "cool", "heat", "heat_cool", "auto", "dry", "fan_only", "running"] } },
  refrigerator: { icon: "icon-refrigerator", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "cool", "cooling", "running"] } },
  microwave: { icon: "icon-microwave", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "cooking"] } },
  oven: { icon: "icon-oven", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "heat", "heating", "cooking", "running"] } },
  "air-fryer": { icon: "icon-air-fryer", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "cooking"] } },
  plate: { icon: "icon-plate", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "heat", "heating", "cooking", "running"] } },
  fan: { icon: "icon-fan", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "fan_only", "running"] } },
  "air-cooler": { icon: "icon-air-cooler", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "cool", "cooling", "fan_only", "running"] } },
  "washing-machine": { icon: "icon-washing-machine", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "washing", "spinning"] } },
  dishwasher: { icon: "icon-dishwasher", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "washing", "drying"] } },
  dryer: { icon: "icon-dryer", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "drying"] } },
  "water-heater": { icon: "icon-water-heater", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "heat", "heating", "eco", "electric", "performance"] } },
  heater: { icon: "icon-heater", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "heat", "heating", "auto"] } },
  vacuum: { icon: "icon-vacuum", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "cleaning", "returning", "running"] } },
  "coffee-maker": { icon: "icon-coffee-maker", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "brewing", "heating", "running"] } },
  "pool-pump": { icon: "icon-pool-pump", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running"] } },
  inverter: { icon: "icon-inverter", classes: ["device-appliance", "is-off"], defaultRule: { type: "toggleClass", class: "is-on", when: ["on", "running", "active", "inverting", "charging", "discharging", "battery", "grid"] } },

  // Security Detections
  detection: {
    custom: "detection",
    classes: ["detection-item"],
    defaultRule: {
      type: "detection",
      activeWhen: ["on", "detected"],
      clearWhen: ["off", "clear"],
      fadeAfterMs: 30000,
      hideAfterMs: 60000
    }
  }
};

class HAFloorplan extends HTMLElement {
  constructor() {
    super();
    this.floorplanConfig = null;
    this.entityBindings = new Map();
    this.roomBindings = new Map();
    this.latestStates = new Map();
    this.activeTimers = new Map();
    this._onInitialStates = null;
    this._onStateChanged = null;
    this._resizeObserver = null;
    this._hasMeasuredBBox = false;
  }

  connectedCallback() {
    this.attachStateListeners();
    this.attachResizeObserver();

    if (this.floorplanConfig) {
      this.applyConfig(this.floorplanConfig);
    } else {
      this.loadConfig();
    }
  }

  disconnectedCallback() {
    this.detachStateListeners();
    this.detachResizeObserver();
    this.clearTimers();
  }

  attachResizeObserver() {
    if (this._resizeObserver || typeof ResizeObserver !== "function") return;
    this._resizeObserver = new ResizeObserver(() => {
      if (!this._hasMeasuredBBox && this.floorplanConfig) {
        this.fitSvgViewBox(this.floorplanConfig);
      }
    });
    this._resizeObserver.observe(this);
  }

  detachResizeObserver() {
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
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
    const sources = [window.ha?.states, window._stateCache, this.latestStates];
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

  getEntityState(entityId) {
    if (!entityId) return null;
    return (
      this.latestStates.get(entityId) ||
      window._stateCache?.get(entityId) ||
      window.ha?.states?.get(entityId) ||
      null
    );
  }

  getStateValue(stateObj, attribute = null) {
    if (!stateObj) return undefined;
    if (!attribute) return stateObj.state;
    const attrs = stateObj.attributes;
    if (!attrs || typeof attrs !== "object") return undefined;
    if (Object.prototype.hasOwnProperty.call(attrs, attribute)) {
      return attrs[attribute];
    }
    let cur = attrs;
    for (const part of String(attribute).split(".")) {
      if (cur == null || typeof cur !== "object") return undefined;
      cur = cur[part];
    }
    return cur;
  }

  getStateForRef(entityId, attribute = null) {
    const stateObj = this.getEntityState(entityId);
    if (!stateObj) return null;
    if (!attribute) return stateObj;
    const val = this.getStateValue(stateObj, attribute);
    if (val === undefined || val === null) return null;
    return { state: val };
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

  resolveKind(kind) {
    const normalized = String(kind || "").toLowerCase();
    return FLOORPLAN_KIND_ALIASES[normalized] || normalized;
  }

  parseEntityRef(rawRef, explicitAttr = null) {
    const explicit = explicitAttr ? String(explicitAttr).trim() : null;
    if (!rawRef || typeof rawRef !== "string") {
      return { entityId: null, attribute: explicit || null };
    }
    const pipeIdx = rawRef.indexOf("|");
    if (pipeIdx === -1) {
      return {
        entityId: rawRef.trim() || null,
        attribute: explicit || null
      };
    }
    return {
      entityId: rawRef.slice(0, pipeIdx).trim() || null,
      attribute: explicit || rawRef.slice(pipeIdx + 1).trim() || null
    };
  }

  resolveEntityRef(binding) {
    if (!binding) return { entityId: null, attribute: null };
    if (typeof binding === "string") return this.parseEntityRef(binding);
    const explicitAttr = binding.attribute || null;
    if (binding.entity) return this.parseEntityRef(binding.entity, explicitAttr);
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
      if (typeof current === "string" && current) {
        return this.parseEntityRef(current, explicitAttr);
      }
    }
    return { entityId: null, attribute: explicitAttr ? String(explicitAttr).trim() : null };
  }

  resolveEntity(binding) {
    return this.resolveEntityRef(binding).entityId;
  }

  renderSvgDefs() {
    return `
      <defs>
        <!-- Tech & Network Icons -->
        <g id="icon-desktop" transform="translate(-11 -7) scale(1.5)">
          <rect x="2" y="2" width="28" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="16" y1="21" x2="16" y2="26" stroke="currentColor" stroke-width="2.5"/>
          <line x1="10" y1="26" x2="22" y2="26" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="33" y="7" width="9" height="19" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="37.5" cy="11" r="1.2" fill="currentColor"/>
        </g>

        <g id="icon-laptop" transform="translate(-8 -8.25) scale(1.5)">
          <rect x="4" y="5" width="24" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="1" y1="25" x2="31" y2="25" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
        </g>

        <g id="icon-phone" transform="translate(-6 -8.5) scale(1.5)">
          <rect x="5" y="2" width="16" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="11" y1="6" x2="15" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="13" cy="26" r="1.4" fill="currentColor"/>
        </g>

        <g id="icon-tablet" transform="translate(-8 -8) scale(1.5)">
          <rect x="2" y="3" width="26" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="24.5" cy="13" r="1.3" fill="currentColor"/>
        </g>

        <g id="icon-router" transform="translate(-8 -8) scale(1.5)">
          <rect x="2" y="16" width="28" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="8" y1="16" x2="6" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="24" y1="16" x2="26" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M12 9a6 6 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="8" cy="21" r="1.2" fill="currentColor"/>
          <circle cx="13" cy="21" r="1.2" fill="currentColor"/>
          <circle cx="18" cy="21" r="1.2" fill="currentColor"/>
        </g>

        <g id="icon-modem" transform="translate(-7 -8.5) scale(1.5)">
          <rect x="5" y="3" width="18" height="26" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="10" cy="9" r="1.3" fill="currentColor"/>
          <circle cx="14" cy="9" r="1.3" fill="currentColor"/>
          <circle cx="18" cy="9" r="1.3" fill="currentColor"/>
          <line x1="9" y1="23" x2="19" y2="23" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="14" y1="29" x2="14" y2="33" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </g>

        <g id="icon-server" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="4" width="26" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <rect x="3" y="16" width="26" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <circle cx="8" cy="8.5" r="1.2" fill="currentColor"/>
          <circle cx="8" cy="20.5" r="1.2" fill="currentColor"/>
          <line x1="16" y1="8.5" x2="25" y2="8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="16" y1="20.5" x2="25" y2="20.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-printer" transform="translate(-8 -8) scale(1.5)">
          <rect x="7" y="3" width="16" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>
          <rect x="3" y="9" width="24" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <rect x="7" y="17" width="16" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="22" cy="13" r="1.2" fill="currentColor"/>
        </g>

        <g id="icon-camera" transform="translate(-8 -7.5) scale(1.5)">
          <rect x="2" y="7" width="20" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <polygon points="22,11 30,7 30,21 22,17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="10" cy="14" r="3" fill="none" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-smart-plug" transform="translate(-7 -8) scale(1.5)">
          <rect x="4" y="4" width="20" height="20" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="10" y1="10" x2="10" y2="14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="18" y1="10" x2="18" y2="14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="14" cy="19" r="1.6" fill="currentColor"/>
        </g>

        <g id="icon-pi-hole" transform="translate(-8 -8.5) scale(1.5)">
          <path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M12 4.5L15 2l3 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="15" cy="15" r="4.6" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M15 10.4a4.6 4.6 0 0 1 4.6 4.6M15 19.6a4.6 4.6 0 0 1-4.6-4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="15" cy="15" r="1.5" fill="currentColor"/>
        </g>

        <g id="icon-adguard" transform="translate(-8 -8.5) scale(1.5)">
          <path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M10.5 15.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <g id="icon-wireguard" transform="translate(-8 -8.5) scale(1.5)">
          <path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M11.5 17.5c0-2.6 7-1.6 7-4.8 0-1.8-1.5-3.2-3.5-3.2s-3.5 1.4-3.5 3.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
          <circle cx="15" cy="20.5" r="1.5" fill="currentColor"/>
        </g>

        <g id="icon-home-assistant" transform="translate(-8 -8) scale(1.5)">
          <path d="M4 14L15 4l11 10M7 12v14h16V12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          <line x1="15" y1="26" x2="15" y2="14.5" stroke="currentColor" stroke-width="2"/>
          <line x1="15" y1="21" x2="10.8" y2="17.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
          <line x1="15" y1="19" x2="19.2" y2="16.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
          <circle cx="15" cy="13" r="1.5" fill="currentColor"/>
          <circle cx="10.2" cy="16.8" r="1.4" fill="currentColor"/>
          <circle cx="19.8" cy="15.8" r="1.4" fill="currentColor"/>
        </g>

        <g id="icon-proxmox" transform="translate(-8 -8) scale(1.5)">
          <path d="M5 7l8 8-8 8M25 7l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M10 5l5 5 5-5M10 25l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <g id="icon-docker" transform="translate(-9 -8) scale(1.5)">
          <path d="M3 17h21c-.6 5.2-4 8.2-10 8.2-6.8 0-11-3.4-11-8.2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="7.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <rect x="12.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <rect x="17.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <rect x="12.5" y="6.2" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <path d="M24 15.5c2-1.5 3.6-1.4 4.5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-iot-hub" transform="translate(-8 -8) scale(1.5)">
          <polygon points="15,9.5 19.8,12.2 19.8,17.8 15,20.5 10.2,17.8 10.2,12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
          <line x1="15" y1="9.5" x2="15" y2="4.8" stroke="currentColor" stroke-width="2"/>
          <line x1="19.8" y1="15" x2="25.2" y2="15" stroke="currentColor" stroke-width="2"/>
          <line x1="15" y1="20.5" x2="15" y2="25.2" stroke="currentColor" stroke-width="2"/>
          <line x1="10.2" y1="15" x2="4.8" y2="15" stroke="currentColor" stroke-width="2"/>
          <circle cx="15" cy="3.5" r="1.6" fill="currentColor"/>
          <circle cx="26.5" cy="15" r="1.6" fill="currentColor"/>
          <circle cx="15" cy="26.5" r="1.6" fill="currentColor"/>
          <circle cx="3.5" cy="15" r="1.6" fill="currentColor"/>
        </g>

        <g id="icon-deco" transform="translate(-7 -8.5) scale(1.5)">
          <rect x="6" y="7" width="16" height="23" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <path d="M6 12c3.5 2.4 12.5 2.4 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M10.5 4a5 5 0 0 1 7 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="14" cy="25.5" r="1.4" fill="currentColor"/>
        </g>

        <g id="icon-access-point" transform="translate(-8 -8) scale(1.5)">
          <circle cx="15" cy="15" r="11.5" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <circle cx="15" cy="15" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="15" cy="15" r="1.4" fill="currentColor"/>
        </g>

        <g id="icon-wifi" transform="translate(-8 -7.5) scale(1.5)">
          <path d="M4 11a16 16 0 0 1 22 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M7.8 15.5a10.5 10.5 0 0 1 14.4 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M11.6 19.8a5.2 5.2 0 0 1 6.8 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
          <circle cx="15" cy="24" r="1.8" fill="currentColor"/>
        </g>

        <g id="icon-network-switch" transform="translate(-9 -7) scale(1.5)">
          <rect x="2" y="9" width="30" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <rect x="6" y="13" width="3" height="4" fill="currentColor"/>
          <rect x="11" y="13" width="3" height="4" fill="currentColor"/>
          <rect x="16" y="13" width="3" height="4" fill="currentColor"/>
          <rect x="21" y="13" width="3" height="4" fill="currentColor"/>
          <circle cx="28" cy="15" r="1.3" fill="currentColor"/>
        </g>

        <g id="icon-gateway" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="6" width="24" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <line x1="11" y1="6" x2="11" y2="24" stroke="currentColor" stroke-width="1.8"/>
          <line x1="19" y1="6" x2="19" y2="24" stroke="currentColor" stroke-width="1.8"/>
          <circle cx="7" cy="12" r="1.2" fill="currentColor"/>
          <circle cx="15" cy="15" r="1.4" fill="currentColor"/>
          <circle cx="23" cy="18" r="1.2" fill="currentColor"/>
        </g>

        <!-- Door & Opening Icons -->
        <g id="icon-door" transform="translate(-6.5 -8.5) scale(1.5)">
          <rect class="door-frame" x="3" y="3" width="20" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <circle class="door-knob" cx="17" cy="17" r="2" fill="currentColor"/>
        </g>

        <g id="icon-sliding-door" transform="translate(-4.5 -9.5) scale(1.5)">
          <rect x="2" y="2" width="14" height="34" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="2" y1="18" x2="16" y2="18" stroke="currentColor" stroke-width="2"/>
          <line x1="8" y1="8" x2="8" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="8" y1="24" x2="8" y2="28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-double-door" transform="translate(-9 -8.5) scale(1.5)">
          <rect x="2" y="3" width="32" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="18" y1="3" x2="18" y2="31" stroke="currentColor" stroke-width="2"/>
          <circle cx="14" cy="17" r="1.6" fill="currentColor"/>
          <circle cx="22" cy="17" r="1.6" fill="currentColor"/>
        </g>

        <g id="icon-window" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="4" width="24" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="15" y1="4" x2="15" y2="26" stroke="currentColor" stroke-width="2"/>
          <line x1="3" y1="15" x2="27" y2="15" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-blinds" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="4" width="24" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/>
          <line x1="3" y1="14" x2="27" y2="14" stroke="currentColor" stroke-width="2"/>
          <line x1="3" y1="19" x2="27" y2="19" stroke="currentColor" stroke-width="2"/>
          <line x1="22" y1="9" x2="22" y2="23" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </g>

        <g id="icon-lock" transform="translate(-7 -8.5) scale(1.5)">
          <path d="M8 13V9a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="5" y="13" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="14" cy="20" r="1.8" fill="currentColor"/>
        </g>

        <!-- Media Icons -->
        <g id="icon-cast" transform="translate(-8 -7) scale(1.5)">
          <path d="M2 18A6 6 0 0 1 8 24M2 13A11 11 0 0 1 13 24M2 22h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="2" y="4" width="28" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/>
        </g>

        <g id="icon-tv" transform="translate(-9 -7.5) scale(1.5)">
          <rect x="3" y="3" width="30" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/>
          <line x1="13" y1="27" x2="23" y2="27" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="18" y1="23" x2="18" y2="27" stroke="currentColor" stroke-width="2.5"/>
        </g>

        <g id="icon-radio" transform="translate(-8 -8) scale(1.5)">
          <rect x="2" y="10" width="28" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="7" y1="10" x2="22" y2="3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="10" cy="19" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="22" cy="16" r="2" fill="currentColor"/>
          <line x1="19" y1="22" x2="25" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-speaker" transform="translate(-7 -8.5) scale(1.5)">
          <rect x="4" y="2" width="18" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="13" cy="9" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="13" cy="20" r="4.8" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <circle cx="13" cy="20" r="1.4" fill="currentColor"/>
        </g>

        <g id="icon-projector" transform="translate(-9 -7.5) scale(1.5)">
          <rect x="2" y="7" width="30" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="22" cy="14.5" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <circle cx="22" cy="14.5" r="1.4" fill="currentColor"/>
          <line x1="6" y1="12" x2="12" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="6" y1="17" x2="12" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-amplifier" transform="translate(-9 -7) scale(1.5)">
          <rect x="2" y="6" width="30" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="8" cy="14" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="26" cy="14" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/>
          <rect x="13" y="11" width="8" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>
        </g>

        <g id="icon-soundbar" transform="translate(-9 -6.5) scale(1.5)">
          <rect x="2" y="9" width="32" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="8" cy="14" r="1.5" fill="currentColor"/>
          <line x1="13" y1="14" x2="23" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="28" cy="14" r="1.5" fill="currentColor"/>
        </g>

        <g id="icon-plex" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="3" width="24" height="24" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <polygon points="10.5,7.5 21.5,15 10.5,22.5 14.8,15" fill="currentColor"/>
        </g>

        <g id="icon-kodi" transform="translate(-8 -8) scale(1.5)">
          <polygon points="15,2.5 27.5,15 15,27.5 2.5,15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
          <line x1="9" y1="9" x2="9" y2="21" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>
          <line x1="9" y1="15" x2="17" y2="7.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
          <line x1="9" y1="15" x2="17" y2="22.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
          <line x1="18" y1="12" x2="22.5" y2="15" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
          <line x1="18" y1="18" x2="22.5" y2="15" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
        </g>

        <g id="icon-jellyfin" transform="translate(-8 -8) scale(1.5)">
          <path d="M15 3.5C9.5 12.2 5.2 18.2 7 21.8c1.4 2.8 14.6 2.8 16 0 1.8-3.6-2.5-9.6-8-18.3z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M15 11.2c-2.6 4.2-4.4 7-3.4 8.5.7 1.1 6.1 1.1 6.8 0 1-1.5-.8-4.3-3.4-8.5z" fill="currentColor"/>
        </g>

        <g id="icon-emby" transform="translate(-8 -8) scale(1.5)">
          <polygon points="15,2.5 27.5,15 15,27.5 2.5,15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
          <polygon points="12.2,10 21.2,15 12.2,20" fill="currentColor"/>
        </g>

        <g id="icon-spotify" transform="translate(-8 -8) scale(1.5)">
          <circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <path d="M8.8 11.5c4-1.3 8.8-1.1 12.6.8M9.8 15.4c3.2-1 7.2-.9 10.3.6M10.8 19.2c2.5-.8 5.5-.6 7.9.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
        </g>

        <g id="icon-youtube" transform="translate(-8 -8) scale(1.5)">
          <rect x="2.5" y="5.5" width="25" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="2.3"/>
          <polygon points="12.5,10.5 20.5,15 12.5,19.5" fill="currentColor"/>
        </g>

        <g id="icon-netflix" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="3" width="24" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M9.5 21.5V8.5l11 13V8.5" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <g id="icon-dstv-stream" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="3" width="24" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M9.5 8.5h4.5a6.5 6.5 0 0 1 0 13H9.5z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M21 12a4.5 4.5 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-f1tv" transform="translate(-8 -8) scale(1.5)">
          <path d="M3 20l4.5-9.5H19M7.5 16h8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M22.5 10.5l-2 9.5M19.5 12l3-1.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <g id="icon-wec" transform="translate(-8 -8) scale(1.5)">
          <ellipse cx="15" cy="15" rx="12" ry="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M7.5 11.5l2.5 7 3-5 3 5 2.5-7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M20.5 12h3.5m-3.5 3h3m-3.5 3h3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <!-- Appliance & Climate Icons -->
        <g id="icon-air-conditioner" transform="translate(-9 -7.5) scale(1.5)">
          <rect x="2" y="4" width="30" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="6" y1="14" x2="28" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M9 21q2 3 0 6M17 21q2 3 0 6M25 21q2 3 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-refrigerator" transform="translate(-7 -9) scale(1.5)">
          <rect x="5" y="2" width="18" height="30" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="5" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="2"/>
          <line x1="9" y1="6" x2="9" y2="9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="9" y1="16" x2="9" y2="23" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
        </g>

        <g id="icon-microwave" transform="translate(-9 -7.5) scale(1.5)">
          <rect x="2" y="4" width="30" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <rect x="5.5" y="8" width="17" height="12" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <line x1="26" y1="11" x2="26" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="26" cy="7.5" r="1" fill="currentColor"/>
        </g>

        <g id="icon-oven" transform="translate(-8 -8.5) scale(1.5)">
          <rect x="3" y="3" width="24" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/>
          <circle cx="9" cy="6" r="1.1" fill="currentColor"/>
          <circle cx="15" cy="6" r="1.1" fill="currentColor"/>
          <circle cx="21" cy="6" r="1.1" fill="currentColor"/>
          <line x1="9" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <rect x="7" y="15" width="16" height="10" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-air-fryer" transform="translate(-7 -8.5) scale(1.5)">
          <rect x="5" y="3" width="18" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="14" cy="8.5" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/>
          <line x1="6" y1="15" x2="22" y2="15" stroke="currentColor" stroke-width="2"/>
          <line x1="11" y1="19" x2="17" y2="19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        </g>

        <g id="icon-plate" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="3" width="24" height="24" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="20" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="10" cy="20" r="2.3" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="20" cy="20" r="3" fill="none" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-fan" transform="translate(-8 -8) scale(1.5)">
          <circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="15" cy="15" r="2.2" fill="currentColor"/>
          <path d="M15 13c-3-4-2-8.5 1.5-8.5S20 9 15 13M17 15c4-3 8.5-2 8.5 1.5S21 20 17 15M15 17c3 4 2 8.5-1.5 8.5S10 21 15 17M13 15c-4 3-8.5 2-8.5-1.5S9 10 13 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
        </g>

        <g id="icon-air-cooler" transform="translate(-7 -8.5) scale(1.5)">
          <rect x="4" y="2" width="20" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="4" y1="8" x2="24" y2="8" stroke="currentColor" stroke-width="2"/>
          <line x1="8" y1="13" x2="20" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="8" y1="17" x2="20" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="8" y1="21" x2="20" y2="21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <line x1="8" y1="26" x2="20" y2="26" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-washing-machine" transform="translate(-8 -8.5) scale(1.5)">
          <rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/>
          <circle cx="21" cy="5.5" r="1.3" fill="currentColor"/>
          <line x1="7" y1="5.5" x2="13" y2="5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="15" cy="19" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M11 19q4 3 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </g>

        <g id="icon-dishwasher" transform="translate(-8 -8.5) scale(1.5)">
          <rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/>
          <line x1="10" y1="5.5" x2="20" y2="5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="11" cy="19" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <circle cx="19" cy="19" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
        </g>

        <g id="icon-dryer" transform="translate(-8 -8.5) scale(1.5)">
          <rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/>
          <circle cx="21" cy="5.5" r="1.3" fill="currentColor"/>
          <circle cx="15" cy="19" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/>
          <path d="M12 16c2 2 4 4 6 6M18 16c-2 2-4 4-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </g>

        <g id="icon-water-heater" transform="translate(-7 -9) scale(1.5)">
          <rect x="5" y="4" width="18" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="10" y1="28" x2="10" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="18" y1="28" x2="18" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M14 11c-2.5 3-3 5-3 6.5a3 3 0 0 0 6 0c0-1.5-.5-3.5-3-6.5z" fill="none" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-heater" transform="translate(-8 -8) scale(1.5)">
          <rect x="3" y="10" width="24" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <line x1="9" y1="10" x2="9" y2="26" stroke="currentColor" stroke-width="2"/>
          <line x1="15" y1="10" x2="15" y2="26" stroke="currentColor" stroke-width="2"/>
          <line x1="21" y1="10" x2="21" y2="26" stroke="currentColor" stroke-width="2"/>
          <path d="M9 6q2-2 0-4M15 6q2-2 0-4M21 6q2-2 0-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </g>

        <g id="icon-vacuum" transform="translate(-8 -8) scale(1.5)">
          <circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <path d="M7 10a10 10 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <circle cx="15" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="15" cy="16" r="1" fill="currentColor"/>
        </g>

        <g id="icon-coffee-maker" transform="translate(-8 -8.5) scale(1.5)">
          <path d="M5 4h18v6H5zM7 10v16h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M12 15h8v6a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-6z" fill="none" stroke="currentColor" stroke-width="2"/>
          <path d="M20 16h2a2 2 0 0 1 0 4h-2" fill="none" stroke="currentColor" stroke-width="2"/>
        </g>

        <g id="icon-pool-pump" transform="translate(-8 -8) scale(1.5)">
          <rect x="4" y="10" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="22" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <circle cx="22" cy="16" r="2" fill="currentColor"/>
          <line x1="22" y1="6" x2="22" y2="10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          <line x1="28" y1="16" x2="31" y2="16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
        </g>

        <g id="icon-inverter" transform="translate(-8 -8.5) scale(1.5)">
          <rect x="4" y="3" width="20" height="26" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>
          <rect x="8" y="6.5" width="12" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <polygon points="15,14 10.5,20 14,20 13,25 17.5,19 14,19" fill="currentColor"/>
          <line x1="9" y1="29" x2="9" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="19" y1="29" x2="19" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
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
    const movable = (widget.positions || widget.locations) ? ["widget-movable"] : [];
    const classes = Array.isArray(widget.initialClasses)
      ? [...widget.initialClasses, ...movable]
      : [...defaultClasses, ...movable, ...(Array.isArray(widget.extraClasses) ? widget.extraClasses : [])];
    return this.escapeAttr(classes.join(" "));
  }

  renderAccessWithOptionalLabel(widget, classAttr, idAttr, titleAttr, transform, innerMarkup) {
    if (widget.labelPos) {
      const lp = widget.labelPos;
      const labelHtml = widget.label
        ? `<text class="${this.escapeAttr(lp.className || "access-label")}" x="${lp.x}" y="${lp.y}" text-anchor="middle">${this.escapeAttr(widget.label)}</text>`
        : "";
      const scaleAttr = widget.scale != null ? ` transform="scale(${widget.scale})"` : "";
      return `
        ${labelHtml}
        <g transform="${transform}">
          <g class="${classAttr}" ${idAttr}${scaleAttr}${titleAttr}>
            ${innerMarkup}
          </g>
        </g>
      `;
    }
    const scaleSuffix = widget.scale != null ? ` scale(${widget.scale})` : "";
    return `
      <g class="${classAttr}" ${idAttr} transform="${transform}${scaleSuffix}"${titleAttr}>
        ${innerMarkup}
        ${widget.label ? `<text class="access-label" x="62" y="-5" text-anchor="middle">${this.escapeAttr(widget.label)}</text>` : ""}
      </g>
    `;
  }

  renderWidget(widget) {
    const kind = this.resolveKind(widget.kind);
    const spec = FLOORPLAN_WIDGET_KINDS[kind];
    if (!spec) return "";

    const idAttr = `id="${this.escapeAttr(widget.id)}"`;
    const titleAttr = widget.title ? ` title="${this.escapeAttr(widget.title)}"` : "";
    const transform = `translate(${widget.x}, ${widget.y})`;
    const classAttr = this.getWidgetClassAttr(widget, spec.classes);

    if (spec.icon) {
      const scaleSuffix = widget.scale != null ? ` scale(${widget.scale})` : "";
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}${scaleSuffix}"${titleAttr}>
          <use href="#${spec.icon}" />
        </g>
      `;
    }

    if (spec.custom === "door") {
      const scaleSuffix = widget.scale != null ? ` scale(${widget.scale})` : "";
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}${scaleSuffix}"${titleAttr}>
          <g transform="translate(-6.5 -8.5) scale(1.5)">
            <rect class="door-frame" x="3" y="3" width="20" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
            <line class="door-open-gap" x1="3" y1="31" x2="23" y2="31" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3" opacity="0"/>
            <g transform="translate(3, 17)">
              <g class="door-leaf">
                <rect x="0" y="-14" width="20" height="28" rx="2" fill="#151a24" stroke="currentColor" stroke-width="2.3"/>
                <circle class="door-knob" cx="14" cy="0" r="2" fill="currentColor"/>
              </g>
            </g>
          </g>
        </g>
      `;
    }

    if (spec.custom === "sliding-door") {
      const scaleSuffix = widget.scale != null ? ` scale(${widget.scale})` : "";
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}${scaleSuffix}"${titleAttr}>
          <g transform="translate(-4.5 -9.5) scale(1.5)">
            <rect class="door-frame" x="2" y="2" width="14" height="34" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
            <line class="door-open-gap" x1="9" y1="20" x2="9" y2="33" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3" opacity="0"/>
            <g class="sliding-door-fixed">
              <rect x="2" y="2" width="14" height="16" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/>
              <line x1="8" y1="8" x2="8" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </g>
            <g class="sliding-door-panel">
              <rect x="2" y="18" width="14" height="18" rx="1.5" fill="#151a24" stroke="currentColor" stroke-width="2.3"/>
              <line x1="8" y1="24" x2="8" y2="28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </g>
          </g>
        </g>
      `;
    }

    if (spec.custom === "double-door") {
      const scaleSuffix = widget.scale != null ? ` scale(${widget.scale})` : "";
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}${scaleSuffix}"${titleAttr}>
          <g transform="translate(-9 -8.5) scale(1.5)">
            <rect class="door-frame" x="2" y="3" width="32" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/>
            <line class="door-open-gap" x1="2" y1="31" x2="34" y2="31" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3" opacity="0"/>
            <g transform="translate(2, 17)">
              <g class="double-door-leaf-left">
                <rect x="0" y="-14" width="16" height="28" rx="1.5" fill="#151a24" stroke="currentColor" stroke-width="2.2"/>
                <circle cx="12" cy="0" r="1.6" fill="currentColor"/>
              </g>
            </g>
            <g transform="translate(34, 17)">
              <g class="double-door-leaf-right">
                <rect x="-16" y="-14" width="16" height="28" rx="1.5" fill="#151a24" stroke="currentColor" stroke-width="2.2"/>
                <circle cx="-12" cy="0" r="1.6" fill="currentColor"/>
              </g>
            </g>
          </g>
        </g>
      `;
    }

    if (spec.custom === "garage-door") {
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}"${titleAttr}>
          <rect x="0" y="0" width="125" height="38" rx="4" class="garage-door-box" />
          <line class="garage-slat" x1="6" y1="10" x2="119" y2="10" stroke="currentColor" stroke-width="2"/>
          <line class="garage-slat" x1="6" y1="19" x2="119" y2="19" stroke="currentColor" stroke-width="2"/>
          <line class="garage-slat" x1="6" y1="28" x2="119" y2="28" stroke="currentColor" stroke-width="2"/>
          <text class="access-label" x="62" y="-5" text-anchor="middle">${this.escapeAttr(widget.label || "GARAGE DOOR")}</text>
        </g>
      `;
    }

    if (spec.custom === "gate") {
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
      return this.renderAccessWithOptionalLabel(widget, classAttr, idAttr, titleAttr, transform, gridMarkup);
    }

    if (spec.custom === "pedestrian-gate") {
      const swingMarkup = `
        <rect x="0" y="0" width="56" height="68" rx="3" fill="none" stroke="currentColor" stroke-width="2.6" />
        <line class="door-open-gap" x1="0" y1="68" x2="56" y2="68" stroke="currentColor" stroke-width="1.8" stroke-dasharray="4 4" opacity="0" />
        <g transform="translate(0, 34)">
          <g class="pedestrian-gate-leaf">
            <rect x="0" y="-34" width="56" height="68" rx="3" fill="#151a24" stroke="currentColor" stroke-width="2.4" />
            <line x1="0" y1="-16" x2="56" y2="-16" stroke="currentColor" stroke-width="2.4" />
            <line x1="0" y1="16" x2="56" y2="16" stroke="currentColor" stroke-width="2.4" />
            <line x1="10" y1="-28" x2="10" y2="28" stroke="currentColor" stroke-width="2.1" />
            <line x1="20" y1="-28" x2="20" y2="28" stroke="currentColor" stroke-width="2.1" />
            <line x1="30" y1="-28" x2="30" y2="28" stroke="currentColor" stroke-width="2.1" />
            <line x1="40" y1="-28" x2="40" y2="28" stroke="currentColor" stroke-width="2.1" />
            <line x1="48" y1="-28" x2="48" y2="28" stroke="currentColor" stroke-width="2.1" />
            <circle cx="51" cy="0" r="2.2" fill="currentColor" />
          </g>
        </g>
      `;
      return this.renderAccessWithOptionalLabel(widget, classAttr, idAttr, titleAttr, transform, swingMarkup);
    }

    if (spec.custom === "detection") {
      const glyph = widget.glyph || "person";
      const ariaAttr = widget.ariaLabel ? ` aria-label="${this.escapeAttr(widget.ariaLabel)}"` : "";
      const titleEl = widget.title ? `<title>${this.escapeAttr(widget.title)}</title>` : "";
      return `
        <g class="${classAttr}" ${idAttr} transform="${transform}" role="img"${ariaAttr}>
          ${titleEl}
          <use href="#glyph-${this.escapeAttr(glyph)}" />
        </g>
      `;
    }

    return "";
  }

  shouldAutoCenterViewBox(config) {
    if (!config) return true;
    if (config.autoCenter === true) return true;
    const raw = typeof config.viewBox === "string" ? config.viewBox.trim().toLowerCase() : "";
    return !raw || raw === "auto";
  }

  getViewBoxPadding(config) {
    const pad = Number(config?.viewBoxPadding);
    return Number.isFinite(pad) && pad >= 0 ? pad : 16;
  }

  computeAutoViewBox(config) {
    if (!config) return "0 0 940 940";

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    const includePoint = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    };

    const includeBox = (x1, y1, x2, y2) => {
      includePoint(x1, y1);
      includePoint(x2, y2);
    };

    for (const room of config.rooms || []) {
      const s = room.shape || {};
      if (s.type === "polygon" && typeof s.points === "string") {
        const coords = s.points.trim().split(/[\s,]+/).map(Number);
        for (let i = 0; i + 1 < coords.length; i += 2) {
          includePoint(coords[i], coords[i + 1]);
        }
      } else if (Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.width) && Number.isFinite(s.height)) {
        includeBox(s.x, s.y, s.x + s.width, s.y + s.height);
      }
      if (room.tempLabel && Number.isFinite(room.tempLabel.x) && Number.isFinite(room.tempLabel.y)) {
        includeBox(room.tempLabel.x - 16, room.tempLabel.y - 16, room.tempLabel.x + 56, room.tempLabel.y + 8);
      }
    }

    for (const divider of config.dividers || []) {
      if (divider.type === "line") {
        includePoint(divider.x1, divider.y1);
        includePoint(divider.x2, divider.y2);
      }
    }

    for (const widget of config.widgets || []) {
      if (!Number.isFinite(widget.x) || !Number.isFinite(widget.y)) continue;
      const scale = Number.isFinite(widget.scale) ? widget.scale : 1;
      const kind = this.resolveKind(widget.kind);
      if (kind === "gate") {
        includeBox(widget.x - 55 * scale, widget.y - 22 * scale, widget.x + 138 * scale, widget.y + 48 * scale);
      } else if (kind === "garage-door") {
        includeBox(widget.x, widget.y - 22 * scale, widget.x + 122 * scale, widget.y + 44 * scale);
      } else if (kind === "pedestrian-gate") {
        includeBox(widget.x - 8 * scale, widget.y - 10 * scale, widget.x + 58 * scale, widget.y + 66 * scale);
      } else {
        includeBox(widget.x - 24 * scale, widget.y - 24 * scale, widget.x + 48 * scale, widget.y + 48 * scale);
      }
      if (widget.labelPos && Number.isFinite(widget.labelPos.x) && Number.isFinite(widget.labelPos.y)) {
        includeBox(widget.labelPos.x - 44, widget.labelPos.y - 16, widget.labelPos.x + 44, widget.labelPos.y + 8);
      }
    }

    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
      return "0 0 940 940";
    }

    const pad = this.getViewBoxPadding(config);
    const vx = Math.floor(minX - pad);
    const vy = Math.floor(minY - pad);
    const vw = Math.max(1, Math.ceil((maxX - minX) + pad * 2));
    const vh = Math.max(1, Math.ceil((maxY - minY) + pad * 2));
    return `${vx} ${vy} ${vw} ${vh}`;
  }

  fitSvgViewBox(config = this.floorplanConfig) {
    if (!config || !this.shouldAutoCenterViewBox(config)) return false;
    const svg = this.querySelector?.("svg.floorplan-svg");
    const contentGroup = this.querySelector?.(".floorplan-content");
    if (!svg || !contentGroup || typeof contentGroup.getBBox !== "function") return false;

    const rect = typeof svg.getBoundingClientRect === "function" ? svg.getBoundingClientRect() : null;
    if (rect && (rect.width <= 0 || rect.height <= 0)) return false;

    try {
      const bbox = contentGroup.getBBox();
      if (!bbox || bbox.width <= 0 || bbox.height <= 0) return false;
      const pad = this.getViewBoxPadding(config);
      const vx = Math.floor(bbox.x - pad);
      const vy = Math.floor(bbox.y - pad);
      const vw = Math.max(1, Math.ceil(bbox.width + pad * 2));
      const vh = Math.max(1, Math.ceil(bbox.height + pad * 2));
      svg.setAttribute("viewBox", `${vx} ${vy} ${vw} ${vh}`);
      this._hasMeasuredBBox = true;
      return true;
    } catch (_err) {
      return false;
    }
  }

  render(config = this.floorplanConfig) {
    if (!config) return;
    this._hasMeasuredBBox = false;
    const autoCenter = this.shouldAutoCenterViewBox(config);
    const rawViewBox = autoCenter ? this.computeAutoViewBox(config) : config.viewBox;
    const viewBox = this.escapeAttr(rawViewBox);
    const preserveAspectRatio = this.escapeAttr(config.preserveAspectRatio || "xMidYMid meet");
    const dividersHtml = (config.dividers || []).map((d) => this.renderDivider(d)).join("\n");
    const roomsHtml = (config.rooms || []).map((r) => this.renderRoom(r)).join("\n");
    const widgetsHtml = (config.widgets || []).map((w) => this.renderWidget(w)).join("\n");

    this.innerHTML = `
      <svg class="floorplan-svg" viewBox="${viewBox}" preserveAspectRatio="${preserveAspectRatio}">
        ${this.renderSvgDefs()}
        <g class="floorplan-content">
          ${roomsHtml}
          ${dividersHtml}
          ${widgetsHtml}
        </g>
      </svg>
    `;

    this.fitSvgViewBox(config);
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
    const kind = this.resolveKind(widget.kind);
    const spec = FLOORPLAN_WIDGET_KINDS[kind];
    return spec?.defaultRule ? [spec.defaultRule] : [];
  }

  getClassList(binding, fallback = []) {
    const classes = [];
    if (Array.isArray(binding.classes)) {
      classes.push(...binding.classes.filter(Boolean));
    } else if (binding.class) {
      classes.push(binding.class);
    }

    if (binding.color) {
      const colorName = String(binding.color).toLowerCase();
      if (FLOORPLAN_NAMED_COLORS.has(colorName)) {
        classes.push(`color-${colorName}`);
      }
    }

    return classes.length > 0 ? classes : fallback;
  }

  resolveColorValue(color) {
    if (!color) return null;
    const trimmed = String(color).trim();
    const lower = trimmed.toLowerCase();
    return FLOORPLAN_NAMED_HEX[lower] || trimmed;
  }

  parseHexRgb(color) {
    if (!color || typeof color !== "string") return null;
    const m = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return null;
    let hex = m[1];
    if (hex.length === 3) {
      hex = hex.split("").map((ch) => ch + ch).join("");
    }
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16)
    ];
  }

  mixColors(minColor, maxColor, ratio) {
    const t = Math.min(1, Math.max(0, ratio));
    const c1Str = this.resolveColorValue(minColor);
    const c2Str = this.resolveColorValue(maxColor);
    const rgb1 = this.parseHexRgb(c1Str);
    const rgb2 = this.parseHexRgb(c2Str);
    if (rgb1 && rgb2) {
      const r = Math.round(rgb1[0] + (rgb2[0] - rgb1[0]) * t);
      const g = Math.round(rgb1[1] + (rgb2[1] - rgb1[1]) * t);
      const b = Math.round(rgb1[2] + (rgb2[2] - rgb1[2]) * t);
      return `rgb(${r}, ${g}, ${b})`;
    }
    const pct2 = Math.round(t * 1000) / 10;
    const pct1 = Math.round((100 - pct2) * 10) / 10;
    return `color-mix(in srgb, ${c1Str} ${pct1}%, ${c2Str} ${pct2}%)`;
  }

  setImportantStyle(el, prop, value) {
    if (!el?.style) return;
    if (typeof el.style.setProperty === "function") {
      el.style.setProperty(prop, value, "important");
    } else {
      el.style[prop] = value;
    }
  }

  clearImportantStyle(el, prop) {
    if (!el?.style) return;
    if (typeof el.style.removeProperty === "function") {
      el.style.removeProperty(prop);
    } else {
      el.style[prop] = "";
    }
  }

  applyCustomColor(binding, matches) {
    if (!binding.color) return;
    const colorName = String(binding.color).toLowerCase();
    if (FLOORPLAN_NAMED_COLORS.has(colorName)) return;

    const el = binding.el;
    if (!el?.style) return;
    if (matches) {
      this.setImportantStyle(el, "color", binding.color);
      this.setImportantStyle(el, "opacity", "1");
      if (el.dataset) el.dataset.customColorKey = binding.key;
    } else if (!el.dataset || el.dataset.customColorKey === binding.key) {
      this.clearImportantStyle(el, "color");
      this.clearImportantStyle(el, "opacity");
      if (el.dataset) delete el.dataset.customColorKey;
    }
  }

  applyColorRange(binding, rawState) {
    const min = Number(binding.min);
    const max = Number(binding.max);
    if (!Number.isFinite(min) || !Number.isFinite(max) || !binding.minColor || !binding.maxColor) {
      return;
    }

    const str = String(rawState ?? "").trim();
    const num = str === "" ? NaN : Number(str);
    const isValid = Number.isFinite(num);

    const isRoom = Boolean(binding.el?.classList?.contains("room"));
    let targetEl = binding.el;
    let prop = "color";
    if (binding.target === "text") {
      targetEl = binding.el.querySelector?.(".room-temp-text") || binding.el;
      prop = "fill";
    } else if (binding.target === "fill") {
      targetEl = binding.el.querySelector?.(".room-shape") || binding.el;
      prop = "fill";
    } else if (binding.target === "stroke" || isRoom) {
      targetEl = binding.el.querySelector?.(".room-shape") || binding.el;
      prop = "stroke";
    }

    for (const cls of this.getClassList(binding)) {
      binding.el.classList.toggle(cls, isValid);
    }

    if (!targetEl?.style) return;
    if (!isValid) {
      if (!targetEl.dataset || targetEl.dataset.rangeColorKey === binding.key) {
        this.clearImportantStyle(targetEl, prop);
        if (prop === "color") this.clearImportantStyle(targetEl, "opacity");
        if (targetEl.dataset) delete targetEl.dataset.rangeColorKey;
      }
      return;
    }

    const ratio = max === min ? (num >= max ? 1 : 0) : Math.min(1, Math.max(0, (num - min) / (max - min)));
    const mixed = this.mixColors(binding.minColor, binding.maxColor, ratio);
    this.setImportantStyle(targetEl, prop, mixed);
    if (prop === "color") this.setImportantStyle(targetEl, "opacity", "1");
    if (targetEl.dataset) targetEl.dataset.rangeColorKey = binding.key;
  }

  matchesCondition(cond, stateObj) {
    if (!stateObj) return false;
    const rawState = stateObj.state;
    const normalized = String(rawState ?? "").trim().toLowerCase();
    let matched = true;
    let hasCondition = false;

    if (cond.when !== undefined) {
      hasCondition = true;
      const values = Array.isArray(cond.when) ? cond.when : [cond.when];
      matched = matched && values.some((v) => String(v).trim().toLowerCase() === normalized);
    }

    if (cond.notWhen !== undefined) {
      hasCondition = true;
      const values = Array.isArray(cond.notWhen) ? cond.notWhen : [cond.notWhen];
      matched = matched && !values.some((v) => String(v).trim().toLowerCase() === normalized);
    }

    if (cond.above !== undefined || cond.below !== undefined) {
      hasCondition = true;
      const str = String(rawState ?? "").trim();
      const num = str === "" ? NaN : Number(str);
      if (!Number.isFinite(num)) return false;
      if (cond.above !== undefined) matched = matched && num > cond.above;
      if (cond.below !== undefined) matched = matched && num < cond.below;
    }

    return hasCondition ? matched : normalized === "on";
  }

  evaluateRuleMatches(binding, rawState, _normalized) {
    const hasPrimaryCondition =
      binding.when !== undefined ||
      binding.notWhen !== undefined ||
      binding.above !== undefined ||
      binding.below !== undefined;
    const hasExtraConditions = Array.isArray(binding.conditions) && binding.conditions.length > 0;

    let primaryOk = true;
    if (hasPrimaryCondition || !hasExtraConditions) {
      const primaryState = this.getStateForRef(binding.primaryEntity, binding.primaryAttribute)
        || (!binding.primaryAttribute ? { state: rawState } : null);
      primaryOk = this.matchesCondition(binding, primaryState);
    }
    if (!primaryOk) return false;
    if (!hasExtraConditions) return true;

    const checkCond = (cond) => {
      const condRef = this.resolveEntityRef(cond);
      const targetEntity = condRef.entityId || binding.primaryEntity;
      const targetAttr = condRef.entityId ? condRef.attribute : (cond.attribute || binding.primaryAttribute);
      const condState = this.getStateForRef(targetEntity, targetAttr);
      return this.matchesCondition(cond, condState);
    };

    return binding.match === "any"
      ? binding.conditions.some(checkCond)
      : binding.conditions.every(checkCond);
  }

  applyDynamicPosition(binding) {
    const el = binding.el;
    if (!el) return;

    const widget = binding.widget;
    const basePos = { x: widget.x, y: widget.y, scale: widget.scale };
    let targetPos = null;

    let activeAllowed = true;
    if (binding.positionWhen !== undefined || binding.positionNotWhen !== undefined) {
      const mainState = this.getStateForRef(binding.mainEntity, binding.mainAttribute);
      activeAllowed = this.matchesCondition(
        { when: binding.positionWhen, notWhen: binding.positionNotWhen },
        mainState
      );
    }

    const posState = this.getStateForRef(binding.positionEntity, binding.positionAttribute);
    if (activeAllowed) {
      if (Array.isArray(binding.positions)) {
        for (const entry of binding.positions) {
          const entryRef = this.resolveEntityRef(entry);
          const entryEntity = entryRef.entityId || binding.positionEntity || binding.mainEntity;
          const entryAttr = entryRef.entityId ? entryRef.attribute : (entry.attribute || binding.positionAttribute);
          const entryState = this.getStateForRef(entryEntity, entryAttr);
          const selfOk = (entry.when !== undefined || entry.notWhen !== undefined || entry.above !== undefined || entry.below !== undefined)
            ? this.matchesCondition(entry, entryState)
            : true;
          const extraOk = Array.isArray(entry.conditions) && entry.conditions.length > 0
            ? entry.conditions.every((c) => {
              const cRef = this.resolveEntityRef(c);
              const cEntity = cRef.entityId || entryEntity;
              const cAttr = cRef.entityId ? cRef.attribute : (c.attribute || entryAttr);
              return this.matchesCondition(c, this.getStateForRef(cEntity, cAttr));
            })
            : true;
          if (selfOk && extraOk) {
            targetPos = entry;
            break;
          }
        }
      } else if (binding.positions && typeof binding.positions === "object") {
        const rawKey = String(posState?.state ?? "").trim();
        const lowerKey = rawKey.toLowerCase();
        if (rawKey) {
          for (const [key, coords] of Object.entries(binding.positions)) {
            if (key === "_default" || key === "_dock") continue;
            if (key.toLowerCase() === lowerKey) {
              targetPos = coords;
              break;
            }
          }
        }
        if (!targetPos) {
          targetPos = binding.positions._default || binding.positions._dock || null;
        }
      }
    } else if (binding.positions && !Array.isArray(binding.positions)) {
      targetPos = binding.positions._dock || binding.positions._default || null;
    }

    const finalX = targetPos?.x ?? basePos.x;
    const finalY = targetPos?.y ?? basePos.y;
    const finalScale = targetPos?.scale ?? basePos.scale;
    const transform = `translate(${finalX}, ${finalY})${finalScale != null ? ` scale(${finalScale})` : ""}`;
    if (typeof el.setAttribute === "function") {
      el.setAttribute("transform", transform);
    }
  }

  isRangeRule(rule) {
    return rule?.type === "colorRange" ||
      (rule?.min !== undefined && rule?.max !== undefined && Boolean(rule?.minColor) && Boolean(rule?.maxColor));
  }

  indexRule(defaultRef, rule, el, keyPrefix) {
    if (!rule) return;
    const baseRef = typeof defaultRef === "string"
      ? this.parseEntityRef(defaultRef)
      : (defaultRef || { entityId: null, attribute: null });
    const ruleRef = this.resolveEntityRef(rule);
    const primaryEntity = ruleRef.entityId || baseRef.entityId;
    const primaryAttribute = ruleRef.entityId
      ? ruleRef.attribute
      : (rule.attribute ? String(rule.attribute).trim() : baseRef.attribute);

    const inferredType = this.isRangeRule(rule) ? "colorRange" : (rule.type || "toggleClass");
    const binding = {
      ...rule,
      primaryEntity,
      primaryAttribute,
      type: inferredType,
      key: `${keyPrefix}-${rule.id || this.getClassList(rule).join("-") || rule.color || inferredType}`,
      el
    };

    const entitiesToWatch = new Set();
    if (primaryEntity) entitiesToWatch.add(primaryEntity);
    if (Array.isArray(rule.conditions)) {
      for (const cond of rule.conditions) {
        const condEntity = this.resolveEntity(cond) || primaryEntity;
        if (condEntity) entitiesToWatch.add(condEntity);
      }
    }

    for (const entityId of entitiesToWatch) {
      this.addBinding(entityId, binding);
    }
  }

  indexBindings(config) {
    for (const room of config.rooms || []) {
      const roomEl = this.querySelector(`#${room.id}`);
      if (!roomEl) continue;

      const roomKey = room.key || room.id;
      const sensors = room.sensors || {};
      const lightRef = this.resolveEntityRef(sensors.light);
      const motionRef = this.resolveEntityRef(sensors.motion);
      const tempRef = this.resolveEntityRef(sensors.temperature);

      this.roomBindings.set(roomKey, {
        room,
        el: roomEl,
        lightEntity: lightRef.entityId
      });

      if (lightRef.entityId) {
        this.addBinding(lightRef.entityId, {
          type: "toggleClass",
          primaryEntity: lightRef.entityId,
          primaryAttribute: lightRef.attribute,
          el: roomEl,
          class: sensors.light?.class,
          classes: sensors.light?.classes || (sensors.light?.class ? undefined : ["is-lit"]),
          color: sensors.light?.color,
          when: sensors.light?.when || ["on"]
        });
      }

      if (motionRef.entityId) {
        this.addBinding(motionRef.entityId, {
          type: "motion",
          primaryEntity: motionRef.entityId,
          primaryAttribute: motionRef.attribute,
          key: `motion-${room.id}`,
          el: roomEl,
          class: sensors.motion?.class,
          classes: sensors.motion?.classes || (sensors.motion?.class ? undefined : ["has-motion"]),
          when: sensors.motion?.when || ["on"],
          offDelayMs: sensors.motion?.offDelayMs ?? 25000
        });
      }

      if (tempRef.entityId) {
        const textEl = roomEl.querySelector(".room-temp-text");
        if (textEl) {
          this.addBinding(tempRef.entityId, {
            type: "temperature",
            primaryEntity: tempRef.entityId,
            primaryAttribute: tempRef.attribute,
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
      const defaultRef = this.resolveEntityRef(widget);
      const rules = this.getRulesForWidget(widget);
      const resolvedKind = this.resolveKind(widget.kind);

      rules.forEach((rule, idx) => {
        const type = rule.type || (this.isRangeRule(rule) ? "colorRange" : (resolvedKind === "detection" ? "detection" : "toggleClass"));
        this.indexRule(defaultRef, { ...rule, type }, el, `widget-${widget.id}-${idx}`);
      });

      const positions = widget.positions || widget.locations;
      if (positions) {
        const posRef = this.resolveEntityRef({
          entity: widget.positionEntity,
          configRef: widget.positionConfigRef,
          attribute: widget.positionAttribute
        });
        const positionEntity = posRef.entityId || defaultRef.entityId;
        const positionAttribute = posRef.entityId ? posRef.attribute : (widget.positionAttribute || defaultRef.attribute);
        const posBinding = {
          type: "position",
          key: `widget-pos-${widget.id}`,
          el,
          widget,
          mainEntity: defaultRef.entityId,
          mainAttribute: defaultRef.attribute,
          positionEntity,
          positionAttribute,
          positionWhen: widget.positionWhen,
          positionNotWhen: widget.positionNotWhen,
          positions
        };
        const watched = new Set();
        if (defaultRef.entityId) watched.add(defaultRef.entityId);
        if (positionEntity) watched.add(positionEntity);
        if (Array.isArray(positions)) {
          for (const entry of positions) {
            const e1 = this.resolveEntity(entry);
            if (e1) watched.add(e1);
            for (const c of entry.conditions || []) {
              const e2 = this.resolveEntity(c);
              if (e2) watched.add(e2);
            }
          }
        }
        for (const entityId of watched) {
          this.addBinding(entityId, posBinding);
        }
      }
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
    if (!entity_id || !stateObj) return;
    this.latestStates.set(entity_id, stateObj);

    const bindings = this.entityBindings.get(entity_id);
    if (!bindings) return;

    const rawState = stateObj.state;
    const normalized = String(rawState ?? "").toLowerCase();

    for (const binding of bindings) {
      if (binding.type === "toggleClass") {
        const matches = this.evaluateRuleMatches(binding, rawState, normalized);
        for (const cls of this.getClassList(binding)) {
          binding.el.classList.toggle(cls, matches);
        }
        this.applyCustomColor(binding, matches);
      } else if (binding.type === "motion") {
        const matches = this.evaluateRuleMatches(binding, rawState, normalized);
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
      } else if (binding.type === "colorRange") {
        const conditionsOk = !Array.isArray(binding.conditions) || binding.conditions.length === 0
          ? true
          : this.evaluateRuleMatches({ ...binding, when: undefined, notWhen: undefined, above: undefined, below: undefined }, rawState, normalized);
        const primaryObj = this.getStateForRef(binding.primaryEntity, binding.primaryAttribute)
          || (!binding.primaryAttribute ? stateObj : null);
        this.applyColorRange(binding, conditionsOk ? primaryObj?.state : "unavailable");
      } else if (binding.type === "position") {
        this.applyDynamicPosition(binding);
      } else if (binding.type === "temperature") {
        const val = this.getStateValue(stateObj, binding.attribute || binding.primaryAttribute);
        if (val === undefined || val === null) continue;
        const num = parseFloat(val);
        const unit = binding.unit ? ` ${binding.unit}` : "";
        binding.el.textContent = !isNaN(num) ? `${num.toFixed(binding.decimals ?? 1)}${unit}` : `${val}${unit}`;
      } else if (binding.type === "detection") {
        const val = this.getStateValue(stateObj, binding.primaryAttribute);
        const detNorm = String(val ?? "").toLowerCase();
        this.applyDetectionState(binding, detNorm);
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
