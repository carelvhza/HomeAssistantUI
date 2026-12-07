const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const iconsSource = fs.readFileSync(path.join(root, "js/floorplan-icons.js"), "utf8");
const actionsLibSource = fs.readFileSync(path.join(root, "js/ha-actions.js"), "utf8");
const floorplanSource = fs.readFileSync(path.join(root, "js/components/ha-floorplan.js"), "utf8");
const liveFloorplanPath = path.join(root, "floorplan.json");
const liveFloorplanJson = fs.existsSync(liveFloorplanPath)
  ? JSON.parse(fs.readFileSync(liveFloorplanPath, "utf8"))
  : null;
const exampleFloorplanJson = JSON.parse(fs.readFileSync(path.join(root, "floorplan.example.json"), "utf8"));

function makeFakeElement(id, classes = [], attrs = {}) {
  const classSet = new Set(classes);
  const listeners = new Map();
  const children = new Map();
  const styleObj = {
    setProperty(prop, value) { styleObj[prop] = value; },
    removeProperty(prop) { delete styleObj[prop]; }
  };
  const attrsMap = { ...attrs };
  return {
    id,
    dataset: { ...attrs },
    style: styleObj,
    textContent: "",
    children,
    setAttribute: (k, v) => { attrsMap[k] = String(v); },
    getAttribute: (k) => attrsMap[k] ?? null,
    classList: {
      add: (...c) => c.forEach((n) => classSet.add(n)),
      remove: (...c) => c.forEach((n) => classSet.delete(n)),
      contains: (c) => classSet.has(c),
      toggle: (c, force) => (force === undefined
        ? (classSet.has(c) ? (classSet.delete(c), false) : (classSet.add(c), true))
        : (force ? (classSet.add(c), true) : (classSet.delete(c), false)))
    },
    addEventListener: (t, fn) => listeners.set(t, fn),
    click: () => listeners.get("click")?.(),
    querySelector: (sel) => children.get(sel) || null
  };
}

function createFloorplanHarness(configOverride = {}, fetchImpl = null) {
  const listeners = new Map();
  const timers = new Map();
  let nextTimer = 1;
  let now = 0;
  const serviceCalls = [];

  class HTMLElement {
    constructor() {
      this._attrs = {};
      this.isConnected = true;
      this.innerHTML = "";
      this._nodesById = new Map();
      this._rooms = [];
    }
    getAttribute(k) { return this._attrs[k] ?? null; }
    setAttribute(k, v) { this._attrs[k] = String(v); }
    querySelector(sel) {
      if (sel.startsWith("#")) return this._nodesById.get(sel.slice(1)) || null;
      return null;
    }
    querySelectorAll(sel) {
      return sel === ".room" ? this._rooms : [];
    }
  }

  let HAFloorplan;
  const window = {
    APP_VERSION: "v123",
    CONFIG: configOverride,
    ha: {
      states: new Map(),
      callService: (domain, service, data) => serviceCalls.push({ domain, service, data })
    },
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => listeners.get(t)?.delete(fn)
  };

  vm.runInNewContext(`${iconsSource}\n${actionsLibSource}\n${floorplanSource}`, {
    HTMLElement,
    window,
    fetch: fetchImpl || (async () => ({ ok: true, json: async () => liveFloorplanJson })),
    customElements: { define: (_n, cls) => { HAFloorplan = cls; } },
    setTimeout: (cb, ms) => {
      const id = nextTimer++;
      timers.set(id, { cb, due: now + ms });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
    console
  });

  // Override render on prototype so fake DOM elements mirror rendered IDs from JSON
  const origRender = HAFloorplan.prototype.render;
  HAFloorplan.prototype.render = function (cfg) {
    origRender.call(this, cfg);
    this._nodesById.clear();
    this._rooms = [];
    for (const r of cfg.rooms || []) {
      const roomEl = makeFakeElement(r.id, ["room"], { room: r.key || r.id });
      roomEl.children.set(".room-shape", makeFakeElement("", ["room-shape"]));
      if (r.tempLabel) {
        const tempEl = makeFakeElement("", ["room-temp-text"]);
        tempEl.textContent = r.tempLabel.placeholder || "--.- °C";
        roomEl.children.set(".room-temp-text", tempEl);
      }
      this._nodesById.set(r.id, roomEl);
      this._rooms.push(roomEl);
    }
    for (const w of cfg.widgets || []) {
      this._nodesById.set(w.id, makeFakeElement(w.id, [], {
        transform: `translate(${w.x}, ${w.y})${w.scale != null ? ` scale(${w.scale})` : ""}`
      }));
    }
  };

  return {
    HAFloorplan,
    window,
    serviceCalls,
    emitInitial: (entries) => {
      const states = new Map(Object.entries(entries).map(([k, state]) => [k, { state }]));
      for (const fn of listeners.get("ha-initial-states") || []) {
        fn({ detail: { states } });
      }
    },
    emitState: (entity_id, state, attributes = {}) => {
      for (const fn of listeners.get("ha-state-changed") || []) {
        fn({ detail: { entity_id, new_state: { state, attributes } } });
      }
    },
    advance: (ms) => {
      now += ms;
      for (const [id, timer] of [...timers.entries()].sort((a, b) => a[1].due - b[1].due)) {
        if (timer.due <= now) {
          timers.delete(id);
          timer.cb();
        }
      }
    }
  };
}

test("live floorplan.json renders all 17 rooms, access widgets, and detections", (t) => {
  if (!liveFloorplanJson) return t.skip("local floorplan.json not present");
  assert.equal(liveFloorplanJson.rooms.length, 17);
  assert(!JSON.stringify(liveFloorplanJson).includes('"configRef"'), "floorplan.json must not depend on configRef");
  const h = createFloorplanHarness({});

  const fp = new h.HAFloorplan();
  fp.setConfig(liveFloorplanJson);
  fp.connectedCallback();

  const vbMatch = fp.innerHTML.match(/viewBox="([^"]+)"/);
  assert(vbMatch, "Expected rendered SVG viewBox");
  const [vx, vy, vw, vh] = vbMatch[1].split(/\s+/).map(Number);
  assert(vx <= 16 && vx + vw >= 932, `Expected horizontal bounds to cover 16..932, got ${vbMatch[1]}`);
  assert(vy <= 97 && vy + vh >= 991, `Expected vertical bounds to cover 97..991, got ${vbMatch[1]}`);
  assert(fp.innerHTML.includes('preserveAspectRatio="xMidYMid meet"'));
  assert(fp.innerHTML.includes('id="room-main-bed"'));
  assert(fp.innerHTML.includes('id="garage-door"'));
  assert(fp.innerHTML.includes('id="small-gate"'));
  assert(fp.innerHTML.includes('id="small-gate-detection-person"'));

  h.emitState("light.main_bedroom", "on");
  assert(fp.querySelector("#room-main-bed").classList.contains("is-lit"));

  h.emitState("sensor.miaomiaoce_t2_7d1f_temperature", "23.46");
  assert.equal(fp.querySelector("#room-main-bed").querySelector(".room-temp-text").textContent, "23.5 °C");

  h.emitState("binary_sensor.contact_sensor_door", "open");
  assert(fp.querySelector("#door-rec-south").classList.contains("is-open"));

  h.emitState("binary_sensor.ilse_bedroom_ilse_pc", "on");
  assert(fp.querySelector("#pc-mainbed").classList.contains("is-on"));

  h.emitState("binary_sensor.contact_sensor_door_9", "on");
  assert(fp.querySelector("#south-gate").classList.contains("is-open"));

  // Small gate now uses pedestrian-gate markup with swinging leaf; doors include animated inner panels
  assert(fp.innerHTML.includes("pedestrian-gate-leaf"));
  assert(fp.innerHTML.includes("door-leaf"));
  assert(fp.innerHTML.includes("sliding-door-panel"));

  // tv-recroom app overlays respond to media_player.recroom_mibox_android|app_id
  h.emitState("media_player.recroom_mibox_android", "on", { app_id: "com.formulaone.production" });
  assert(fp.querySelector("#tv-recroom").classList.contains("is-on"));
  assert(fp.querySelector("#tv-recroom-f1tv").classList.contains("is-visible"));
  assert(!fp.querySelector("#tv-recroom-plex").classList.contains("is-visible"));

  h.emitState("media_player.recroom_mibox_android", "playing", { app_id: "com.dstvmobile.android" });
  assert(fp.querySelector("#tv-recroom-dstv-stream").classList.contains("is-visible"));
  assert(!fp.querySelector("#tv-recroom-f1tv").classList.contains("is-visible"));

  h.emitState("media_player.recroom_mibox_android", "off", {});
  assert(!fp.querySelector("#tv-recroom-dstv-stream").classList.contains("is-visible"));

  // Room click toggles light service
  fp.querySelector("#room-main-bed").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[0])), {
    domain: "light",
    service: "toggle",
    data: { entity_id: "light.main_bedroom" }
  });
});

test("floorplan.example.json renders 3 rooms with direct entity bindings and timers", () => {
  assert.equal(exampleFloorplanJson.rooms.length, 3);
  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(exampleFloorplanJson);
  fp.connectedCallback();

  assert(fp.innerHTML.includes('id="room-living"'));
  assert(fp.innerHTML.includes('id="room-kitchen"'));
  assert(fp.innerHTML.includes('id="room-hallway"'));

  // Motion timer holds .has-motion for 25s
  h.emitState("binary_sensor.living_room_motion", "on");
  assert(fp.querySelector("#room-living").classList.contains("has-motion"));
  h.emitState("binary_sensor.living_room_motion", "off");
  h.advance(24999);
  assert(fp.querySelector("#room-living").classList.contains("has-motion"));
  h.advance(1);
  assert(!fp.querySelector("#room-living").classList.contains("has-motion"));

  // Detection transitions active -> white -> faded -> hidden
  h.emitState("binary_sensor.front_camera_person", "Detected");
  const det = fp.querySelector("#detection-person");
  assert(det.classList.contains("is-visible") && det.classList.contains("is-active"));
  h.emitState("binary_sensor.front_camera_person", "Clear");
  h.advance(30000);
  assert(det.classList.contains("is-faded"));
  h.advance(30000);
  assert(!det.classList.contains("is-visible"));
});

test("cached HA states arriving before floorplan.json loads are replayed on render", async () => {
  let resolveFetch;
  const fetchPromise = new Promise((res) => { resolveFetch = res; });
  let requestedUrl = null;
  const h = createFloorplanHarness(
    { rooms: { kitchen: { lightEntity: "light.kitchen", tempEntity: "sensor.k_temp" } } },
    async (url) => {
      requestedUrl = url;
      return fetchPromise;
    }
  );

  const fp = new h.HAFloorplan();
  fp.connectedCallback();
  assert.equal(requestedUrl, "floorplan.json?v=v123");

  // States arrive while JSON is still fetching
  h.emitInitial({ "light.kitchen": "on", "sensor.kitchen_temperature": "21.8" });

  // Cached states arriving while JSON loads
  resolveFetch({ ok: true, json: async () => exampleFloorplanJson });
  await new Promise((r) => setTimeout(r, 0));

  assert(fp.querySelector("#room-kitchen").classList.contains("is-lit"));
  assert.equal(fp.querySelector("#room-kitchen").querySelector(".room-temp-text").textContent, "21.8 °C");
});

test("multi-rule and multi-class bindings work on both widgets and rooms", () => {
  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(exampleFloorplanJson);
  fp.connectedCallback();

  // Widget with multiple rules (playing vs paused vs idle)
  const cast = fp.querySelector("#cast-living");
  h.emitState("media_player.living_room_tv", "paused");
  assert(cast.classList.contains("is-on"));
  assert(cast.classList.contains("is-paused"));
  assert(!cast.classList.contains("is-off"));

  h.emitState("media_player.living_room_tv", "playing");
  assert(cast.classList.contains("is-on"));
  assert(!cast.classList.contains("is-paused"));

  h.emitState("media_player.living_room_tv", "idle");
  assert(!cast.classList.contains("is-on"));
  assert(cast.classList.contains("is-off"));

  // Room with numeric threshold + multi-class rules
  const kitchen = fp.querySelector("#room-kitchen");
  h.emitState("sensor.kitchen_temperature", "29.2");
  assert(kitchen.classList.contains("is-hot"));
  h.emitState("sensor.kitchen_temperature", "24.0");
  assert(!kitchen.classList.contains("is-hot"));

  h.emitState("binary_sensor.kitchen_smoke", "on");
  assert(kitchen.classList.contains("has-alert"));
  assert(kitchen.classList.contains("is-smoke"));
  h.emitState("binary_sensor.kitchen_smoke", "off");
  assert(!kitchen.classList.contains("has-alert"));
  assert(!kitchen.classList.contains("is-smoke"));
});

test("all requested icon kinds and JSON color rules render and update properly", () => {
  const kinds = [
    "pc", "desktop", "laptop", "phone", "tablet", "router", "modem",
    "server", "nas", "printer", "camera", "smart-plug", "plug",
    "pi-hole", "pihole", "adguard", "adguard-home", "wireguard", "vpn",
    "home-assistant", "ha", "proxmox", "pve", "docker", "iot-hub", "zigbee",
    "deco", "mesh", "access-point", "ap", "wifi", "network-switch", "switch", "gateway", "firewall",
    "door", "sliding-door", "double-door", "window", "blinds", "shutter", "lock", "smart-lock",
    "gate", "garage", "garage-door", "pedestrian-gate",
    "chromecast", "cast", "tv", "radio", "speaker", "projector", "amplifier", "avr", "soundbar",
    "plex", "kodi", "jellyfin", "emby", "spotify",
    "youtube", "netflix", "dstv-stream", "dstv", "f1tv", "f1", "wec", "fia-wec",
    "air-conditioner", "refrigerator", "refrigator", "microwave", "oven",
    "air-fryer", "plate", "fan", "air-cooler",
    "washing-machine", "washer", "dishwasher", "dryer", "water-heater", "geyser",
    "heater", "vacuum", "coffee-maker", "kettle", "pool-pump", "pump", "inverter"
  ];
  const cfg = {
    viewBox: "0 0 800 600",
    rooms: [],
    widgets: kinds.map((kind, i) => ({
      id: `w-${i}-${kind}`,
      kind,
      x: (i % 6) * 80,
      y: Math.floor(i / 6) * 80,
      entity: `sensor.ent_${i}`
    }))
  };

  cfg.widgets.push({
    id: "custom-ac",
    kind: "air-conditioner",
    x: 10,
    y: 500,
    entity: "climate.test_ac",
    rules: [
      { when: ["cool"], color: "blue" },
      { when: ["heat"], color: "orange-pulse" },
      { when: ["turbo"], color: "#14b8a6" }
    ]
  });

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(cfg);
  fp.connectedCallback();

  for (let i = 0; i < kinds.length; i++) {
    assert(fp.innerHTML.includes(`id="w-${i}-${kinds[i]}"`), `Missing widget for kind ${kinds[i]}`);
  }

  const tvIdx = kinds.indexOf("tv");
  h.emitState(`sensor.ent_${tvIdx}`, "idle");
  assert(fp.querySelector(`#w-${tvIdx}-tv`).classList.contains("is-on"));

  const speakerIdx = kinds.indexOf("speaker");
  h.emitState(`sensor.ent_${speakerIdx}`, "playing");
  assert(fp.querySelector(`#w-${speakerIdx}-speaker`).classList.contains("is-on"));

  const fryerIdx = kinds.indexOf("air-fryer");
  h.emitState(`sensor.ent_${fryerIdx}`, "on");
  assert(fp.querySelector(`#w-${fryerIdx}-air-fryer`).classList.contains("is-on"));

  const pedIdx = kinds.indexOf("pedestrian-gate");
  h.emitState(`sensor.ent_${pedIdx}`, "open");
  assert(fp.querySelector(`#w-${pedIdx}-pedestrian-gate`).classList.contains("is-open"));

  const lockIdx = kinds.indexOf("lock");
  h.emitState(`sensor.ent_${lockIdx}`, "unlocked");
  assert(fp.querySelector(`#w-${lockIdx}-lock`).classList.contains("is-open"));

  const washerIdx = kinds.indexOf("washing-machine");
  h.emitState(`sensor.ent_${washerIdx}`, "washing");
  assert(fp.querySelector(`#w-${washerIdx}-washing-machine`).classList.contains("is-on"));

  const projIdx = kinds.indexOf("projector");
  h.emitState(`sensor.ent_${projIdx}`, "idle");
  assert(fp.querySelector(`#w-${projIdx}-projector`).classList.contains("is-on"));

  assert(fp.innerHTML.includes("double-door-leaf-left"));
  assert(fp.innerHTML.includes("double-door-leaf-right"));

  const ac = fp.querySelector("#custom-ac");
  h.emitState("climate.test_ac", "cool");
  assert(ac.classList.contains("color-blue"));
  assert(!ac.classList.contains("color-orange-pulse"));

  h.emitState("climate.test_ac", "heat");
  assert(!ac.classList.contains("color-blue"));
  assert(ac.classList.contains("color-orange-pulse"));

  h.emitState("climate.test_ac", "turbo");
  assert.equal(ac.style.color, "#14b8a6");
  h.emitState("climate.test_ac", "off");
  assert.equal(ac.style.color, undefined);
});

test("numeric colorRange rules interpolate, clamp, and ignore non-numeric states", () => {
  const cfg = {
    viewBox: "0 0 600 400",
    rooms: [
      {
        id: "room-temp-range",
        key: "tempRange",
        shape: { type: "rect", x: 10, y: 10, width: 100, height: 100 },
        rules: [
          { entity: "sensor.room_temp", min: 20, max: 30, minColor: "#0000ff", maxColor: "#ff0000" }
        ]
      }
    ],
    widgets: [
      {
        id: "hub-cpu",
        kind: "iot-hub",
        x: 200,
        y: 100,
        entity: "sensor.hub_load",
        rules: [
          { min: 0, max: 100, minColor: "green", maxColor: "red" }
        ]
      },
      {
        id: "css-var-range",
        kind: "pi-hole",
        x: 300,
        y: 100,
        entity: "sensor.pihole_ads_pct",
        rules: [
          { min: 0, max: 50, minColor: "var(--low)", maxColor: "var(--high)" }
        ]
      }
    ]
  };

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(cfg);
  fp.connectedCallback();

  const hub = fp.querySelector("#hub-cpu");
  h.emitState("sensor.hub_load", "unavailable");
  assert.equal(hub.style.color, undefined);
  h.emitState("sensor.hub_load", "not-a-number");
  assert.equal(hub.style.color, undefined);
  h.emitState("sensor.hub_load", "");
  assert.equal(hub.style.color, undefined);

  h.emitState("sensor.hub_load", "50");
  assert.equal(hub.style.color, "rgb(137, 133, 81)");
  assert.equal(hub.style.opacity, "1");

  h.emitState("sensor.hub_load", "-10");
  assert.equal(hub.style.color, "rgb(34, 197, 94)");
  h.emitState("sensor.hub_load", "150");
  assert.equal(hub.style.color, "rgb(239, 68, 68)");

  h.emitState("sensor.hub_load", "unknown");
  assert.equal(hub.style.color, undefined);
  assert.equal(hub.style.opacity, undefined);

  const roomShape = fp.querySelector("#room-temp-range").querySelector(".room-shape");
  h.emitState("sensor.room_temp", "25");
  assert.equal(roomShape.style.stroke, "rgb(128, 0, 128)");
  h.emitState("sensor.room_temp", "unavailable");
  assert.equal(roomShape.style.stroke, undefined);

  const pihole = fp.querySelector("#css-var-range");
  h.emitState("sensor.pihole_ads_pct", "25");
  assert.equal(pihole.style.color, "color-mix(in srgb, var(--low) 50%, var(--high) 50%)");
});

test("single widget moves dynamically across room positions based on another entity and positionWhen", () => {
  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(exampleFloorplanJson);
  fp.connectedCallback();

  const vac = fp.querySelector("#vacuum-roborock");
  assert(fp.innerHTML.includes("widget-movable"));

  // Room reports Kitchen while vacuum is docked: stays at dock (275, 310) and turns blue
  h.emitState("sensor.roborock_current_room", "Kitchen");
  h.emitState("vacuum.roborock", "docked");
  assert.equal(vac.getAttribute("transform"), "translate(275, 310)");
  assert(vac.classList.contains("color-blue"));
  assert(!vac.classList.contains("color-green"));

  // Vacuum starts cleaning while room is Kitchen -> moves to Kitchen (450, 140) and turns green
  h.emitState("vacuum.roborock", "cleaning");
  assert.equal(vac.getAttribute("transform"), "translate(450, 140)");
  assert(vac.classList.contains("color-green"));
  assert(!vac.classList.contains("color-blue"));

  // Room changes case-insensitively while cleaning -> moves to Living Room (140, 140)
  h.emitState("sensor.roborock_current_room", "living room");
  assert.equal(vac.getAttribute("transform"), "translate(140, 140)");

  // Unknown room falls back to dock cleanly
  h.emitState("sensor.roborock_current_room", "unavailable");
  assert.equal(vac.getAttribute("transform"), "translate(275, 310)");

  // Vacuum docks again while room still says Kitchen -> returns to dock and turns blue
  h.emitState("sensor.roborock_current_room", "Kitchen");
  h.emitState("vacuum.roborock", "docked");
  assert.equal(vac.getAttribute("transform"), "translate(275, 310)");
  assert(vac.classList.contains("color-blue"));
});

test("cross-entity conditions and notWhen re-evaluate when either entity updates", () => {
  const cfg = {
    viewBox: "0 0 400 400",
    rooms: [],
    widgets: [
      {
        id: "alarm-door",
        kind: "door",
        x: 50,
        y: 50,
        entity: "binary_sensor.front_door",
        rules: [
          {
            when: ["open", "on"],
            conditions: [
              { entity: "alarm_control_panel.home", when: ["armed_away"] }
            ],
            color: "red-pulse"
          },
          {
            when: ["open", "on"],
            conditions: [
              { entity: "alarm_control_panel.home", notWhen: ["armed_away"] }
            ],
            color: "orange-pulse"
          }
        ]
      }
    ]
  };

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(cfg);
  fp.connectedCallback();

  const door = fp.querySelector("#alarm-door");

  // Door opens while alarm is disarmed -> orange-pulse
  h.emitState("alarm_control_panel.home", "disarmed");
  h.emitState("binary_sensor.front_door", "open");
  assert(door.classList.contains("color-orange-pulse"));
  assert(!door.classList.contains("color-red-pulse"));

  // Alarm changes to armed_away while door is already open -> switches to red-pulse
  h.emitState("alarm_control_panel.home", "armed_away");
  assert(door.classList.contains("color-red-pulse"));
  assert(!door.classList.contains("color-orange-pulse"));

  // Door closes -> both clear
  h.emitState("binary_sensor.front_door", "closed");
  assert(!door.classList.contains("color-red-pulse"));
  assert(!door.classList.contains("color-orange-pulse"));
});

test("entity|attribute syntax works across rules, conditions, temperatures, colorRange, and positions", () => {
  const cfg = {
    viewBox: "0 0 600 400",
    rooms: [
      {
        id: "room-lounge",
        key: "lounge",
        shape: { type: "rect", x: 10, y: 10, width: 200, height: 200 },
        tempLabel: { x: 80, y: 50 },
        sensors: {
          temperature: { entity: "climate.lounge_ac|current_temperature", unit: "°C", decimals: 1 }
        }
      }
    ],
    widgets: [
      {
        id: "tv-plex-badge",
        kind: "plex",
        x: 110,
        y: 120,
        scale: 0.6,
        extraClasses: ["hidden-by-default"],
        entity: "media_player.google_tv|app_id",
        rules: [
          {
            when: ["com.plexapp.android"],
            conditions: [
              { entity: "media_player.google_tv", when: ["playing", "paused"] }
            ],
            classes: ["is-on", "is-visible"]
          }
        ]
      },
      {
        id: "ac-range",
        kind: "air-conditioner",
        x: 300,
        y: 100,
        entity: "climate.lounge_ac|current_temperature",
        rules: [
          { min: 18, max: 28, minColor: "#0000ff", maxColor: "#ff0000" }
        ]
      },
      {
        id: "vac-attr",
        kind: "vacuum",
        x: 50,
        y: 300,
        entity: "vacuum.roborock",
        positionEntity: "vacuum.roborock|current_room",
        positionWhen: ["cleaning"],
        positions: {
          Lounge: { x: 110, y: 110 }
        }
      }
    ]
  };

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(cfg);
  fp.connectedCallback();

  // Room temp reads climate attribute
  h.emitState("climate.lounge_ac", "cool", { current_temperature: 23 });
  assert.equal(fp.querySelector("#room-lounge").querySelector(".room-temp-text").textContent, "23.0 °C");

  // colorRange reads climate attribute (23 is 50% between 18 and 28)
  assert.equal(fp.querySelector("#ac-range").style.color, "rgb(128, 0, 128)");

  // Missing attribute clears colorRange safely
  h.emitState("climate.lounge_ac", "off", {});
  assert.equal(fp.querySelector("#ac-range").style.color, undefined);

  // Media app badge checks app_id attribute + main state
  const badge = fp.querySelector("#tv-plex-badge");
  h.emitState("media_player.google_tv", "playing", { app_id: "com.plexapp.android" });
  assert(badge.classList.contains("is-visible"));
  assert(badge.classList.contains("is-on"));

  // Turning off removes app_id -> badge hides cleanly
  h.emitState("media_player.google_tv", "off", {});
  assert(!badge.classList.contains("is-visible"));

  // Vacuum position reads vacuum.roborock|current_room attribute
  const vac = fp.querySelector("#vac-attr");
  h.emitState("vacuum.roborock", "cleaning", { current_room: "Lounge" });
  assert.equal(vac.getAttribute("transform"), "translate(110, 110)");
  h.emitState("vacuum.roborock", "docked", { current_room: "Lounge" });
  assert.equal(vac.getAttribute("transform"), "translate(50, 300)");
});

test("viewBox auto dynamically centers arbitrary room layouts and preserves explicit viewBox", () => {
  const autoCfg = {
    viewBox: "auto",
    rooms: [
      { id: "r1", shape: { type: "rect", x: 200, y: 300, width: 100, height: 80 } },
      { id: "r2", shape: { type: "polygon", points: "400,450 550,450 550,600 400,600" } }
    ],
    widgets: []
  };

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(autoCfg);
  fp.connectedCallback();

  // Rooms span x: 200..550 (350), y: 300..600 (300); default pad = 16 -> 184 284 382 332
  assert(fp.innerHTML.includes('viewBox="184 284 382 332"'), `Unexpected auto viewBox: ${fp.innerHTML}`);
  assert(fp.innerHTML.includes('preserveAspectRatio="xMidYMid meet"'));

  // Explicit fixed viewBox stays untouched unless viewBox is auto/omitted
  fp.setConfig({ ...autoCfg, viewBox: "0 0 800 800" });
  assert(fp.innerHTML.includes('viewBox="0 0 800 800"'));
});

test("config.example.json and index.html decouple dashboard config from floorplan.json", () => {
  const exampleCfg = JSON.parse(fs.readFileSync(path.join(root, "config.example.json"), "utf8"));
  for (const forbidden of ["rooms", "doors", "access", "chromecasts", "computers", "drivewayDetections", "smallGateDetections"]) {
    assert.equal(Object.prototype.hasOwnProperty.call(exampleCfg, forbidden), false, `Unexpected floorplan key ${forbidden} in config.example.json`);
  }
  assert(Array.isArray(exampleCfg.cameras) && exampleCfg.cameras.length === 6);
  assert(!floorplanSource.includes("window.CONFIG"), "ha-floorplan.js must not read window.CONFIG");

  const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert(indexHtml.includes('"config.json"'), "index.html should fetch config.json");
  assert(!indexHtml.includes('"config.js"'), "index.html should no longer reference config.js");
});

test("floorplan widget clickAction supports default entity, custom entity, fixed value, command, and 2-state toggle", () => {
  const cfg = {
    viewBox: "0 0 600 400",
    rooms: [],
    widgets: [
      {
        id: "w-tv",
        kind: "tv",
        x: 100,
        y: 100,
        entity: "media_player.living_tv|app_id",
        clickAction: { states: ["on", "off"] }
      },
      {
        id: "w-ac",
        kind: "air-conditioner",
        x: 200,
        y: 100,
        entity: "climate.bedroom_ac",
        clickAction: { states: ["cool", "off"] }
      },
      {
        id: "w-gate",
        kind: "gate",
        x: 300,
        y: 100,
        entity: "binary_sensor.gate_sensor",
        clickAction: { entity: "button.gate_relay", command: "press" }
      },
      {
        id: "w-fan",
        kind: "fan",
        x: 400,
        y: 100,
        entity: "switch.bedroom_fan",
        clickAction: { value: "on" }
      }
    ]
  };

  const h = createFloorplanHarness({});
  const fp = new h.HAFloorplan();
  fp.setConfig(cfg);
  fp.connectedCallback();

  assert(fp.innerHTML.includes("widget-clickable"));

  // w-tv toggles main entity (stripping |app_id for service call and reading state cleanly)
  h.window.ha.states.set("media_player.living_tv", { state: "off", attributes: { app_id: "YouTube" } });
  fp.querySelector("#w-tv").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[0])), {
    domain: "media_player",
    service: "turn_on",
    data: { entity_id: "media_player.living_tv" }
  });

  h.emitState("media_player.living_tv", "on", { app_id: "YouTube" });
  fp.querySelector("#w-tv").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[1])), {
    domain: "media_player",
    service: "turn_off",
    data: { entity_id: "media_player.living_tv" }
  });

  // w-ac toggles climate between cool and off
  h.emitState("climate.bedroom_ac", "cool");
  fp.querySelector("#w-ac").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[2])), {
    domain: "climate",
    service: "turn_off",
    data: { entity_id: "climate.bedroom_ac" }
  });

  h.emitState("climate.bedroom_ac", "off");
  fp.querySelector("#w-ac").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[3])), {
    domain: "climate",
    service: "set_hvac_mode",
    data: { entity_id: "climate.bedroom_ac", hvac_mode: "cool" }
  });

  // w-gate calls explicit override entity button.gate_relay press
  fp.querySelector("#w-gate").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[4])), {
    domain: "button",
    service: "press",
    data: { entity_id: "button.gate_relay" }
  });

  // w-fan sets explicit value "on"
  fp.querySelector("#w-fan").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[5])), {
    domain: "switch",
    service: "turn_on",
    data: { entity_id: "switch.bedroom_fan" }
  });
});
