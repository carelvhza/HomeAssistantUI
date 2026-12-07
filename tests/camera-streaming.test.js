const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const cameraSource = fs.readFileSync(path.join(root, "js/components/ha-camera.js"), "utf8");
const connectionSource = fs.readFileSync(path.join(root, "js/ha-connection.js"), "utf8");
const appSource = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
const mainCss = fs.readFileSync(path.join(root, "css/main.css"), "utf8");
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");

function createCameraHarness(initialView = "main") {
  const windowListeners = new Map();
  const docListeners = new Map();
  const timers = new Map();
  let nextTimer = 1;
  let now = 0;

  const viewMain = {
    id: "view-main",
    classes: new Set([`view-${initialView}-active`]),
    classList: {
      contains: (c) => viewMain.classes.has(c),
      add: (c) => viewMain.classes.add(c),
      remove: (...cs) => cs.forEach((c) => viewMain.classes.delete(c))
    }
  };

  function makeEl(selectorMap = {}) {
    return {
      dataset: {},
      style: {},
      textContent: "",
      srcObject: null,
      _attrs: {},
      listeners: {},
      addEventListener(type, fn) { this.listeners[type] = fn; },
      removeEventListener(type, fn) { if (this.listeners[type] === fn) delete this.listeners[type]; },
      setAttribute(k, v) { this._attrs[k] = String(v); },
      getAttribute(k) { return this._attrs[k] ?? null; },
      play() { return Promise.resolve(); },
      pause() {},
      remove() {},
      querySelector(sel) { return selectorMap[sel] || makeEl(); }
    };
  }

  class HTMLElement {
    constructor() {
      this._attrs = {};
      this.isConnected = true;
      this._ancestors = new Set();
      this.cardElMock = makeEl();
      this.imgElMock = makeEl();
      this.videoElMock = makeEl();
      this.statusElMock = makeEl();
      this.statusTextElMock = makeEl();
      this.elements = {
        ".camera-card": this.cardElMock,
        ".camera-img": this.imgElMock,
        ".camera-video": this.videoElMock,
        ".camera-live-indicator": this.statusElMock,
        ".camera-status-text": this.statusTextElMock
      };
    }
    setAttribute(k, v) { this._attrs[k] = String(v); }
    getAttribute(k) { return this._attrs[k] ?? null; }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k); }
    closest(selector) {
      return selector.split(",").some((s) => this._ancestors.has(s.trim())) ? {} : null;
    }
    querySelector(sel) { return this.elements[sel] || null; }
  }

  const peers = [];
  class MockRTCPeerConnection {
    constructor() {
      this.iceConnectionState = "new";
      this.connectionState = "new";
      this.localDescription = { sdp: "mock-offer-sdp" };
      this.closed = false;
      peers.push(this);
    }
    createDataChannel() {}
    addTransceiver() {}
    async createOffer() { return { type: "offer", sdp: "mock-offer-sdp" }; }
    async setLocalDescription(d) { this.localDescription = d; }
    async setRemoteDescription() {}
    async addIceCandidate() {}
    close() { this.closed = true; this.connectionState = "closed"; }
  }

  class MockMediaStream {
    constructor() { this.tracks = []; }
    addTrack(t) { this.tracks.push(t); }
    getTracks() { return this.tracks; }
  }

  const wsCalls = [];
  const fetchCalls = [];
  const revokedUrls = [];
  const subscriptions = [];
  let blobSeq = 0;

  const window = {
    location: { origin: "http://192.168.8.118:8123" },
    CONFIG: {
      useMock: false,
      haUrl: "http://192.168.8.118:8123",
      haToken: "test-token",
      cameras: [
        { name: "Driveway", entity: "camera.driveway", mockImage: "" },
        { name: "Small Gate", entity: "camera.small_gate", mockImage: "" },
        { name: "Front Gate", entity: "camera.front_gate", mockImage: "" },
        { name: "Front Yard", entity: "camera.front_yard", mockImage: "" },
        { name: "East Side", entity: "camera.east_side", mockImage: "" },
        { name: "West Side", entity: "camera.west_side", mockImage: "" }
      ]
    },
    ha: {
      connected: true,
      getState: () => null,
      callWS: async (payload) => {
        wsCalls.push(payload);
        if (payload.type === "camera/webrtc/get_client_config") {
          return { configuration: { iceServers: [] } };
        }
        return {};
      },
      subscribeMessage: async (payload, onEvent) => {
        const sub = { payload, onEvent, unsubscribed: false };
        subscriptions.push(sub);
        return () => { sub.unsubscribed = true; };
      }
    },
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      windowListeners.get(type)?.delete(fn);
    }
  };

  class MockAbortController {
    constructor() { this.signal = { aborted: false }; }
    abort() { this.signal.aborted = true; }
  }

  const fetch = async (url, options) => {
    fetchCalls.push({ url, options });
    return {
      ok: true,
      status: 200,
      blob: async () => ({ size: 10 })
    };
  };

  const URLMock = class extends URL {};
  URLMock.createObjectURL = () => `blob:snap-${++blobSeq}`;
  URLMock.revokeObjectURL = (u) => revokedUrls.push(u);

  const document = {
    hidden: false,
    body: { appendChild() {} },
    getElementById: (id) => (id === "view-main" ? viewMain : null),
    createElement: () => makeEl(),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    }
  };

  let HACamera;
  vm.runInNewContext(cameraSource, {
    HTMLElement,
    window,
    document,
    navigator: {},
    RTCPeerConnection: MockRTCPeerConnection,
    MediaStream: MockMediaStream,
    customElements: { define: (_n, cls) => { HACamera = cls; } },
    setTimeout: (cb, ms) => {
      const id = nextTimer++;
      timers.set(id, { cb, due: now + ms });
      return id;
    },
    clearTimeout: (id) => timers.delete(id),
    Date: { now: () => now },
    fetch,
    AbortController: MockAbortController,
    URL: URLMock,
    console
  });

  const flushMicrotasks = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
  };

  const advance = async (ms) => {
    now += ms;
    while (true) {
      const dueEntries = [...timers.entries()].filter(([, t]) => t.due <= now).sort((a, b) => a[1].due - b[1].due);
      if (dueEntries.length === 0) break;
      const [id, timer] = dueEntries[0];
      timers.delete(id);
      timer.cb();
      await flushMicrotasks();
    }
  };

  const switchView = (view) => {
    viewMain.classList.remove("view-main-active", "view-house-active", "view-cameras-active");
    viewMain.classList.add(`view-${view}-active`);
    for (const fn of windowListeners.get("view-changed") || []) {
      fn({ detail: { view } });
    }
  };

  const emitWindow = (eventName) => {
    for (const fn of windowListeners.get(eventName) || []) fn({});
  };

  const mountCamera = (index, attrs = {}, ancestor = ".sidebar-section") => {
    const cam = new HACamera();
    cam.setAttribute("camera-index", String(index));
    for (const [k, v] of Object.entries(attrs)) cam.setAttribute(k, v);
    cam._ancestors.add(ancestor);
    cam.connectedCallback();
    return cam;
  };

  return {
    window,
    document,
    peers,
    wsCalls,
    fetchCalls,
    revokedUrls,
    subscriptions,
    timers,
    mountCamera,
    switchView,
    emitWindow,
    advance,
    flushMicrotasks
  };
}

test("index.html mounts exactly 6 camera elements with 2 WebRTC and 4 snapshot modes", () => {
  const tags = indexHtml.match(/<ha-camera\b[^>]*>/g) || [];
  assert.equal(tags.length, 6);
  assert.equal(indexHtml.includes("cameras-view-layout"), false);
  assert.equal(tags.filter((t) => t.includes('mode="snapshot"')).length, 4);
  assert.equal(mainCss.includes(".dashboard-main.view-cameras-active"), true);
  assert.equal(mainCss.includes(".view-cameras-active .dashboard-main"), false);
});

test("house view starts zero camera streams or snapshots on ha-connected", async () => {
  const h = createCameraHarness("house");
  h.mountCamera(0, {}, ".sidebar-section");
  h.mountCamera(2, { small: "", mode: "snapshot" }, ".view-section-main-and-cameras");
  h.emitWindow("ha-connected");
  await h.advance(2000);
  assert.equal(h.wsCalls.length, 0);
  assert.equal(h.peers.length, 0);
});

test("snapshot cameras poll /api/camera_proxy every ~1s, stop on house view, and resume on cameras view", async () => {
  const h = createCameraHarness("main");
  const cam2 = h.mountCamera(2, { small: "", mode: "snapshot" }, ".view-section-main-and-cameras");
  const cam3 = h.mountCamera(3, { small: "", mode: "snapshot" }, ".view-section-main-and-cameras");

  // Stagger offsets: cam2 at 500ms, cam3 at 750ms
  await h.advance(499);
  assert.equal(h.fetchCalls.length, 0);
  await h.advance(1);
  assert.equal(h.fetchCalls.length, 1);
  assert(h.fetchCalls[0].url.includes("/api/camera_proxy/camera.front_gate?t="));
  assert.equal(h.fetchCalls[0].options.headers.Authorization, "Bearer test-token");
  assert.equal(cam2.imgElMock.src, "blob:snap-1");
  assert.equal(cam2.statusTextElMock.textContent, "1S");

  await h.advance(250);
  assert.equal(h.fetchCalls.length, 2);
  assert(h.fetchCalls[1].url.includes("/api/camera_proxy/camera.front_yard?t="));
  assert.equal(cam3.imgElMock.src, "blob:snap-2");

  // Switching to house stops polling completely
  const countBeforeHouse = h.fetchCalls.length;
  h.switchView("house");
  await h.advance(5000);
  assert.equal(h.fetchCalls.length, countBeforeHouse);

  // Switching to cameras view resumes polling
  h.switchView("cameras");
  await h.advance(1000);
  assert(h.fetchCalls.length > countBeforeHouse);
});

test("app.js applies view-main-active on initial startup when no view is saved", () => {
  const classes = new Set();
  const viewMain = {
    id: "view-main",
    classList: {
      add: (c) => classes.add(c),
      remove: (...cs) => cs.forEach((c) => classes.delete(c)),
      contains: (c) => classes.has(c)
    }
  };
  const window = {
    ha: { init() {} },
    addEventListener() {},
    dispatchEvent() {}
  };
  const document = {
    readyState: "complete",
    addEventListener() {},
    getElementById: (id) => (id === "view-main" ? viewMain : null)
  };
  vm.runInNewContext(appSource, {
    window,
    document,
    localStorage: { getItem: () => null, setItem() {} },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    setTimeout: () => 1,
    console
  });
  assert.equal(classes.has("view-main-active"), true);
});

test("WebRTC retries after signaling error and ICE failure (generation bug fixed)", async () => {
  const h = createCameraHarness("main");
  const cam0 = h.mountCamera(0, {}, ".sidebar-section");
  await h.flushMicrotasks();

  assert.equal(h.peers.length, 1);
  assert.equal(h.subscriptions.length, 1);

  // Simulate HA rejecting the offer
  await h.subscriptions[0].onEvent({ type: "error", message: "Stream unavailable" });
  await h.flushMicrotasks();

  assert.equal(h.peers[0].closed, true);
  assert.equal(h.subscriptions[0].unsubscribed, true);
  assert.equal(cam0.statusTextElMock.textContent, "RETRY 1/5");

  // Wait 1s backoff — retry #1 must fire and create a second PeerConnection
  await h.advance(1000);
  assert.equal(h.peers.length, 2);
});

test("WebRTC connection queue serializes setup until track/connection settles", async () => {
  const h = createCameraHarness("main");
  h.mountCamera(0, {}, ".sidebar-section");
  h.mountCamera(1, {}, ".sidebar-section");
  await h.flushMicrotasks();

  // Because _maxConcurrentConnections defaults to 1 without deviceMemory, only cam0 starts first
  assert.equal(h.peers.length, 1);

  // Once cam0 receives a track, cam1 starts
  const track = { onended: null, stop() {} };
  h.peers[0].ontrack({ track });
  await h.flushMicrotasks();
  assert.equal(h.peers.length, 2);
});

test("HAConnection handles pong and rejects pending requests on disconnect", async () => {
  const sent = [];
  let wsInstance;
  class MockWebSocket {
    constructor(url) {
      this.url = url;
      this.readyState = 1; // OPEN
      wsInstance = this;
    }
    send(data) { sent.push(JSON.parse(data)); }
    close() { this.readyState = 3; this.onclose?.(); }
  }
  MockWebSocket.OPEN = 1;

  const window = {
    CONFIG: { useMock: false, haUrl: "http://127.0.0.1:8123", haToken: "tok" },
    dispatchEvent() {}
  };

  vm.runInNewContext(connectionSource, {
    WebSocket: MockWebSocket,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } },
    window,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
    console
  });

  window.ha.init();
  wsInstance.onmessage({ data: JSON.stringify({ type: "auth_ok" }) });

  const pingPromise = window.ha.callWS({ type: "ping" });
  const pingId = sent.find((m) => m.type === "ping").id;
  wsInstance.onmessage({ data: JSON.stringify({ id: pingId, type: "pong" }) });
  const pongRes = await pingPromise;
  assert.equal(pongRes.type, "pong");

  const pendingCall = window.ha.callWS({ type: "camera_thumbnail", entity_id: "camera.test" });
  wsInstance.close();
  await assert.rejects(pendingCall, /Disconnected/);
  await assert.rejects(window.ha.callWS({ type: "ping" }), /not open/);
});

test("camera modal fullscreen locks landscape for wide feeds, falls back to CSS rotation in portrait, and unlocks on exit", async () => {
  const orientationCalls = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const bodyChildren = [];

  function makeModalPart() {
    const classes = new Set();
    const partListeners = new Map();
    return {
      dataset: {},
      style: {},
      textContent: "",
      srcObject: null,
      videoWidth: 1920,
      videoHeight: 1080,
      naturalWidth: 0,
      naturalHeight: 0,
      classList: {
        add: (...c) => c.forEach((n) => classes.add(n)),
        remove: (...c) => c.forEach((n) => classes.delete(n)),
        toggle: (c, force) => (force ? classes.add(c) : classes.delete(c)),
        contains: (c) => classes.has(c)
      },
      addEventListener: (t, fn) => partListeners.set(t, fn),
      removeEventListener: (t, fn) => { if (partListeners.get(t) === fn) partListeners.delete(t); },
      click: (ev = { stopPropagation() {} }) => partListeners.get("click")?.(ev),
      play: async () => {},
      pause: () => {},
      requestFullscreen: async () => {
        document.fullscreenElement = containerEl;
      }
    };
  }

  const videoEl = makeModalPart();
  const imgEl = makeModalPart();
  const statusEl = makeModalPart();
  const statusTextEl = makeModalPart();
  const closeBtn = makeModalPart();
  const fsBtn = makeModalPart();
  const containerEl = makeModalPart();

  const modalParts = {
    ".camera-modal-video": videoEl,
    ".camera-modal-img": imgEl,
    ".camera-modal-status": statusEl,
    ".camera-modal-status-text": statusTextEl,
    ".camera-modal-close": closeBtn,
    ".camera-modal-fullscreen": fsBtn,
    ".camera-modal-video-container": containerEl
  };

  class HTMLElement {
    constructor() { this._attrs = {}; this.isConnected = false; }
    setAttribute(k, v) { this._attrs[k] = String(v); }
    getAttribute(k) { return this._attrs[k] ?? null; }
    hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k); }
    closest() { return null; }
    querySelector() { return makeModalPart(); }
  }

  const document = {
    fullscreenElement: null,
    exitFullscreen: async () => { document.fullscreenElement = null; },
    body: { appendChild: (n) => bodyChildren.push(n) },
    createElement: () => {
      const mListeners = new Map();
      return {
        className: "",
        innerHTML: "",
        addEventListener: (t, fn) => mListeners.set(t, fn),
        querySelector: (sel) => modalParts[sel] || makeModalPart(),
        remove: () => { bodyChildren.length = 0; }
      };
    },
    addEventListener: (t, fn) => {
      if (!docListeners.has(t)) docListeners.set(t, new Set());
      docListeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => docListeners.get(t)?.delete(fn)
  };

  let HACamera;
  const window = {
    innerWidth: 390,
    innerHeight: 844,
    CONFIG: { useMock: true, cameras: [{ name: "Driveway", entity: "camera.driveway", mockImage: "a.svg" }] },
    screen: {
      orientation: {
        lock: async (mode) => orientationCalls.push(`lock:${mode}`),
        unlock: () => orientationCalls.push("unlock")
      }
    },
    addEventListener: (t, fn) => {
      if (!winListeners.has(t)) winListeners.set(t, new Set());
      winListeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => winListeners.get(t)?.delete(fn)
  };

  vm.runInNewContext(cameraSource, {
    HTMLElement,
    window,
    document,
    customElements: { define: (_n, cls) => { HACamera = cls; } },
    navigator: {},
    console
  });

  const cam = new HACamera();
  cam.cameraName = "Driveway";
  cam.mockImage = "a.svg";
  cam.openModal();

  await fsBtn.click({ stopPropagation() {} });
  assert(orientationCalls.includes("lock:landscape"), "Expected landscape orientation lock");
  assert(containerEl.classList.contains("is-rotated-landscape"), "Expected CSS rotation fallback when portrait viewport persists");

  // Exiting fullscreen unlocks orientation and clears fallback class
  await fsBtn.click({ stopPropagation() {} });
  assert(orientationCalls.includes("unlock"), "Expected orientation unlock on exit");
  assert(!containerEl.classList.contains("is-rotated-landscape"));

  // Vertical / portrait camera stays unrotated
  videoEl.videoWidth = 1080;
  videoEl.videoHeight = 1920;
  orientationCalls.length = 0;
  await fsBtn.click({ stopPropagation() {} });
  assert(!orientationCalls.includes("lock:landscape"), "Portrait feed should not lock landscape");
  assert(!containerEl.classList.contains("is-rotated-landscape"));

  closeBtn.click();
});
