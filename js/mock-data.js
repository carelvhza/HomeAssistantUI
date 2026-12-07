/**
 * Realistic Mock Data Provider and Simulator
 */
window.MockData = {
  initialStates: {
    // Weather
    "weather.pretoria": {
      entity_id: "weather.pretoria",
      state: "sunny",
      attributes: {
        friendly_name: "Pretoria",
        temperature: 30.1,
        temperature_unit: "°C",
        humidity: 16,
        wind_speed: 9.25,
        wind_speed_unit: "km/h",
        wind_bearing: "SSW"
      }
    },

    // House Mode (Day, Evening, Night)
    "input_select.house_mode": {
      entity_id: "input_select.house_mode",
      state: "day",
      attributes: {
        options: ["day", "evening", "night"],
        friendly_name: "House Lighting Mode"
      }
    },

    // Inverter, Solar, Grid & Battery
    "sensor.inverter_solar_power": {
      entity_id: "sensor.inverter_solar_power",
      state: "2852",
      attributes: { unit_of_measurement: "W", device_class: "power" }
    },
    "binary_sensor.grid_active": {
      entity_id: "binary_sensor.grid_active",
      state: "on",
      attributes: { friendly_name: "Eskom Grid Status", icon: "mdi:transmission-tower" }
    },
    "sensor.inverter_grid_power": {
      entity_id: "sensor.inverter_grid_power",
      state: "120",
      attributes: { unit_of_measurement: "W" }
    },
    "sensor.battery_state_of_charge": {
      entity_id: "sensor.battery_state_of_charge",
      state: "100",
      attributes: { unit_of_measurement: "%" }
    },
    "sensor.battery_charge_rate": {
      entity_id: "sensor.battery_charge_rate",
      state: "+0.9%",
      attributes: { status: "charging" }
    },
    "sensor.battery_power": {
      entity_id: "sensor.battery_power",
      state: "450",
      attributes: { unit_of_measurement: "W" }
    },

    // System Status
    "sensor.system_updates": {
      entity_id: "sensor.system_updates",
      state: "5",
      attributes: { friendly_name: "Updates Pending" }
    },

    // --- Rooms (16 Rooms) ---
    // 1. Main Bedroom (Motion active)
    "sensor.main_bedroom_temp": { entity_id: "sensor.main_bedroom_temp", state: "28.8", attributes: { unit: "°C" } },
    "light.main_bedroom": { entity_id: "light.main_bedroom", state: "off" },
    "binary_sensor.main_bedroom_motion": { entity_id: "binary_sensor.main_bedroom_motion", state: "on" },

    // 2. Main Bathroom
    "sensor.main_bathroom_temp": { entity_id: "sensor.main_bathroom_temp", state: "27.0", attributes: { unit: "°C" } },
    "light.main_bathroom": { entity_id: "light.main_bathroom", state: "off" },
    "binary_sensor.main_bathroom_motion": { entity_id: "binary_sensor.main_bathroom_motion", state: "off" },

    // 3. Work Room
    "sensor.work_room_temp": { entity_id: "sensor.work_room_temp", state: "27.8", attributes: { unit: "°C" } },
    "light.work_room": { entity_id: "light.work_room", state: "off" },
    "binary_sensor.work_room_motion": { entity_id: "binary_sensor.work_room_motion", state: "off" },

    // 4. Small Bathroom
    "sensor.small_bathroom_temp": { entity_id: "sensor.small_bathroom_temp", state: "26.7", attributes: { unit: "°C" } },
    "light.small_bathroom": { entity_id: "light.small_bathroom", state: "off" },
    "binary_sensor.small_bathroom_motion": { entity_id: "binary_sensor.small_bathroom_motion", state: "off" },

    // 5. North Hallway
    "sensor.north_hallway_temp": { entity_id: "sensor.north_hallway_temp", state: "28.1", attributes: { unit: "°C" } },
    "light.north_hallway": { entity_id: "light.north_hallway", state: "off" },
    "binary_sensor.north_hallway_motion": { entity_id: "binary_sensor.north_hallway_motion", state: "off" },

    // 6. Living Room
    "sensor.living_room_temp": { entity_id: "sensor.living_room_temp", state: "29.3", attributes: { unit: "°C" } },
    "light.living_room": { entity_id: "light.living_room", state: "off" },
    "binary_sensor.living_room_motion": { entity_id: "binary_sensor.living_room_motion", state: "off" },

    // 7. Bathroom
    "sensor.bathroom_temp": { entity_id: "sensor.bathroom_temp", state: "27.2", attributes: { unit: "°C" } },
    "light.bathroom": { entity_id: "light.bathroom", state: "off" },
    "binary_sensor.bathroom_motion": { entity_id: "binary_sensor.bathroom_motion", state: "off" },

    // 8. Bedroom
    "sensor.bedroom_temp": { entity_id: "sensor.bedroom_temp", state: "27.6", attributes: { unit: "°C" } },
    "light.bedroom": { entity_id: "light.bedroom", state: "off" },
    "binary_sensor.bedroom_motion": { entity_id: "binary_sensor.bedroom_motion", state: "off" },

    // 9. Recroom (Motion active)
    "sensor.recroom_temp": { entity_id: "sensor.recroom_temp", state: "28.3", attributes: { unit: "°C" } },
    "light.recroom": { entity_id: "light.recroom", state: "off" },
    "binary_sensor.recroom_motion": { entity_id: "binary_sensor.recroom_motion", state: "on" },

    // 10. South Hallway
    "sensor.south_hallway_temp": { entity_id: "sensor.south_hallway_temp", state: "28.6", attributes: { unit: "°C" } },
    "light.south_hallway": { entity_id: "light.south_hallway", state: "off" },
    "binary_sensor.south_hallway_motion": { entity_id: "binary_sensor.south_hallway_motion", state: "off" },

    // 11. Dining Room
    "sensor.dining_room_temp": { entity_id: "sensor.dining_room_temp", state: "30.1", attributes: { unit: "°C" } },
    "light.dining_room": { entity_id: "light.dining_room", state: "off" },
    "binary_sensor.dining_room_motion": { entity_id: "binary_sensor.dining_room_motion", state: "off" },

    // 12. Spare Room
    "sensor.spare_room_temp": { entity_id: "sensor.spare_room_temp", state: "28.8", attributes: { unit: "°C" } },
    "light.spare_room": { entity_id: "light.spare_room", state: "off" },
    "binary_sensor.spare_room_motion": { entity_id: "binary_sensor.spare_room_motion", state: "off" },

    // 13. Washroom
    "sensor.washroom_temp": { entity_id: "sensor.washroom_temp", state: "27.4", attributes: { unit: "°C" } },
    "light.washroom": { entity_id: "light.washroom", state: "off" },
    "binary_sensor.washroom_motion": { entity_id: "binary_sensor.washroom_motion", state: "off" },

    // 14. Kitchen
    "sensor.kitchen_temp": { entity_id: "sensor.kitchen_temp", state: "28.8", attributes: { unit: "°C" } },
    "light.kitchen": { entity_id: "light.kitchen", state: "off" },
    "binary_sensor.kitchen_motion": { entity_id: "binary_sensor.kitchen_motion", state: "off" },

    // 15. Garage (Light is ON!)
    "sensor.garage_temp": { entity_id: "sensor.garage_temp", state: "28.8", attributes: { unit: "°C" } },
    "light.garage": { entity_id: "light.garage", state: "on" },
    "binary_sensor.garage_motion": { entity_id: "binary_sensor.garage_motion", state: "off" },

    // 16. Workshop (New room above Garage)
    "sensor.workshop_temp": { entity_id: "sensor.workshop_temp", state: "26.5", attributes: { unit: "°C" } },
    "light.workshop_light": { entity_id: "light.workshop_light", state: "off" },
    "binary_sensor.workshop_motion": { entity_id: "binary_sensor.workshop_motion", state: "off" },

    // Doors
    "binary_sensor.recroom_sliding_door": { entity_id: "binary_sensor.recroom_sliding_door", state: "off" },
    "binary_sensor.recroom_north_door": { entity_id: "binary_sensor.recroom_north_door", state: "off" },
    "binary_sensor.living_room_north_door": { entity_id: "binary_sensor.living_room_north_door", state: "off" },

    // Chromecasts
    "media_player.recroom_chromecast": { entity_id: "media_player.recroom_chromecast", state: "playing" },
    "media_player.living_room_chromecast": { entity_id: "media_player.living_room_chromecast", state: "off" },

    // Computers
    "binary_sensor.recroom_pc_right": { entity_id: "binary_sensor.recroom_pc_right", state: "on" },
    "binary_sensor.recroom_pc_mid": { entity_id: "binary_sensor.recroom_pc_mid", state: "off" },
    "binary_sensor.dining_laptop": { entity_id: "binary_sensor.dining_laptop", state: "on" },
    "binary_sensor.main_bedroom_pc": { entity_id: "binary_sensor.main_bedroom_pc", state: "on" },

    // Access Covers
    "cover.garage_door": { entity_id: "cover.garage_door", state: "closed" },
    "cover.small_gate": { entity_id: "cover.small_gate", state: "closed" }
  },

  startSimulation(onUpdate) {
    // Subtle solar variation
    setInterval(() => {
      const baseSolar = 2852;
      const variation = Math.round((Math.random() - 0.5) * 40);
      onUpdate("sensor.inverter_solar_power", {
        entity_id: "sensor.inverter_solar_power",
        state: String(baseSolar + variation),
        attributes: { unit_of_measurement: "W" }
      });
    }, 4000);

    // Subtle motion simulation
    const motionRooms = [
      "binary_sensor.recroom_motion",
      "binary_sensor.main_bedroom_motion",
      "binary_sensor.kitchen_motion",
      "binary_sensor.workshop_motion"
    ];

    setInterval(() => {
      const targetSensor = motionRooms[Math.floor(Math.random() * motionRooms.length)];
      const current = window.ha.getState(targetSensor)?.state || "off";
      const next = current === "on" ? "off" : "on";

      onUpdate(targetSensor, {
        entity_id: targetSensor,
        state: next,
        attributes: { friendly_name: "Motion Sensor" }
      });
    }, 7000);
  }
};
