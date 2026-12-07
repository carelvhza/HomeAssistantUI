const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const iconsSource = fs.readFileSync(path.join(root, "js/floorplan-icons.js"), "utf8");
const actionsLibSource = fs.readFileSync(path.join(root, "js/ha-actions.js"), "utf8");
const haActionsCompSource = fs.readFileSync(path.join(root, "js/components/ha-actions.js"), "utf8");

function createActionsHarness(actionsConfig) {
  const serviceCalls = [];
  const openedUrls = [];
  const docListeners = new Map();
  const bodyChildren = [];

  function parseButtons(html, container) {
    container._buttons = [];
    const btnRegex = /<button[^>]*class="([^"]*)"[^>]*data-action-idx="(\d+)"[^>]*title="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g;
    let match;
    while ((match = btnRegex.exec(html)) !== null) {
      const btnListeners = new Map();
      container._buttons.push({
        className: match[1],
        dataset: { actionIdx: match[2] },
        title: match[3],
        innerHTML: match[4],
        addEventListener: (t, fn) => btnListeners.set(t, fn),
        click: () => btnListeners.get("click")?.({})
      });
    }
  }

  function makeModalNode() {
    const listeners = new Map();
    const titleEl = { textContent: "" };
    const backBtnListeners = new Map();
    const backBtn = {
      style: {},
      addEventListener: (t, fn) => backBtnListeners.set(t, fn),
      click: () => backBtnListeners.get("click")?.({})
    };
    const closeBtnListeners = new Map();
    const closeBtn = {
      addEventListener: (t, fn) => closeBtnListeners.set(t, fn),
      click: () => closeBtnListeners.get("click")?.({})
    };
    let gridHtml = "";
    const gridEl = {
      _buttons: [],
      set innerHTML(val) {
        gridHtml = val;
        parseButtons(val, gridEl);
      },
      get innerHTML() {
        return gridHtml;
      },
      querySelectorAll: (sel) => (sel === ".actions-btn" ? gridEl._buttons : [])
    };

    const modal = {
      className: "",
      innerHTML: "",
      addEventListener: (t, fn) => listeners.set(t, fn),
      clickBackdrop: () => listeners.get("click")?.({ target: modal }),
      querySelector: (sel) => {
        if (sel === ".actions-modal-title") return titleEl;
        if (sel === ".actions-modal-back") return backBtn;
        if (sel === ".actions-modal-close") return closeBtn;
        if (sel === ".actions-modal-grid") return gridEl;
        return null;
      },
      remove: () => {
        const idx = bodyChildren.indexOf(modal);
        if (idx >= 0) bodyChildren.splice(idx, 1);
      }
    };
    return modal;
  }

  class HTMLElement {
    constructor() {
      this._html = "";
      this._buttons = [];
    }
    set innerHTML(val) {
      this._html = val;
      parseButtons(val, this);
    }
    get innerHTML() {
      return this._html;
    }
    querySelectorAll(sel) {
      return sel === ".actions-btn" ? this._buttons : [];
    }
  }

  const document = {
    body: {
      appendChild: (node) => { bodyChildren.push(node); }
    },
    createElement: (tag) => (tag === "div" ? makeModalNode() : {}),
    addEventListener: (t, fn) => {
      if (!docListeners.has(t)) docListeners.set(t, new Set());
      docListeners.get(t).add(fn);
    },
    removeEventListener: (t, fn) => docListeners.get(t)?.delete(fn)
  };

  let HAActionsEl;
  const window = {
    CONFIG: { actions: actionsConfig },
    ha: {
      states: new Map(),
      getState: (id) => window.ha.states.get(id) || null,
      callService: (domain, service, data) => serviceCalls.push({ domain, service, data })
    },
    open: (url, target, features) => openedUrls.push({ url, target, features })
  };

  vm.runInNewContext(`${iconsSource}\n${actionsLibSource}\n${haActionsCompSource}`, {
    HTMLElement,
    window,
    document,
    customElements: { define: (_n, cls) => { HAActionsEl = cls; } },
    console
  });

  return {
    HAActionsEl,
    window,
    serviceCalls,
    openedUrls,
    bodyChildren,
    pressEscape: () => {
      for (const fn of docListeners.get("keydown") || []) {
        fn({ key: "Escape" });
      }
    }
  };
}

test("ha-actions renders widget icons, executes entity/url actions, and nests navigate modals deeply", () => {
  const cfg = {
    title: "Quick Controls",
    buttons: [
      {
        label: "Cooler",
        icon: "cooler",
        type: "navigate",
        title: "Air Cooler",
        children: [
          { label: "Power", icon: "power", type: "action", entity: "button.cooler_power", command: "press" },
          {
            label: "More",
            icon: "menu",
            type: "navigate",
            title: "Room Controls",
            children: [
              { label: "TV", icon: "tv", type: "action", entity: "media_player.tv", states: ["on", "off"] },
              {
                label: "Servers",
                icon: "server",
                type: "navigate",
                title: "Servers",
                children: [
                  { label: "Router", icon: "router", type: "action", url: "http://192.168.8.1" }
                ]
              }
            ]
          }
        ]
      },
      { label: "Docs", icon: "home-assistant", type: "action", url: "https://example.com" }
    ]
  };

  const h = createActionsHarness(cfg);
  const el = new h.HAActionsEl();
  el.connectedCallback();

  // Top-level renders button labels under icons without a panel header title, and URL action works directly
  assert(!el.innerHTML.includes("Quick Controls"));
  assert(el.innerHTML.includes("actions-modal-caption"));
  assert(el.innerHTML.includes(">Cooler<"));
  assert(el.innerHTML.includes(">Docs<"));
  assert(el.innerHTML.includes("action-btn-svg"));
  assert(el.innerHTML.includes("mode-btn actions-btn"));

  el._buttons[1].click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.openedUrls[0])), {
    url: "https://example.com",
    target: "_blank",
    features: "noopener,noreferrer"
  });

  // Clicking navigate opens level 1 modal
  el._buttons[0].click();
  assert.equal(h.bodyChildren.length, 1);
  const modal = h.bodyChildren[0];
  assert.equal(modal.querySelector(".actions-modal-title").textContent, "Air Cooler");
  assert.equal(modal.querySelector(".actions-modal-back").style.visibility, "hidden");

  // Level 1 action executes HA service while keeping modal open for repeated presses
  const grid = modal.querySelector(".actions-modal-grid");
  grid._buttons[0].click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[0])), {
    domain: "button",
    service: "press",
    data: { entity_id: "button.cooler_power" }
  });
  assert.equal(h.bodyChildren.length, 1);

  // Navigate to Level 2 (Room Controls)
  grid._buttons[1].click();
  assert.equal(modal.querySelector(".actions-modal-title").textContent, "Air Cooler / Room Controls");
  assert.equal(modal.querySelector(".actions-modal-back").style.visibility, "visible");

  // Level 2 2-state toggle uses HA state
  h.window.ha.states.set("media_player.tv", { state: "off", attributes: {} });
  grid._buttons[0].click();
  assert.deepEqual(JSON.parse(JSON.stringify(h.serviceCalls[1])), {
    domain: "media_player",
    service: "turn_on",
    data: { entity_id: "media_player.tv" }
  });

  // Navigate to Level 3 (Servers)
  grid._buttons[1].click();
  assert.equal(modal.querySelector(".actions-modal-title").textContent, "Air Cooler / Room Controls / Servers");
  grid._buttons[0].click();
  assert.equal(h.openedUrls[1].url, "http://192.168.8.1");

  // Back button pops 1 level cleanly
  modal.querySelector(".actions-modal-back").click();
  assert.equal(modal.querySelector(".actions-modal-title").textContent, "Air Cooler / Room Controls");

  // Escape closes modal completely
  h.pressEscape();
  assert.equal(h.bodyChildren.length, 0);
});
