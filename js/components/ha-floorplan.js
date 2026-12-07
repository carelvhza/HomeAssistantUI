/**
 * Scalable Floorplan Web Component: <ha-floorplan>
 *
 * Features:
 * - 17 dynamically bound rooms
 * - Cleaned layout: Removed all 4x3 dot icons everywhere
 * - 2 Chromecasts (Recroom & Living Room)
 * - 4 Computers (Recroom Desktop Right, Recroom Desktop Mid-Bottom, Dining Laptop Left, Main Bedroom Desktop)
 * - Garage Door at bottom of Garage (same width as Gate) with open/close rollup state
 * - South Gate with animated sliding grid opening to the left
 * - 3 Doors (Recroom South sliding, Recroom North, Living North)
 */
class HAFloorplan extends HTMLElement {
  constructor() {
    super();
  }

  connectedCallback() {
    this.render();
    this.bindEvents();
    this.attachStateListeners();

    this._onViewChange = (e) => {
      // View changed, but state replay is handled globally
    };
    window.addEventListener("view-changed", this._onViewChange);
  }

  disconnectedCallback() {
    window.removeEventListener("view-changed", this._onViewChange);
    this.detachStateListeners();
  }

  /**
   * Determine which view this floorplan belongs to
   */
  getParentView() {
    let parent = this.parentElement;
    while (parent) {
      if (parent.id === "view-main") {
        // All floorplans show in main and house views
        return "main";
      }
      parent = parent.parentElement;
    }
    return null;
  }

  /**
   * Check if this floorplan's view is currently active
   */
  isInActiveView() {
    const floorplanView = this.getParentView();
    if (!floorplanView) return false;

    const viewMain = document.getElementById("view-main");
    if (!viewMain) return false;

    if (floorplanView === "main") {
      return viewMain.classList.contains("view-main-active");
    } else if (floorplanView === "house") {
      return viewMain.classList.contains("view-house-active");
    } else if (floorplanView === "cameras") {
      return viewMain.classList.contains("view-cameras-active");
    }

    return false;
  }

  /**
   * Attach global state change event listeners (safe to call multiple times)
   */
  attachStateListeners() {
    if (window._globalStateListenersAttached) return;

    if (!window._stateCache) {
      window._stateCache = new Map();
    }

    const globalStateChangedHandler = (e) => {
      const entity_id = e.detail.entity_id;
      const stateObj = e.detail.new_state;

      window._stateCache.set(entity_id, stateObj);

      const viewMain = document.getElementById("view-main");
      const viewHouse = document.getElementById("view-house");

      const mainActive = viewMain && viewMain.style.display !== "none";
      const houseActive = viewHouse && viewHouse.style.display !== "none";

      if (mainActive) {
        const fp = viewMain.querySelector("ha-floorplan");
        if (fp) fp.handleStateChange(entity_id, stateObj);
      }

      if (houseActive) {
        const fp = viewHouse.querySelector("ha-floorplan");
        if (fp) fp.handleStateChange(entity_id, stateObj);
      }
    };

    const globalInitialStatesHandler = (e) => {
      for (const [entity_id, stateObj] of e.detail.states) {
        window._stateCache.set(entity_id, stateObj);
      }

      const viewMain = document.getElementById("view-main");
      const viewHouse = document.getElementById("view-house");

      const mainActive = viewMain && viewMain.style.display !== "none";
      const houseActive = viewHouse && viewHouse.style.display !== "none";

      for (const [entity_id, stateObj] of e.detail.states) {
        if (mainActive) {
          const fp = viewMain.querySelector("ha-floorplan");
          if (fp) fp.handleStateChange(entity_id, stateObj);
        }

        if (houseActive) {
          const fp = viewHouse.querySelector("ha-floorplan");
          if (fp) fp.handleStateChange(entity_id, stateObj);
        }
      }
    };

    window.addEventListener("ha-state-changed", globalStateChangedHandler);
    window.addEventListener("ha-initial-states", globalInitialStatesHandler);

    window.addEventListener("view-changed", (e) => {
      const viewEl = document.getElementById(`view-${e.detail.view}`);
      if (!viewEl) return;

      const fp = viewEl.querySelector("ha-floorplan");
      if (!fp) return;

      for (const [entity_id, stateObj] of window._stateCache) {
        fp.handleStateChange(entity_id, stateObj);
      }
    });

    window._globalStateListenersAttached = true;
  }

  /**
   * Detach state change event listeners
   */
  detachStateListeners() {
    window.removeEventListener("view-changed", this._onViewChange);
  }

  /**
   * Global state change handler - routes to active floorplan only
   */
  render() {
    this.innerHTML = // html
    `<svg class="floorplan-svg" viewBox="0 110 940 940" preserveAspectRatio="xMaxYMid meet">
        <defs>
          <!-- Device Icon: Desktop PC with Tower -->
          <g id="icon-desktop" transform="translate(-11 -7) scale(1.5)">
            <!-- Monitor Screen -->
            <rect x="2" y="2" width="28" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.5"/>
            <!-- Stand -->
            <line x1="16" y1="21" x2="16" y2="26" stroke="currentColor" stroke-width="2.5"/>
            <line x1="10" y1="26" x2="22" y2="26" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
            <!-- Desktop Tower -->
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

        <!-- ==================== ROOM DEFINITIONS (17 Rooms) ==================== -->

        <!-- 1. Main Bathroom (Aligned at y=97 with Work Room) -->
        <g class="room" id="room-main-bath" data-room="mainBathroom">
          <rect class="room-shape" x="692" y="97" width="146" height="102" rx="4" />
          <text class="room-temp-text" x="725" y="150">--.- °C</text>
        </g>

        <!-- 2. Main Bedroom (Top aligned at y=97 with Work Room) -->
        <g class="room" id="room-main-bed" data-room="mainBedroom">
          <rect class="room-shape" x="441" y="97" width="243" height="237" rx="5" />
          <text class="room-temp-text" x="585" y="145">--.- °C</text>

          <!-- Main Bedroom Desktop PC -->
          <g class="pc-item is-off" id="pc-mainbed" data-pc="mainBedPc" transform="translate(615, 260)" title="Main Bedroom PC">
            <use href="#icon-desktop" />
          </g>
        </g>

        <!-- 3. Work Room (Top at y=97) -->
        <g class="room" id="room-work" data-room="workRoom">
          <rect class="room-shape" x="292" y="97" width="141" height="175" rx="4" />
          <text class="room-temp-text" x="330" y="145">--.- °C</text>
        </g>

        <!-- 4. Small Bathroom -->
        <g class="room" id="room-small-bath" data-room="smallBathroom">
          <rect class="room-shape" x="232" y="186" width="52" height="86" rx="3" />
          <text class="room-temp-text small" x="236" y="235">--.-°</text>
        </g>

        <!-- 5. North Hallway (Sideways L-shape) -->
        <g class="room" id="room-north-hall" data-room="northHallway">
          <polygon class="room-shape" points="232,274 433,274 433,334 284,334 284,425 232,425" />
          <text class="room-temp-text" x="325" y="312">--.- °C</text>
        </g>

        <!-- Hallway Divider: The only white wall divider line -->
        <line x1="232" y1="425" x2="284" y2="425" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" />

        <!-- 6. Living Room (Top Left Column) -->
        <g class="room" id="room-living" data-room="livingRoom">
          <rect class="room-shape" x="66" y="237" width="157" height="185" rx="4" />
          <text class="room-temp-text" x="135" y="275">--.- °C</text>

          <!-- Living Room Chromecast -->
          <g class="cast-item is-off" id="cast-living" data-cast="livingRoom" transform="translate(125, 380)" title="Living Room Chromecast">
            <use href="#icon-cast" />
          </g>

          <!-- Living Room North Door Indicator -->
          <g class="door-item" id="door-living-north" data-door="livingNorth" transform="translate(180, 190)">
            <use href="#icon-door" />
          </g>
        </g>

        <!-- 7. Bathroom (Middle Left Column) -->
        <g class="room" id="room-bath" data-room="bathroom">
          <rect class="room-shape" x="66" y="430" width="157" height="108" rx="4" />
          <text class="room-temp-text" x="135" y="475">--.- °C</text>
        </g>

        <!-- 8. Bedroom (Lower Left Column) -->
        <g class="room" id="room-bed" data-room="bedroom">
          <rect class="room-shape" x="66" y="546" width="157" height="178" rx="4" />
          <text class="room-temp-text" x="135" y="585">--.- °C</text>
        </g>

        <!-- 9. Recroom (Bottom Left Large Room) -->
        <g class="room" id="room-rec" data-room="recroom">
          <rect class="room-shape" x="16" y="733" width="338" height="258" rx="5" />
          <text class="room-temp-text" x="240" y="780">--.- °C</text>

          <!-- Recroom Top-Left Normal Door (against left wall with padding) -->
          <g class="door-item" id="door-rec-north" data-door="recroomNorth" transform="translate(24, 755)" title="Recroom Top-Left Door">
            <use href="#icon-door" />
          </g>

          <!-- Recroom Bottom-Left Sliding Door (against left wall with padding, ~20% from bottom) -->
          <g class="door-item sliding" id="door-rec-south" data-door="recroomSouth" transform="translate(24, 920)" title="Recroom Sliding Door">
            <use href="#icon-sliding-door" />
          </g>

          <!-- Recroom Chromecast -->
          <g class="cast-item is-off" id="cast-recroom" data-cast="recroom" transform="translate(145, 750)" title="Recroom Chromecast">
            <use href="#icon-cast" />
          </g>

          <!-- Recroom PC Right (Desktop Icon) -->
          <g class="pc-item is-off" id="pc-rec-right" data-pc="recroomPcRight" transform="translate(285, 850)" title="Recroom PC (Right)">
            <use href="#icon-desktop" />
          </g>

          <!-- Recroom PC Mid-Bottom (Desktop Icon) -->
          <g class="pc-item is-off" id="pc-rec-mid" data-pc="recroomPcMid" transform="translate(145, 930)" title="Recroom PC (Middle)">
            <use href="#icon-desktop" />
          </g>
        </g>

        <!-- 10. South Hallway (L-shape) -->
        <g class="room" id="room-south-hall" data-room="southHallway">
          <polygon class="room-shape" points="232,425 284,425 284,660 362,660 362,733 232,733" />
          <text class="room-temp-text" x="238" y="540">--.- °C</text>

          <!-- South Hallway Door (above temperature label against right wall) -->
          <g class="door-item" id="door-hallway" data-door="hallwayDoor" transform="translate(250, 460)" title="Hallway Door">
            <use href="#icon-door" />
          </g>
        </g>

        <!-- 11. Dining Room -->
        <g class="room" id="room-dining" data-room="diningRoom">
          <rect class="room-shape" x="362" y="660" width="164" height="190" rx="4" />
          <text class="room-temp-text" x="430" y="700">--.- °C</text>

          <!-- Dining Room Laptop (Left) -->
          <g class="pc-item is-off" id="pc-dining-laptop" data-pc="diningLaptop" transform="translate(380, 800)" title="Dining Room Laptop">
            <use href="#icon-laptop" />
          </g>
        </g>

        <!-- 12. Spare Room -->
        <g class="room" id="room-spare" data-room="spareRoom">
          <rect class="room-shape" x="362" y="855" width="164" height="136" rx="4" />
          <text class="room-temp-text" x="430" y="895">--.- °C</text>

          <!-- Spare Room Door (bottom right of right wall) -->
          <g class="door-item" id="door-spareroom" data-door="spareroomDoor" transform="translate(490, 944)" title="Spare Room Door">
            <use href="#icon-door" />
          </g>
        </g>

        <!-- 13. Washroom -->
        <g class="room" id="room-wash" data-room="washroom">
          <rect class="room-shape" x="595" y="504" width="179" height="150" rx="4" />
          <text class="room-temp-text" x="660" y="550">--.- °C</text>
        </g>

        <!-- 14. Kitchen -->
        <g class="room" id="room-kitchen" data-room="kitchen">
          <rect class="room-shape" x="533" y="662" width="241" height="175" rx="4" />
          <text class="room-temp-text" x="680" y="705">--.- °C</text>

          <!-- Kitchen Door (top left against top wall) -->
          <g class="door-item" id="door-kitchen" data-door="kitchenDoor" transform="translate(545, 672)" title="Kitchen Door">
            <use href="#icon-door" />
          </g>
        </g>

        <!-- 15. Out Room -->
        <g class="room" id="room-out" data-room="outRoom">
          <title>Out Room</title>
          <rect class="room-shape" x="783" y="325" width="149" height="57" rx="4" />
          <text class="room-temp-text" x="835" y="361">--.- °C</text>
        </g>

        <!-- 16. Workshop Room -->
        <g class="room" id="room-workshop" data-room="workshop">
          <rect class="room-shape" x="783" y="386" width="149" height="114" rx="4" />
          <text class="room-temp-text" x="835" y="431">--.- °C</text>

          <!-- Workshop/Storeroom Door (bottom left against left wall) -->
          <g class="door-item" id="door-workshop" data-door="workshopDoor" transform="translate(791, 450)" title="Workshop/Storeroom Door">
            <use href="#icon-door" />
          </g>
        </g>

        <!-- 17. Garage (Bottom Right) -->
        <g class="room" id="room-garage" data-room="garage">
          <rect class="room-shape" x="783" y="504" width="149" height="334" rx="4" />
          <text class="room-temp-text" x="835" y="550">--.- °C</text>

          <!-- Garage Door (At bottom of Garage room, same width as South Gate) -->
          <g class="access-item garage-door-widget" id="garage-door" data-access="garageDoor" transform="translate(795, 792)" title="Garage Door">
            <rect x="0" y="0" width="125" height="38" rx="4" class="garage-door-box" />
            <!-- Slats -->
            <line class="garage-slat" x1="6" y1="10" x2="119" y2="10" stroke="currentColor" stroke-width="2"/>
            <line class="garage-slat" x1="6" y1="19" x2="119" y2="19" stroke="currentColor" stroke-width="2"/>
            <line class="garage-slat" x1="6" y1="28" x2="119" y2="28" stroke="currentColor" stroke-width="2"/>
            <text class="access-label" x="62" y="-5" text-anchor="middle">GARAGE DOOR</text>
          </g>
        </g>

        <!-- South Gate (South of Garage - Slides Open to Left) -->
        <g class="access-item gate-south" id="south-gate" data-access="southGate" transform="translate(795, 870)" title="South Gate">
          <!-- Gate Opening Outer Track -->
          <rect x="0" y="0" width="125" height="42" rx="4" class="gate-track" />

          <!-- Sliding Gate Palisade Grid (Slides left when open) -->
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

          <text class="access-label" x="62" y="-5" text-anchor="middle">GATE</text>
        </g>

        <g class="detection-item" id="detection-person" transform="translate(800, 920)" role="img" aria-label="Person detected">
          <title>Person</title>
          <use href="#glyph-person" />
        </g>
        <g class="detection-item" id="detection-vehicle" transform="translate(835, 920)" role="img" aria-label="Vehicle detected">
          <title>Vehicle</title>
          <use href="#glyph-vehicle" />
        </g>
        <g class="detection-item" id="detection-pet" transform="translate(880, 920)" role="img" aria-label="Pet detected">
          <title>Pet</title>
          <use href="#glyph-pet" />
        </g>

        <!-- Small Gate (West of Recroom): half-size gate, no open/close sensor yet (defaults to closed) -->
        <text class="access-label small-gate-label" x="602" y="864" text-anchor="middle">SMALL GATE</text>
        <g transform="translate(560, 870)">
          <g class="access-item gate-south" id="small-gate" data-access="smallGate" transform="scale(0.7)" title="Small Gate">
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
          </g>
        </g>
        <g class="detection-item" id="small-gate-detection-person" transform="translate(550, 905)" role="img" aria-label="Person detected">
          <title>Person</title>
          <use href="#glyph-person" />
        </g>
        <g class="detection-item" id="small-gate-detection-vehicle" transform="translate(585, 905)" role="img" aria-label="Vehicle detected">
          <title>Vehicle</title>
          <use href="#glyph-vehicle" />
        </g>
        <g class="detection-item" id="small-gate-detection-pet" transform="translate(630, 905)" role="img" aria-label="Pet detected">
          <title>Pet</title>
          <use href="#glyph-pet" />
        </g>
      </svg>
    `;
  }

  bindEvents() {
    this.querySelectorAll(".room").forEach((roomEl) => {
      roomEl.addEventListener("click", () => {
        const roomKey = roomEl.dataset.room;
        this.toggleRoomLight(roomKey, roomEl);
      });
    });
  }

  /**
   * Central handler for all state changes - called from active floorplan
   */
  handleStateChange(entity_id, stateObj) {
    const handlers = this.getHandlers();
    handlers.handleRoomState(entity_id, stateObj);
    handlers.handleDoorState(entity_id, stateObj);
    handlers.handleCastState(entity_id, stateObj);
    handlers.handlePcState(entity_id, stateObj);
    handlers.handleAccessState(entity_id, stateObj);
    handlers.handleDetectionState(entity_id, stateObj);
  }

  /**
   * Store handlers as instance method for reuse
   */
  getHandlers() {
    if (!this._handlers) {
      this._handlers = this.createHandlers();
    }
    return this._handlers;
  }

  createHandlers() {
    const roomKeyToElId = {
      mainBedroom: "room-main-bed",
      mainBathroom: "room-main-bath",
      workRoom: "room-work",
      smallBathroom: "room-small-bath",
      northHallway: "room-north-hall",
      livingRoom: "room-living",
      bathroom: "room-bath",
      bedroom: "room-bed",
      recroom: "room-rec",
      southHallway: "room-south-hall",
      diningRoom: "room-dining",
      spareRoom: "room-spare",
      washroom: "room-wash",
      kitchen: "room-kitchen",
      garage: "room-garage",
      workshop: "room-workshop",
      outRoom: "room-out"
    };

    const doorKeyToElId = {
      recroomSouth: "door-rec-south",
      recroomNorth: "door-rec-north",
      livingNorth: "door-living-north",
      kitchenDoor: "door-kitchen",
      workshopDoor: "door-workshop",
      spareroomDoor: "door-spareroom",
      hallwayDoor: "door-hallway"
    };

    const castKeyToElId = {
      recroom: "cast-recroom",
      livingRoom: "cast-living"
    };

    const pcKeyToElId = {
      recroomPcRight: "pc-rec-right",
      recroomPcMid: "pc-rec-mid",
      diningLaptop: "pc-dining-laptop",
      mainBedPc: "pc-mainbed"
    };

    const accessKeyToElId = {
      garageDoor: "garage-door",
      southGate: "south-gate",
      smallGate: "small-gate"
    };

    const detectionTimers = new Map();
    const motionTimeoutTimers = new Map();

    return {
      handleRoomState: (entity_id, stateObj) => {
        if (!window.CONFIG.rooms) return;
        for (const [roomKey, rConf] of Object.entries(window.CONFIG.rooms)) {
          const elId = roomKeyToElId[roomKey];
          if (!elId) continue;
          const roomEl = this.querySelector(`#${elId}`);
          if (!roomEl) continue;

          // Motion
          if (rConf.motionEntity && rConf.motionEntity === entity_id) {
            const timeoutKey = `motion-${roomKey}`;

            if (stateObj.state === "on") {
              roomEl.classList.add("has-motion");
              clearTimeout(motionTimeoutTimers.get(timeoutKey));
              motionTimeoutTimers.delete(timeoutKey);
            } else {
              const timeoutId = setTimeout(() => {
                roomEl.classList.remove("has-motion");
                motionTimeoutTimers.delete(timeoutKey);
              }, 25000);

              motionTimeoutTimers.set(timeoutKey, timeoutId);
            }
          }

          // Light
          if (rConf.lightEntity && rConf.lightEntity === entity_id) {
            if (stateObj.state === "on") {
              roomEl.classList.add("is-lit");
            } else {
              roomEl.classList.remove("is-lit");
            }
          }

          if (rConf.tempEntity && rConf.tempEntity === entity_id) {
            const textEl = roomEl.querySelector(".room-temp-text");
            if (textEl) {
              const raw = stateObj.state;
              const num = parseFloat(raw);
              if (!isNaN(num)) {
                textEl.textContent = `${num.toFixed(1)} °C`;
              } else {
                textEl.textContent = `${raw} °C`;
              }
            }
          }
        }
      },

      handleDoorState: (entity_id, stateObj) => {
        if (!window.CONFIG.doors) return;
        for (const [key, ent] of Object.entries(window.CONFIG.doors)) {
          if (ent === entity_id) {
            const el = this.querySelector(`#${doorKeyToElId[key]}`);
            if (el) {
              const isOpen = stateObj.state === "on" || stateObj.state === "open";
              el.classList.toggle("is-open", isOpen);
            }
          }
        }
      },

      handleCastState: (entity_id, stateObj) => {
        if (!window.CONFIG.chromecasts) return;
        for (const [key, ent] of Object.entries(window.CONFIG.chromecasts)) {
          if (ent === entity_id) {
            const el = this.querySelector(`#${castKeyToElId[key]}`);
            if (el) {
              console.log('Cast state changed:', entity_id, stateObj.state);
              const isActive = stateObj.state
              &&
              (stateObj.state.toLowerCase() === "playing"
                || stateObj.state.toLowerCase() === "paused"
              );
              el.classList.toggle("is-on", isActive);
            }
          }
        }
      },

      handlePcState: (entity_id, stateObj) => {
        if (!window.CONFIG.computers) return;
        for (const [key, ent] of Object.entries(window.CONFIG.computers)) {
          if (ent === entity_id) {
            const el = this.querySelector(`#${pcKeyToElId[key]}`);
            if (el) {
              const isActive = stateObj.state && stateObj.state.toLowerCase() === "on";
              el.classList.toggle("is-on", isActive);
            }
          }
        }
      },

      handleAccessState: (entity_id, stateObj) => {
        if (!window.CONFIG.access) return;
        for (const [key, ent] of Object.entries(window.CONFIG.access)) {
          if (ent === entity_id) {
            const el = this.querySelector(`#${accessKeyToElId[key]}`);
            if (el) {
              const isOpen = stateObj.state === "on" || stateObj.state === "open";
              el.classList.toggle("is-open", isOpen);
            }
          }
        }
      },

      handleDetectionState: (entity_id, stateObj) => {
        if (!window.CONFIG.detection) return;
        for (const [key, ent] of Object.entries(window.CONFIG.detection)) {
          if (ent === entity_id) {
            const detectionType = key.split("_")[0];
            const el = this.querySelector(`#detection-${detectionType}`);
            if (el && stateObj.state === "on") {
              el.classList.add("is-visible");
              const timerKey = `detection-${detectionType}`;
              if (detectionTimers.has(timerKey)) {
                clearTimeout(detectionTimers.get(timerKey));
              }
              detectionTimers.set(timerKey, setTimeout(() => {
                el.classList.remove("is-visible", "is-faded");
                detectionTimers.delete(timerKey);
              }, 60000));
            }
          }
        }
      }
    };
  }

  toggleRoomLight(roomKey, roomEl) {
    const rConf = window.CONFIG.rooms?.[roomKey];
    if (rConf?.lightEntity) {
      window.ha.callService("light", "toggle", { entity_id: rConf.lightEntity });
    } else {
      roomEl.classList.toggle("is-lit");
    }
  }
}

customElements.define("ha-floorplan", HAFloorplan);

// Upgrade existing ha-floorplan elements that were in DOM before script loaded
if (typeof document !== "undefined") {
  document.querySelectorAll("ha-floorplan").forEach((el) => {
    if (!el.__proto__.hasOwnProperty("connectedCallback")) {
      if (el.connectedCallback) {
        el.connectedCallback();
      }
    }
  });
}
