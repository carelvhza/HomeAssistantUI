const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "js/components/ha-floorplan.js"), "utf8");

function setup() {
  const listeners = {};
  const timers = new Map();
  let now = 0;
  let nextTimer = 1;
  let Floorplan;

  class Element {
    constructor() {
      const classes = new Set();
      this.classList = {
        add: (...names) => names.forEach((name) => classes.add(name)),
        remove: (...names) => names.forEach((name) => classes.delete(name)),
        contains: (name) => classes.has(name),
        toggle: (name, force) => force ? classes.add(name) : classes.delete(name)
      };
    }
  }

  class HTMLElement {
    constructor() {
      this.elements = Object.fromEntries(
        ["person", "vehicle", "pet"].flatMap((key) => [
          [`#detection-${key}`, new Element()],
          [`#small-gate-detection-${key}`, new Element()]
        ])
      );
    }
    querySelector(selector) { return this.elements[selector] || null; }
    querySelectorAll() { return []; }
  }

  const window = {
    CONFIG: {
      rooms: {},
      drivewayDetections: {
        person: "binary_sensor.person",
        vehicle: null,
        pet: "binary_sensor.pet"
      },
      smallGateDetections: {
        person: "binary_sensor.sg_person",
        vehicle: "binary_sensor.sg_vehicle",
        pet: "binary_sensor.sg_pet"
      }
    },
    addEventListener: (type, callback) => { listeners[type] = callback; }
  };
  vm.runInNewContext(source, {
    HTMLElement,
    customElements: { define: (_name, component) => { Floorplan = component; } },
    window,
    setTimeout: (callback, delay) => {
      const id = nextTimer++;
      timers.set(id, { callback, due: now + delay });
      return id;
    },
    clearTimeout: (id) => timers.delete(id)
  });
  const floorplan = new Floorplan();
  floorplan.setupListeners();

  return {
    floorplan,
    window,
    state: (entity_id, state) => listeners["ha-state-changed"]({
      detail: { entity_id, new_state: { state } }
    }),
    initial: (states) => listeners["ha-initial-states"]({
      detail: { states: new Map(Object.entries(states).map(([id, state]) => [id, { state }])) }
    }),
    advance: (milliseconds) => {
      now += milliseconds;
      for (const [id, timer] of timers) {
        if (timer.due <= now) {
          timers.delete(id);
          timer.callback();
        }
      }
    }
  };
}

test("initial inactive detections stay hidden and active detections appear", () => {
  const harness = setup();
  harness.initial({ "binary_sensor.person": "on", "binary_sensor.pet": "off" });
  const person = harness.floorplan.querySelector("#detection-person");
  const pet = harness.floorplan.querySelector("#detection-pet");
  assert(person.classList.contains("is-visible"));
  assert(person.classList.contains("is-active"));
  assert(!pet.classList.contains("is-visible"));
  harness.advance(60000);
  assert(person.classList.contains("is-active"));
});

test("off stays white for 30 seconds, then grey for 30 seconds; duplicates do not extend it", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  harness.state("binary_sensor.person", "on");
  harness.state("binary_sensor.person", "off");
  assert(person.classList.contains("is-visible"));
  assert(!person.classList.contains("is-active"));
  harness.advance(29999);
  assert(!person.classList.contains("is-faded"));
  harness.advance(1);
  assert(person.classList.contains("is-faded"));
  harness.state("binary_sensor.person", "off");
  harness.advance(29999);
  assert(person.classList.contains("is-visible"));
  harness.advance(1);
  assert(!person.classList.contains("is-visible"));
});

test("reactivation cancels the previous hide timer independently for each entity", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  const pet = harness.floorplan.querySelector("#detection-pet");
  harness.state("binary_sensor.person", "on");
  harness.state("binary_sensor.pet", "on");
  harness.state("binary_sensor.person", "off");
  harness.state("binary_sensor.pet", "off");
  harness.advance(30000);
  harness.state("binary_sensor.person", "on");
  harness.advance(30000);
  assert(person.classList.contains("is-visible"));
  assert(person.classList.contains("is-active"));
  assert(!pet.classList.contains("is-visible"));
  harness.state("binary_sensor.person", "off");
  harness.advance(59999);
  assert(person.classList.contains("is-visible"));
  harness.advance(1);
  assert(!person.classList.contains("is-visible"));
});

test("Detected is active on initial sync and reactivation cancels the hide timer", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  harness.initial({ "binary_sensor.person": "Detected" });
  assert(person.classList.contains("is-visible"));
  assert(person.classList.contains("is-active"));
  harness.state("binary_sensor.person", "off");
  assert(!person.classList.contains("is-active"));
  assert(person.classList.contains("is-visible"));
  harness.advance(30000);
  harness.state("binary_sensor.person", "Detected");
  harness.advance(30000);
  assert(person.classList.contains("is-visible"));
  assert(person.classList.contains("is-active"));
  harness.state("binary_sensor.person", "off");
  harness.advance(59999);
  assert(person.classList.contains("is-visible"));
  harness.advance(1);
  assert(!person.classList.contains("is-visible"));
});

test("Detected to Clear starts the cooldown, duplicate Clear does not restart it", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  harness.state("binary_sensor.person", "Detected");
  assert(person.classList.contains("is-active"));
  harness.advance(5000);
  harness.state("binary_sensor.person", "Clear");
  assert(person.classList.contains("is-visible"));
  assert(!person.classList.contains("is-active"));
  harness.advance(40000);
  harness.state("binary_sensor.person", "Clear");
  harness.advance(19999);
  assert(person.classList.contains("is-visible"));
  assert(!person.classList.contains("is-active"));
  harness.advance(1);
  assert(!person.classList.contains("is-visible"));
});

test("Detected during Clear cooldown returns to orange and the next Clear gets a fresh minute", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  harness.state("binary_sensor.person", "Detected");
  harness.state("binary_sensor.person", "Clear");
  harness.advance(45000);
  harness.state("binary_sensor.person", "Detected");
  assert(person.classList.contains("is-active"));
  harness.advance(120000);
  assert(person.classList.contains("is-visible"));
  assert(person.classList.contains("is-active"));
  harness.state("binary_sensor.person", "Clear");
  harness.advance(59999);
  assert(person.classList.contains("is-visible"));
  harness.advance(1);
  assert(!person.classList.contains("is-visible"));
});

test("initial Clear stays hidden", () => {
  const harness = setup();
  harness.initial({ "binary_sensor.person": "Clear" });
  assert(!harness.floorplan.querySelector("#detection-person").classList.contains("is-visible"));
});

test("unavailable hides immediately and unbound vehicle ignores events", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  const vehicle = harness.floorplan.querySelector("#detection-vehicle");
  harness.state("binary_sensor.person", "on");
  harness.state("binary_sensor.person", "off");
  harness.state("binary_sensor.person", "unavailable");
  assert(!person.classList.contains("is-visible"));
  harness.state("binary_sensor.vehicle", "on");
  assert(!vehicle.classList.contains("is-visible"));
  harness.window.CONFIG.drivewayDetections.vehicle = "binary_sensor.vehicle";
  harness.state("binary_sensor.vehicle", "on");
  assert(vehicle.classList.contains("is-active"));
  harness.advance(60000);
  assert(vehicle.classList.contains("is-visible"));
});

test("small gate detections bind to their own icons with independent timers", () => {
  const harness = setup();
  const sgPerson = harness.floorplan.querySelector("#small-gate-detection-person");
  const sgVehicle = harness.floorplan.querySelector("#small-gate-detection-vehicle");
  const drivewayPerson = harness.floorplan.querySelector("#detection-person");
  harness.state("binary_sensor.sg_person", "Detected");
  harness.state("binary_sensor.sg_vehicle", "on");
  assert(sgPerson.classList.contains("is-active") && sgVehicle.classList.contains("is-active"));
  assert(!drivewayPerson.classList.contains("is-visible"));
  harness.state("binary_sensor.sg_person", "Clear");
  harness.advance(30000);
  harness.state("binary_sensor.person", "Detected");
  harness.state("binary_sensor.person", "Clear");
  harness.advance(29999);
  assert(sgPerson.classList.contains("is-visible"));
  harness.advance(1);
  assert(!sgPerson.classList.contains("is-visible"));
  assert(sgVehicle.classList.contains("is-active"));
  assert(drivewayPerson.classList.contains("is-visible"));
  harness.advance(30000);
  assert(!drivewayPerson.classList.contains("is-visible"));
  harness.state("binary_sensor.sg_vehicle", "Clear");
  harness.advance(59999);
  assert(sgVehicle.classList.contains("is-visible") && !sgVehicle.classList.contains("is-active"));
  harness.advance(1);
  assert(!sgVehicle.classList.contains("is-visible"));
});

test("all six icons fade independently and reactivation in either phase restarts the full sequence", () => {
  const harness = setup();
  harness.window.CONFIG.drivewayDetections.vehicle = "binary_sensor.vehicle";
  const entities = [
    ["binary_sensor.person", "#detection-person"],
    ["binary_sensor.vehicle", "#detection-vehicle"],
    ["binary_sensor.pet", "#detection-pet"],
    ["binary_sensor.sg_person", "#small-gate-detection-person"],
    ["binary_sensor.sg_vehicle", "#small-gate-detection-vehicle"],
    ["binary_sensor.sg_pet", "#small-gate-detection-pet"]
  ];
  for (const [id] of entities) {
    harness.state(id, "Detected");
    harness.state(id, "Clear");
  }
  harness.advance(10000);
  harness.state(entities[0][0], "Detected");
  assert(harness.floorplan.querySelector(entities[0][1]).classList.contains("is-active"));
  harness.state(entities[0][0], "Clear");
  harness.advance(20000);
  for (const [, selector] of entities.slice(1)) {
    assert(harness.floorplan.querySelector(selector).classList.contains("is-faded"));
  }
  assert(!harness.floorplan.querySelector(entities[0][1]).classList.contains("is-faded"));
  harness.state(entities[1][0], "Detected");
  const reactivated = harness.floorplan.querySelector(entities[1][1]);
  assert(reactivated.classList.contains("is-active"));
  assert(!reactivated.classList.contains("is-faded"));
  harness.state(entities[1][0], "Clear");
  harness.advance(29999);
  assert(reactivated.classList.contains("is-visible"));
  assert(!reactivated.classList.contains("is-faded"));
  harness.advance(1);
  assert(reactivated.classList.contains("is-faded"));
  for (const [, selector] of entities.slice(2)) {
    assert(!harness.floorplan.querySelector(selector).classList.contains("is-visible"));
  }
  harness.advance(10000);
  assert(!harness.floorplan.querySelector(entities[0][1]).classList.contains("is-visible"));
  assert(reactivated.classList.contains("is-visible"));
  harness.advance(20000);
  assert(!reactivated.classList.contains("is-visible"));
});

test("unknown during grey clears the phase and its timers", () => {
  const harness = setup();
  const person = harness.floorplan.querySelector("#detection-person");
  harness.state("binary_sensor.person", "on");
  harness.state("binary_sensor.person", "off");
  harness.advance(30000);
  assert(person.classList.contains("is-faded"));
  harness.state("binary_sensor.person", "unavailable");
  assert(!person.classList.contains("is-visible"));
  assert(!person.classList.contains("is-faded"));
  harness.state("binary_sensor.person", "on");
  harness.advance(30000);
  assert(person.classList.contains("is-active"));
  assert(person.classList.contains("is-visible"));
});
