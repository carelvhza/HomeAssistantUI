const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const weatherSource = fs.readFileSync(path.join(root, "js/components/ha-weather.js"), "utf8");

function loadWeatherClass(overrides = {}) {
  const listeners = new Map();
  const intervals = new Map();
  let nextInterval = 1;
  function makeClassEl() {
    const classes = new Set();
    return {
      textContent: "",
      classList: {
        add: (...names) => names.forEach((n) => classes.add(n)),
        remove: (...names) => names.forEach((n) => classes.delete(n)),
        contains: (n) => classes.has(n)
      }
    };
  }
  function makeHtmlTextEl(initialText = "") {
    let html = initialText;
    return {
      get innerHTML() { return html; },
      set innerHTML(val) { html = String(val); },
      get textContent() { return html.replace(/<[^>]+>/g, ""); },
      set textContent(val) { html = String(val); }
    };
  }
  class HTMLElement {
    constructor() {
      this.isConnected = true;
      this.elements = {
        "#weather-icon-box": { innerHTML: "" },
        "#weather-condition": { textContent: "" },
        "#weather-later": makeHtmlTextEl("--"),
        "#weather-tomorrow": makeHtmlTextEl("--: --"),
        "#weather-temp": { innerHTML: "" },
        "#weather-humidity": { innerHTML: "" },
        "#weather-pressure-val": { textContent: "" },
        "#weather-wind-val": { textContent: "" },
        "#weather-rain-val": { textContent: "" },
        "#weather-pressure-item": makeClassEl(),
        "#weather-wind-item": makeClassEl(),
        "#weather-rain-item": makeClassEl()
      };
    }
    querySelector(sel) { return this.elements[sel] || null; }
  }
  let HAWeather;
  const window = {
    CONFIG: overrides.CONFIG || {},
    ha: overrides.ha || null,
    addEventListener: (t, fn) => {
      if (!listeners.has(t)) listeners.set(t, new Set());
      listeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => listeners.get(t)?.delete(fn)
  };
  vm.runInNewContext(weatherSource, {
    HTMLElement,
    window,
    setInterval: (fn, ms) => {
      const id = nextInterval++;
      intervals.set(id, { fn, ms });
      return id;
    },
    clearInterval: (id) => intervals.delete(id),
    customElements: { define: (_n, cls) => { HAWeather = cls; } },
    console
  });
  return {
    HAWeather,
    window,
    emit: (type, detail) => {
      for (const fn of listeners.get(type) || []) {
        fn({ detail });
      }
    }
  };
}

test("HAWeather renders 15 distinct SVG icons for all Home Assistant weather conditions", () => {
  const { HAWeather } = loadWeatherClass();
  const el = new HAWeather();

  const conditions = [
    "clear-night",
    "cloudy",
    "exceptional",
    "fog",
    "hail",
    "lightning",
    "lightning-rainy",
    "partlycloudy",
    "pouring",
    "rainy",
    "snowy",
    "snowy-rainy",
    "sunny",
    "windy",
    "windy-variant"
  ];

  const svgs = new Set();
  for (const cond of conditions) {
    const svg = el.getWeatherIcon(cond).trim();
    assert(svg.startsWith("<svg") && svg.endsWith("</svg>"), `Invalid SVG for ${cond}`);
    svgs.add(svg);

    // Space-separated form (as updateWeather formats weatherState.state) produces identical icon
    assert.equal(el.getWeatherIcon(cond.replace(/-/g, " ")).trim(), svg, `Space normalization mismatch for ${cond}`);
  }

  assert.equal(svgs.size, 15, "All 15 weather conditions should have unique SVG icons");
  assert.equal(el.getWeatherIcon("partly cloudy").trim(), el.getWeatherIcon("partlycloudy").trim());

  assert.equal(el.formatWeatherCondition("clear-night"), "Clear");
  assert.equal(el.formatWeatherCondition("partlycloudy"), "Partly Cloudy");
  assert.equal(el.formatWeatherCondition("lightning-rainy"), "Rain & Lightning");
  assert.equal(el.formatWeatherCondition("lightning"), "Thunderstorm");
  assert.equal(el.formatWeatherCondition("pouring"), "Heavy Rain");
  assert.equal(el.formatWeatherCondition("snowy-rainy"), "Snow & Rain");
  assert.equal(el.formatWeatherCondition("windy-variant"), "Windy & Cloudy");
  assert.equal(el.formatWeatherCondition("exceptional"), "Extreme Weather");
});

test("HAWeather picks 3-hour forecast from weather/subscribe_forecast and preserves Later label", async () => {
  const subscriptions = [];
  const ha = {
    connected: true,
    subscribeMessage: async (payload, onEvent) => {
      const sub = { payload, onEvent, unsubscribed: false };
      subscriptions.push(sub);
      return () => { sub.unsubscribed = true; };
    }
  };

  const h = loadWeatherClass({
    CONFIG: {
      weatherEntity: "weather.openweathermap",
      weatherForecastEntity: "weather.outside_openweathermapforecast"
    },
    ha
  });

  const el = new h.HAWeather();
  el.connectedCallback();
  await new Promise((r) => setTimeout(r, 0));

  assert.equal(subscriptions.length, 2);
  assert.equal(subscriptions[0].payload.type, "weather/subscribe_forecast");
  assert.equal(subscriptions[0].payload.entity_id, "weather.outside_openweathermapforecast");
  assert.equal(subscriptions[0].payload.forecast_type, "hourly");
  assert.equal(subscriptions[1].payload.forecast_type, "daily");

  // Push live hourly + daily forecast arrays relative to Date.now()
  const now = Date.now();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(12, 0, 0, 0);

  subscriptions[0].onEvent({
    type: "hourly",
    forecast: [
      { datetime: new Date(now + 10 * 60 * 1000).toISOString(), condition: "sunny" },
      { datetime: new Date(now + 3 * 60 * 60 * 1000 + 5 * 60 * 1000).toISOString(), condition: "lightning-rainy" },
      { datetime: new Date(now + 6 * 60 * 60 * 1000).toISOString(), condition: "clear-night" }
    ]
  });

  subscriptions[1].onEvent({
    type: "daily",
    forecast: [
      { datetime: new Date(now).toISOString(), condition: "sunny" },
      { datetime: tomorrow.toISOString(), condition: "pouring" }
    ]
  });

  const expectedTomorrowDay = el.getNextDay(new Date(now));
  assert.equal(el.querySelector("#weather-later").textContent, "Later: Rain & Lightning");
  assert.equal(el.querySelector("#weather-tomorrow").textContent, `${expectedTomorrowDay}: Heavy Rain`);

  // Main weather state updates must keep Later and Tomorrow forecast text intact
  h.emit("ha-initial-states", {
    states: new Map([
      ["weather.openweathermap", { state: "partlycloudy", attributes: {} }]
    ])
  });
  assert.equal(el.querySelector("#weather-condition").textContent, "Partly Cloudy");
  assert.equal(el.querySelector("#weather-later").textContent, "Later: Rain & Lightning");
  assert.equal(el.querySelector("#weather-tomorrow").textContent, `${expectedTomorrowDay}: Heavy Rain`);

  // Pick closest 3-hour entry cleanly from 1-hour forecast steps & tomorrow midday fallback when daily is null
  const hourly = [
    { datetime: new Date(now + 1 * 3600000).toISOString(), condition: "cloudy" },
    { datetime: new Date(now + 2 * 3600000).toISOString(), condition: "cloudy" },
    { datetime: new Date(now + 3 * 3600000).toISOString(), condition: "rainy" },
    { datetime: tomorrow.toISOString(), condition: "windy-variant" }
  ];
  assert(el.formatForecastText(hourly, now).includes("Later:") && el.formatForecastText(hourly, now).includes("Rainy"));
  assert(el.formatTomorrowText(null, hourly, now).includes(`${expectedTomorrowDay}:`) && el.formatTomorrowText(null, hourly, now).includes("Windy & Cloudy"));

  el.disconnectedCallback();
  assert.equal(subscriptions[0].unsubscribed, true);
  assert.equal(subscriptions[1].unsubscribed, true);
});

test("HAWeather uses moon partlycloudy icon when modeEntity is not Day", () => {
  const states = new Map([
    ["weather.openweathermap", { state: "partlycloudy", attributes: {} }],
    ["input_text.time_mode", { state: "Day", attributes: {} }]
  ]);
  const h = loadWeatherClass({
    CONFIG: {
      weatherEntity: "weather.openweathermap",
      modeEntity: "input_text.time_mode"
    },
    ha: {
      connected: false,
      getState: (id) => states.get(id) || null
    }
  });

  const el = new h.HAWeather();
  el.connectedCallback();
  h.emit("ha-initial-states", { states });

  // Day -> yellow sun behind cloud (#facc15)
  const daySvg = el.querySelector("#weather-icon-box").innerHTML;
  assert(daySvg.includes("#facc15"), "Expected sun fill during Day mode");
  assert(!daySvg.includes("#a855f7"));

  // Switch modeEntity to Night -> purple moon behind cloud (#a855f7)
  states.set("input_text.time_mode", { state: "Night", attributes: {} });
  h.emit("ha-state-changed", {
    entity_id: "input_text.time_mode",
    new_state: { state: "Night", attributes: {} }
  });
  const nightSvg = el.querySelector("#weather-icon-box").innerHTML;
  assert(nightSvg.includes("#a855f7"), "Expected moon fill when modeEntity is Night");
  assert(!nightSvg.includes("#facc15"));

  // Switch to Evening (also not Day) -> still night icon
  states.set("input_text.time_mode", { state: "Evening", attributes: {} });
  h.emit("ha-state-changed", {
    entity_id: "input_text.time_mode",
    new_state: { state: "Evening", attributes: {} }
  });
  assert(el.querySelector("#weather-icon-box").innerHTML.includes("#a855f7"));
});

test("HAWeather applies pressure and rain color classes by thresholds", () => {
  const states = new Map([
    ["weather.openweathermap", { state: "rainy", attributes: {} }],
    ["sensor.pressure", { state: "1013", attributes: {} }],
    ["sensor.rain", { state: "0.0", attributes: {} }],
    ["sensor.wind_speed", { state: "4.0", attributes: {} }],
    ["sensor.wind_dir", { state: "180", attributes: {} }]
  ]);

  const h = loadWeatherClass({
    CONFIG: {
      weatherEntity: "weather.openweathermap",
      enviroWeather: {
        pressureEntity: "sensor.pressure",
        rainRateEntity: "sensor.rain",
        windSpeedEntity: "sensor.wind_speed",
        windDirectionEntity: "sensor.wind_dir"
      }
    },
    ha: { connected: false, getState: (id) => states.get(id) || null }
  });

  const el = new h.HAWeather();
  el.connectedCallback();
  h.emit("ha-initial-states", { states });

  const pItem = el.querySelector("#weather-pressure-item");
  const rItem = el.querySelector("#weather-rain-item");

  // 1013 -> muted, 0.0 rain -> muted
  assert(pItem.classList.contains("muted"));
  assert(rItem.classList.contains("muted"));

  // Pressure 1007 & 1020 -> primary; 1002 & 1025 -> warning
  for (const [val, expected] of [["1007", "primary"], ["1020", "primary"], ["1002", "warning"], ["1025", "warning"], ["1010", "muted"]]) {
    const newState = { state: val, attributes: {} };
    states.set("sensor.pressure", newState);
    h.emit("ha-state-changed", { entity_id: "sensor.pressure", new_state: newState });
    assert(pItem.classList.contains(expected), `Expected ${expected} for pressure ${val}`);
  }

  // Rain 0.3 -> primary; 0.8 -> info (blue); 0.0 -> muted
  for (const [val, expected] of [["0.3", "primary"], ["0.8", "info"], ["0.0", "muted"]]) {
    const newState = { state: val, attributes: {} };
    states.set("sensor.rain", newState);
    h.emit("ha-state-changed", { entity_id: "sensor.rain", new_state: newState });
    assert(rItem.classList.contains(expected), `Expected ${expected} for rain ${val}`);
  }
});
