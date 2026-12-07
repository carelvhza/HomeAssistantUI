const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const floorplanSource = fs.readFileSync(path.join(root, "js/components/ha-floorplan.js"), "utf8");
const liveFloorplanJson = JSON.parse(fs.readFileSync(path.join(root, "floorplan.json"), "utf8"));
const exampleFloorplanJson = JSON.parse(fs.readFileSync(path.join(root, "floorplan.example.json"), "utf8"));

function makeFakeElement(id, classes = [], attrs = {}) {
  const classSet = new Set(classes);
  const listeners = new Map();
  const children = new Map();
  return {
    id,
    dataset: { ...attrs },
    textContent: "",
    children,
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

  vm.runInNewContext(floorplanSource, {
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
      if (r.tempLabel) {
        const tempEl = makeFakeElement("", ["room-temp-text"]);
        tempEl.textContent = r.tempLabel.placeholder || "--.- °C";
        roomEl.children.set(".room-temp-text", tempEl);
      }
      this._nodesById.set(r.id, roomEl);
      this._rooms.push(roomEl);
    }
    for (const w of cfg.widgets || []) {
      this._nodesById.set(w.id, makeFakeElement(w.id, []));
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
    emitState: (entity_id, state) => {
      for (const fn of listeners.get("ha-state-changed") || []) {
        fn({ detail: { entity_id, new_state: { state } } });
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

test("live floorplan.json renders all 17 rooms, access widgets, and detections", () => {
  assert.equal(liveFloorplanJson.rooms.length, 17);
  const h = createFloorplanHarness({
    rooms: {
      mainBedroom: { lightEntity: "light.main_bed", motionEntity: "binary_sensor.mb_motion", tempEntity: "sensor.mb_temp" }
    },
    doors: { recroomSouth: "binary_sensor.rec_south" },
    chromecasts: { livingRoom: "media_player.living_cast" },
    computers: { mainBedPc: "binary_sensor.mb_pc" },
    access: { southGate: "binary_sensor.south_gate" },
    drivewayDetections: { person: "binary_sensor.dw_person" }
  });

  const fp = new h.HAFloorplan();
  fp.setConfig(liveFloorplanJson);
  fp.connectedCallback();

  assert(fp.innerHTML.includes('viewBox="0 110 940 940"'));
  assert(fp.innerHTML.includes('id="room-main-bed"'));
  assert(fp.innerHTML.includes('id="garage-door"'));
  assert(fp.innerHTML.includes('id="small-gate"'));
  assert(fp.innerHTML.includes('id="small-gate-detection-person"'));

  h.emitState("light.main_bed", "on");
  assert(fp.querySelector("#room-main-bed").classList.contains("is-lit"));

  h.emitState("sensor.mb_temp", "23.46");
  assert.equal(fp.querySelector("#room-main-bed").querySelector(".room-temp-text").textContent, "23.5 °C");

  h.emitState("binary_sensor.rec_south", "open");
  assert(fp.querySelector("#door-rec-south").classList.contains("is-open"));

  h.emitState("media_player.living_cast", "playing");
  assert(fp.querySelector("#cast-living").classList.contains("is-on"));

  h.emitState("binary_sensor.mb_pc", "on");
  assert(fp.querySelector("#pc-mainbed").classList.contains("is-on"));

  h.emitState("binary_sensor.south_gate", "on");
  assert(fp.querySelector("#south-gate").classList.contains("is-open"));

  // Room click toggles light service
  fp.querySelector("#room-main-bed").click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[0])), {
    domain: "light",
    service: "toggle",
    data: { entity_id: "light.main_bed" }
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
  h.emitInitial({ "light.kitchen": "on", "sensor.k_temp": "21.8" });

  // Cached states arriving while JSON loads
  resolveFetch({ ok: true, json: async () => liveFloorplanJson });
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
