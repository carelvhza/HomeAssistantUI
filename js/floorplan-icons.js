/**
 * Shared Widget & Action SVG Icon Registry: window.FLOORPLAN_ICONS
 * Provides canonical SVG <defs> for <ha-floorplan> and standalone <svg> icons
 * for <ha-actions> buttons by widget kind / alias name.
 */
(function (global) {
  const KIND_ALIASES = {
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
    chromecast: "cast",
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
    pump: "pool-pump",
    url: "link",
    web: "link",
    external: "link",
    folder: "menu",
    navigate: "menu",
    bulb: "light",
    lamp: "light"
  };

  // [floorplanTransform, buttonViewBox, innerSvgMarkup]
  const ICON_SPECS = {
    desktop: [
      "translate(-11 -7) scale(1.5)",
      "0 0 44 28",
      '<rect x="2" y="2" width="28" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="16" y1="21" x2="16" y2="26" stroke="currentColor" stroke-width="2.5"/><line x1="10" y1="26" x2="22" y2="26" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><rect x="33" y="7" width="9" height="19" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="37.5" cy="11" r="1.2" fill="currentColor"/>'
    ],
    laptop: [
      "translate(-8 -8.25) scale(1.5)",
      "0 0 32 30",
      '<rect x="4" y="5" width="24" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="1" y1="25" x2="31" y2="25" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
    ],
    phone: [
      "translate(-6 -8.5) scale(1.5)",
      "0 0 26 32",
      '<rect x="5" y="2" width="16" height="28" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="11" y1="6" x2="15" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="13" cy="26" r="1.4" fill="currentColor"/>'
    ],
    tablet: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 26",
      '<rect x="2" y="3" width="26" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="24.5" cy="13" r="1.3" fill="currentColor"/>'
    ],
    router: [
      "translate(-8 -8) scale(1.5)",
      "0 0 32 30",
      '<rect x="2" y="16" width="28" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="8" y1="16" x2="6" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="24" y1="16" x2="26" y2="5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 9a6 6 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="8" cy="21" r="1.2" fill="currentColor"/><circle cx="13" cy="21" r="1.2" fill="currentColor"/><circle cx="18" cy="21" r="1.2" fill="currentColor"/>'
    ],
    modem: [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 28 35",
      '<rect x="5" y="3" width="18" height="26" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="10" cy="9" r="1.3" fill="currentColor"/><circle cx="14" cy="9" r="1.3" fill="currentColor"/><circle cx="18" cy="9" r="1.3" fill="currentColor"/><line x1="9" y1="23" x2="19" y2="23" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="14" y1="29" x2="14" y2="33" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    ],
    server: [
      "translate(-8 -8) scale(1.5)",
      "0 0 32 29",
      '<rect x="3" y="4" width="26" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="3" y="16" width="26" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="8" cy="8.5" r="1.2" fill="currentColor"/><circle cx="8" cy="20.5" r="1.2" fill="currentColor"/><line x1="16" y1="8.5" x2="25" y2="8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="16" y1="20.5" x2="25" y2="20.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    printer: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 29",
      '<rect x="7" y="3" width="16" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="9" width="24" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="7" y="17" width="16" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="22" cy="13" r="1.2" fill="currentColor"/>'
    ],
    camera: [
      "translate(-8 -7.5) scale(1.5)",
      "0 0 32 28",
      '<rect x="2" y="7" width="20" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><polygon points="22,11 30,7 30,21 22,17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="10" cy="14" r="3" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    "smart-plug": [
      "translate(-7 -8) scale(1.5)",
      "0 0 28 28",
      '<rect x="4" y="4" width="20" height="20" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="10" y1="10" x2="10" y2="14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><line x1="18" y1="10" x2="18" y2="14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="14" cy="19" r="1.6" fill="currentColor"/>'
    ],
    "pi-hole": [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 30",
      '<path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 4.5L15 2l3 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="15" r="4.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 10.4a4.6 4.6 0 0 1 4.6 4.6M15 19.6a4.6 4.6 0 0 1-4.6-4.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="15" r="1.5" fill="currentColor"/>'
    ],
    adguard: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 31",
      '<path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M10.5 15.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    wireguard: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 31",
      '<path d="M15 28s9-4 9-12V7l-9-3-9 3v9c0 8 9 12 9 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M11.5 17.5c0-2.6 7-1.6 7-4.8 0-1.8-1.5-3.2-3.5-3.2s-3.5 1.4-3.5 3.2" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><circle cx="15" cy="20.5" r="1.5" fill="currentColor"/>'
    ],
    "home-assistant": [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<path d="M4 14L15 4l11 10M7 12v14h16V12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="15" y1="26" x2="15" y2="14.5" stroke="currentColor" stroke-width="2"/><line x1="15" y1="21" x2="10.8" y2="17.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><line x1="15" y1="19" x2="19.2" y2="16.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="15" cy="13" r="1.5" fill="currentColor"/><circle cx="10.2" cy="16.8" r="1.4" fill="currentColor"/><circle cx="19.8" cy="15.8" r="1.4" fill="currentColor"/>'
    ],
    proxmox: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<path d="M5 7l8 8-8 8M25 7l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 5l5 5 5-5M10 25l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    docker: [
      "translate(-9 -8) scale(1.5)",
      "0 0 32 30",
      '<path d="M3 17h21c-.6 5.2-4 8.2-10 8.2-6.8 0-11-3.4-11-8.2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><rect x="7.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="17.5" y="11" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="12.5" y="6.2" width="3.8" height="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M24 15.5c2-1.5 3.6-1.4 4.5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    "iot-hub": [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<polygon points="15,9.5 19.8,12.2 19.8,17.8 15,20.5 10.2,17.8 10.2,12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><line x1="15" y1="9.5" x2="15" y2="4.8" stroke="currentColor" stroke-width="2"/><line x1="19.8" y1="15" x2="25.2" y2="15" stroke="currentColor" stroke-width="2"/><line x1="15" y1="20.5" x2="15" y2="25.2" stroke="currentColor" stroke-width="2"/><line x1="10.2" y1="15" x2="4.8" y2="15" stroke="currentColor" stroke-width="2"/><circle cx="15" cy="3.5" r="1.6" fill="currentColor"/><circle cx="26.5" cy="15" r="1.6" fill="currentColor"/><circle cx="15" cy="26.5" r="1.6" fill="currentColor"/><circle cx="3.5" cy="15" r="1.6" fill="currentColor"/>'
    ],
    deco: [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 28 33",
      '<rect x="6" y="7" width="16" height="23" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M6 12c3.5 2.4 12.5 2.4 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10.5 4a5 5 0 0 1 7 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="14" cy="25.5" r="1.4" fill="currentColor"/>'
    ],
    "access-point": [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<circle cx="15" cy="15" r="11.5" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="15" cy="15" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15" cy="15" r="1.4" fill="currentColor"/>'
    ],
    wifi: [
      "translate(-8 -7.5) scale(1.5)",
      "0 0 30 28",
      '<path d="M4 11a16 16 0 0 1 22 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M7.8 15.5a10.5 10.5 0 0 1 14.4 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M11.6 19.8a5.2 5.2 0 0 1 6.8 0" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="15" cy="24" r="1.8" fill="currentColor"/>'
    ],
    "network-switch": [
      "translate(-9 -7) scale(1.5)",
      "0 0 34 30",
      '<rect x="2" y="9" width="30" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2.3"/><rect x="6" y="13" width="3" height="4" fill="currentColor"/><rect x="11" y="13" width="3" height="4" fill="currentColor"/><rect x="16" y="13" width="3" height="4" fill="currentColor"/><rect x="21" y="13" width="3" height="4" fill="currentColor"/><circle cx="28" cy="15" r="1.3" fill="currentColor"/>'
    ],
    gateway: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="6" width="24" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.3"/><line x1="11" y1="6" x2="11" y2="24" stroke="currentColor" stroke-width="1.8"/><line x1="19" y1="6" x2="19" y2="24" stroke="currentColor" stroke-width="1.8"/><circle cx="7" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.4" fill="currentColor"/><circle cx="23" cy="18" r="1.2" fill="currentColor"/>'
    ],
    door: [
      "translate(-6.5 -8.5) scale(1.5)",
      "0 0 26 34",
      '<rect class="door-frame" x="3" y="3" width="20" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><circle class="door-knob" cx="17" cy="17" r="2" fill="currentColor"/>'
    ],
    "sliding-door": [
      "translate(-4.5 -9.5) scale(1.5)",
      "0 0 18 38",
      '<rect x="2" y="2" width="14" height="34" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="2" y1="18" x2="16" y2="18" stroke="currentColor" stroke-width="2"/><line x1="8" y1="8" x2="8" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="24" x2="8" y2="28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    "double-door": [
      "translate(-9 -8.5) scale(1.5)",
      "0 0 36 34",
      '<rect x="2" y="3" width="32" height="28" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="18" y1="3" x2="18" y2="31" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="17" r="1.6" fill="currentColor"/><circle cx="22" cy="17" r="1.6" fill="currentColor"/>'
    ],
    window: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="4" width="24" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="15" y1="4" x2="15" y2="26" stroke="currentColor" stroke-width="2"/><line x1="3" y1="15" x2="27" y2="15" stroke="currentColor" stroke-width="2"/>'
    ],
    blinds: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="4" width="24" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/><line x1="3" y1="14" x2="27" y2="14" stroke="currentColor" stroke-width="2"/><line x1="3" y1="19" x2="27" y2="19" stroke="currentColor" stroke-width="2"/><line x1="22" y1="9" x2="22" y2="23" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    ],
    lock: [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 28 31",
      '<path d="M8 13V9a6 6 0 0 1 12 0v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="5" y="13" width="18" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="14" cy="20" r="1.8" fill="currentColor"/>'
    ],
    cast: [
      "translate(-8 -7) scale(1.5)",
      "0 0 32 28",
      '<path d="M2 18A6 6 0 0 1 8 24M2 13A11 11 0 0 1 13 24M2 22h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><rect x="2" y="4" width="28" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/>'
    ],
    tv: [
      "translate(-9 -7.5) scale(1.5)",
      "0 0 36 30",
      '<rect x="3" y="3" width="30" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.5"/><line x1="13" y1="27" x2="23" y2="27" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><line x1="18" y1="23" x2="18" y2="27" stroke="currentColor" stroke-width="2.5"/>'
    ],
    radio: [
      "translate(-8 -8) scale(1.5)",
      "0 0 32 30",
      '<rect x="2" y="10" width="28" height="18" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="7" y1="10" x2="22" y2="3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="10" cy="19" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="22" cy="16" r="2" fill="currentColor"/><line x1="19" y1="22" x2="25" y2="22" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    speaker: [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 26 32",
      '<rect x="4" y="2" width="18" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="13" cy="9" r="2.4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="13" cy="20" r="4.8" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="13" cy="20" r="1.4" fill="currentColor"/>'
    ],
    projector: [
      "translate(-9 -7.5) scale(1.5)",
      "0 0 34 29",
      '<rect x="2" y="7" width="30" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="22" cy="14.5" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="22" cy="14.5" r="1.4" fill="currentColor"/><line x1="6" y1="12" x2="12" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="17" x2="12" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    amplifier: [
      "translate(-9 -7) scale(1.5)",
      "0 0 34 28",
      '<rect x="2" y="6" width="30" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8" cy="14" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="26" cy="14" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="11" width="8" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>'
    ],
    soundbar: [
      "translate(-9 -6.5) scale(1.5)",
      "0 0 36 28",
      '<rect x="2" y="9" width="32" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="8" cy="14" r="1.5" fill="currentColor"/><line x1="13" y1="14" x2="23" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="14" r="1.5" fill="currentColor"/>'
    ],
    plex: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="3" width="24" height="24" rx="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><polygon points="10.5,7.5 21.5,15 10.5,22.5 14.8,15" fill="currentColor"/>'
    ],
    kodi: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<polygon points="15,2.5 27.5,15 15,27.5 2.5,15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><line x1="9" y1="9" x2="9" y2="21" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><line x1="9" y1="15" x2="17" y2="7.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="9" y1="15" x2="17" y2="22.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="18" y1="12" x2="22.5" y2="15" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><line x1="18" y1="18" x2="22.5" y2="15" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
    ],
    jellyfin: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 28",
      '<path d="M15 3.5C9.5 12.2 5.2 18.2 7 21.8c1.4 2.8 14.6 2.8 16 0 1.8-3.6-2.5-9.6-8-18.3z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M15 11.2c-2.6 4.2-4.4 7-3.4 8.5.7 1.1 6.1 1.1 6.8 0 1-1.5-.8-4.3-3.4-8.5z" fill="currentColor"/>'
    ],
    emby: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<polygon points="15,2.5 27.5,15 15,27.5 2.5,15" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><polygon points="12.2,10 21.2,15 12.2,20" fill="currentColor"/>'
    ],
    spotify: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M8.8 11.5c4-1.3 8.8-1.1 12.6.8M9.8 15.4c3.2-1 7.2-.9 10.3.6M10.8 19.2c2.5-.8 5.5-.6 7.9.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>'
    ],
    youtube: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="2.5" y="5.5" width="25" height="19" rx="5" fill="none" stroke="currentColor" stroke-width="2.3"/><polygon points="12.5,10.5 20.5,15 12.5,19.5" fill="currentColor"/>'
    ],
    netflix: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="3" width="24" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.5 21.5V8.5l11 13V8.5" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    "dstv-stream": [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="3" width="24" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9.5 8.5h4.5a6.5 6.5 0 0 1 0 13H9.5z" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="M21 12a4.5 4.5 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    f1tv: [
      "translate(-8 -8) scale(1.5)",
      "0 0 26 30",
      '<path d="M3 20l4.5-9.5H19M7.5 16h8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M22.5 10.5l-2 9.5M19.5 12l3-1.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    wec: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<ellipse cx="15" cy="15" rx="12" ry="9.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M7.5 11.5l2.5 7 3-5 3 5 2.5-7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.5 12h3.5m-3.5 3h3m-3.5 3h3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    "air-conditioner": [
      "translate(-9 -7.5) scale(1.5)",
      "0 0 34 30",
      '<rect x="2" y="4" width="30" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="6" y1="14" x2="28" y2="14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 21q2 3 0 6M17 21q2 3 0 6M25 21q2 3 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    refrigerator: [
      "translate(-7 -9) scale(1.5)",
      "0 0 28 34",
      '<rect x="5" y="2" width="18" height="30" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="5" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="2"/><line x1="9" y1="6" x2="9" y2="9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="9" y1="16" x2="9" y2="23" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    ],
    microwave: [
      "translate(-9 -7.5) scale(1.5)",
      "0 0 34 28",
      '<rect x="2" y="4" width="30" height="20" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="5.5" y="8" width="17" height="12" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/><line x1="26" y1="11" x2="26" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="26" cy="7.5" r="1" fill="currentColor"/>'
    ],
    oven: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 32",
      '<rect x="3" y="3" width="24" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="6" r="1.1" fill="currentColor"/><circle cx="15" cy="6" r="1.1" fill="currentColor"/><circle cx="21" cy="6" r="1.1" fill="currentColor"/><line x1="9" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="7" y="15" width="16" height="10" rx="1.2" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    "air-fryer": [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 28 32",
      '<rect x="5" y="3" width="18" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="14" cy="8.5" r="2.2" fill="none" stroke="currentColor" stroke-width="2"/><line x1="6" y1="15" x2="22" y2="15" stroke="currentColor" stroke-width="2"/><line x1="11" y1="19" x2="17" y2="19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
    ],
    plate: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<rect x="3" y="3" width="24" height="24" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="10" cy="10" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="20" r="2.3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    fan: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="15" cy="15" r="2.2" fill="currentColor"/><path d="M15 13c-3-4-2-8.5 1.5-8.5S20 9 15 13M17 15c4-3 8.5-2 8.5 1.5S21 20 17 15M15 17c3 4 2 8.5-1.5 8.5S10 21 15 17M13 15c-4 3-8.5 2-8.5-1.5S9 10 13 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'
    ],
    "air-cooler": [
      "translate(-7 -8.5) scale(1.5)",
      "0 0 28 32",
      '<rect x="4" y="2" width="20" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="4" y1="8" x2="24" y2="8" stroke="currentColor" stroke-width="2"/><line x1="8" y1="13" x2="20" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="17" x2="20" y2="17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="21" x2="20" y2="21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="8" y1="26" x2="20" y2="26" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    "washing-machine": [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 32",
      '<rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/><circle cx="21" cy="5.5" r="1.3" fill="currentColor"/><line x1="7" y1="5.5" x2="13" y2="5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="19" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11 19q4 3 8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    ],
    dishwasher: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 32",
      '<rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/><line x1="10" y1="5.5" x2="20" y2="5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="11" cy="19" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="19" cy="19" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/>'
    ],
    dryer: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 30 32",
      '<rect x="3" y="2" width="24" height="28" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="3" y1="9" x2="27" y2="9" stroke="currentColor" stroke-width="2"/><circle cx="21" cy="5.5" r="1.3" fill="currentColor"/><circle cx="15" cy="19" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 16c2 2 4 4 6 6M18 16c-2 2-4 4-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
    ],
    "water-heater": [
      "translate(-7 -9) scale(1.5)",
      "0 0 28 36",
      '<rect x="5" y="4" width="18" height="24" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="10" y1="28" x2="10" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="18" y1="28" x2="18" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M14 11c-2.5 3-3 5-3 6.5a3 3 0 0 0 6 0c0-1.5-.5-3.5-3-6.5z" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    heater: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 28",
      '<rect x="3" y="10" width="24" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="9" y1="10" x2="9" y2="26" stroke="currentColor" stroke-width="2"/><line x1="15" y1="10" x2="15" y2="26" stroke="currentColor" stroke-width="2"/><line x1="21" y1="10" x2="21" y2="26" stroke="currentColor" stroke-width="2"/><path d="M9 6q2-2 0-4M15 6q2-2 0-4M21 6q2-2 0-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    vacuum: [
      "translate(-8 -8) scale(1.5)",
      "0 0 30 30",
      '<circle cx="15" cy="15" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7 10a10 10 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15" cy="16" r="1" fill="currentColor"/>'
    ],
    "coffee-maker": [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 28 30",
      '<path d="M5 4h18v6H5zM7 10v16h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 15h8v6a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-6z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 16h2a2 2 0 0 1 0 4h-2" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    "pool-pump": [
      "translate(-8 -8) scale(1.5)",
      "0 0 34 28",
      '<rect x="4" y="10" width="13" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="22" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="22" cy="16" r="2" fill="currentColor"/><line x1="22" y1="6" x2="22" y2="10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><line x1="28" y1="16" x2="31" y2="16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'
    ],
    inverter: [
      "translate(-8 -8.5) scale(1.5)",
      "0 0 28 35",
      '<rect x="4" y="3" width="20" height="26" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="8" y="6.5" width="12" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/><polygon points="15,14 10.5,20 14,20 13,25 17.5,19 14,19" fill="currentColor"/><line x1="9" y1="29" x2="9" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><line x1="19" y1="29" x2="19" y2="32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    ]
  };

  // Extra button-only icons (including access/action helpers) that share the exact stroke aesthetic
  const BUTTON_ONLY_SPECS = {
    "garage-door": [
      "0 0 32 30",
      '<rect x="3" y="4" width="26" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="6" y1="10" x2="26" y2="10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="15" x2="26" y2="15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><line x1="6" y1="20" x2="26" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    ],
    gate: [
      "0 0 34 30",
      '<rect x="3" y="8" width="28" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="9" y1="8" x2="9" y2="22" stroke="currentColor" stroke-width="1.9"/><line x1="17" y1="8" x2="17" y2="22" stroke="currentColor" stroke-width="1.9"/><line x1="25" y1="8" x2="25" y2="22" stroke="currentColor" stroke-width="1.9"/><line x1="3" y1="15" x2="31" y2="15" stroke="currentColor" stroke-width="1.9"/>'
    ],
    "pedestrian-gate": [
      "0 0 28 32",
      '<rect x="5" y="4" width="18" height="24" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><line x1="11" y1="4" x2="11" y2="28" stroke="currentColor" stroke-width="1.8"/><line x1="17" y1="4" x2="17" y2="28" stroke="currentColor" stroke-width="1.8"/><line x1="5" y1="12" x2="23" y2="12" stroke="currentColor" stroke-width="1.8"/><line x1="5" y1="20" x2="23" y2="20" stroke="currentColor" stroke-width="1.8"/>'
    ],
    light: [
      "0 0 24 24",
      '<path d="M9 18h6M10 21h4M15.1 14c.9-.9 1.9-2.2 1.9-4a5 5 0 1 0-10 0c0 1.8 1 3.1 1.9 4 .5.5.8 1.2.9 2h4.4c.1-.8.4-1.5.9-2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    power: [
      "0 0 24 24",
      '<path d="M12 3v8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    ],
    swing: [
      "0 0 24 24",
      '<path d="M3 8c0 4 2 7 4 8M21 8c0 4-2 7-4 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 12c-1.5-1.5-1.5-4.5 0-6 1.5 1.5 1.5 4.5 0 6zM12 12c1.5-1.5 4.5-1.5 6 0-1.5 1.5-4.5 1.5-6 0zM12 12c1.5 1.5 1.5 4.5 0 6-1.5-1.5-1.5-4.5 0-6zM12 12c-1.5 1.5-4.5 1.5-6 0 1.5-1.5 4.5-1.5 6 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
    ],
    speed: [
      "0 0 24 24",
      '<path d="M4.5 18a9 9 0 1 1 15 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 14l4-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="14" r="1.2" fill="currentColor"/><path d="M12 6.5v1M6.5 9l.8.8M17.5 9l-.8.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    ],
    link: [
      "0 0 24 24",
      '<path d="M14 5h5v5M10 14L19 5M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    menu: [
      "0 0 24 24",
      '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8" fill="none" stroke="currentColor" stroke-width="2"/>'
    ],
    person: [
      "0 0 24 36",
      '<circle cx="12" cy="5" r="4" fill="currentColor"/><path d="M12 11v12m-8-7 8-5 8 5m-8 7-6 10m6-10 6 10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
    ],
    vehicle: [
      "0 0 30 32",
      '<path d="M3 22v-7l4-8h14l4 8v7H3zm0-7h22M7 22v4m14-4v4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="19" r="1.5" fill="currentColor"/><circle cx="22" cy="19" r="1.5" fill="currentColor"/>'
    ],
    pet: [
      "0 0 32 34",
      '<ellipse cx="14" cy="24" rx="9" ry="7" fill="currentColor"/><ellipse cx="5" cy="13" rx="3.5" ry="5" fill="currentColor"/><ellipse cx="12" cy="8" rx="3.5" ry="5" fill="currentColor"/><ellipse cx="20" cy="8" rx="3.5" ry="5" fill="currentColor"/><ellipse cx="26" cy="13" rx="3.5" ry="5" fill="currentColor"/>'
    ]
  };

  function resolveIconName(name) {
    const raw = String(name || "").trim().toLowerCase().replace(/^icon-/, "");
    return KIND_ALIASES[raw] || raw;
  }

  function renderDefs() {
    const iconGroups = Object.entries(ICON_SPECS)
      .map(([name, [transform, _vb, body]]) => `<g id="icon-${name}" transform="${transform}">${body}</g>`)
      .join("\n        ");

    const detectionGlyphs = `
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
        </g>`;

    return `<defs>\n        ${iconGroups}\n        ${detectionGlyphs}\n      </defs>`;
  }

  function renderButtonSvg(name, size = 20) {
    const resolved = resolveIconName(name);
    const spec = ICON_SPECS[resolved];
    if (spec) {
      return `<svg class="action-btn-svg" width="${size}" height="${size}" viewBox="${spec[1]}" aria-hidden="true">${spec[2]}</svg>`;
    }
    const extra = BUTTON_ONLY_SPECS[resolved] || BUTTON_ONLY_SPECS.power;
    return `<svg class="action-btn-svg" width="${size}" height="${size}" viewBox="${extra[0]}" aria-hidden="true">${extra[1]}</svg>`;
  }

  global.FLOORPLAN_ICONS = {
    KIND_ALIASES,
    ICON_SPECS,
    BUTTON_ONLY_SPECS,
    resolveIconName,
    renderDefs,
    renderButtonSvg
  };
})(typeof window !== "undefined" ? window : globalThis);
