/**
 * Home Assistant Tablet Dashboard Configuration Template
 * Copy this file to config.js and fill in your Home Assistant URL, token, and entity IDs.
 * config.js is gitignored so your access token is never committed.
 */
window.CONFIG = {
  // Set to true to run with built-in mock data
  useMock: true,

  // Home Assistant URL (e.g. http://192.168.1.100:8123)
  haUrl: "http://homeassistant.local:8123",

  // Home Assistant Long-Lived Access Token
  haToken: "YOUR_LONG_LIVED_ACCESS_TOKEN",

  cameras: [
    {
      id: "camera.driveway",
      name: "Driveway",
      entity: "camera.driveway_fluent",
      entityHd: "camera.driveway_clear",
      mode: "webrtc",
      mockImage: "assets/camera-driveway.svg"
    },
    {
      id: "camera.small_gate",
      name: "Small Gate",
      entity: "camera.small_gate_fluent",
      mode: "webrtc",
      mockImage: "assets/camera-gate.svg"
    },
    {
      id: "camera.front_gate",
      name: "Front Gate",
      entity: "camera.front_gate",
      mode: "snapshot",
      mockImage: "assets/camera-gate.svg"
    },
    {
      id: "camera.front_yard",
      name: "Front Yard",
      entity: "camera.front_yard",
      mode: "snapshot",
      mockImage: "assets/camera-gate.svg"
    },
    {
      id: "camera.east_side",
      name: "East Side",
      entity: "camera.east_side",
      mode: "snapshot",
      mockImage: "assets/camera-gate.svg"
    },
    {
      id: "camera.west_side",
      name: "West Side",
      entity: "camera.west_side",
      mode: "snapshot",
      mockImage: "assets/camera-gate.svg"
    }
  ],

  weatherEntity: "weather.home",
  modeEntity: "input_text.time_mode",

  enviroWeather: {
    temperatureEntity: "sensor.outside_temperature",
    humidityEntity: "sensor.outside_humidity",
    pressureEntity: "sensor.outside_pressure",
    windSpeedEntity: "sensor.outside_wind_speed",
    windDirectionEntity: "sensor.outside_wind_direction",
    rainRateEntity: "sensor.outside_rain_rate",
    feelsLikeEntity: "sensor.outside_feels_like",
    dewPointEntity: "sensor.outside_dew_point"
  },

  cooler: {
    power: "button.cooler_power",
    swing: "button.cooler_swing",
    speed: "button.cooler_speed"
  },

  internet: {
    connectionEntity: "binary_sensor.internet_online",
    pingEntity: "sensor.ping_average",
    downloadSpeedEntity: "sensor.download_throughput",
    slowPingThresholdMs: 100,
    lowDownloadMbps: 0,
    highDownloadMbps: 200
  },

  inverter: {
    solarPowerEntity: "sensor.solar_power",
    solarVoltEntity: "sensor.solar_voltage",
    gridVoltEntity: "sensor.grid_voltage",
    gridPowerEntity: "sensor.grid_power",
    batterySocEntity: "sensor.battery_soc",
    batteryRateEntity: "sensor.battery_rate",
    batteryPowerEntity: "sensor.battery_power"
  },

  chromecasts: {},
  computers: {},
  doors: {},
  access: {},
  drivewayDetections: {},
  smallGateDetections: {},
  rooms: {}
};
