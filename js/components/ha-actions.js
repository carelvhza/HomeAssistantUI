/**
 * Customizable Actions Panel Web Component: <ha-actions>
 * Renders compact icon buttons driven by window.CONFIG.actions using shared
 * floorplan widget icons. Supports entity actions (command/value/2-state toggle),
 * URL actions, and arbitrarily deep nested `navigate` modal menus.
 */
const ACTION_COLOR_HEX = {
  yellow: "#fbbf24",
  orange: "#ff5722",
  purple: "#a855f7",
  green: "#22c55e",
  blue: "#38bdf8",
  red: "#ef4444",
  amber: "#f59e0b",
  white: "#f9fafb",
  gray: "#94a3b8"
};

class HAActions extends HTMLElement {
  constructor() {
    super();
    this.navStack = [];
    this.modalEl = null;
    this._onEscapeKey = null;
  }

  connectedCallback() {
    this.render();
  }

  disconnectedCallback() {
    this.closeModal();
  }

  escapeAttr(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  getPanelConfig() {
    const raw = window.CONFIG?.actions;
    if (Array.isArray(raw)) {
      return { title: "Actions", buttons: raw };
    }
    if (raw && typeof raw === "object") {
      return {
        title: raw.title || raw.label || "Actions",
        buttons: raw.buttons || raw.items || raw.children || [],
        closeOnAction: raw.closeOnAction
      };
    }
    // Backwards-compatible fallback for legacy CONFIG.cooler
    const legacy = window.CONFIG?.cooler;
    if (legacy && typeof legacy === "object") {
      const labels = [
        ["power", "Power", "power"],
        ["swing", "Swing", "swing"],
        ["speed", "Speed", "speed"]
      ];
      return {
        title: "Cooler",
        buttons: labels
          .filter(([k]) => legacy[k])
          .map(([k, label, icon]) => ({
            id: `cooler-${k}`,
            label,
            icon,
            type: "action",
            entity: legacy[k],
            command: "press"
          }))
      };
    }
    return { title: "Actions", buttons: [] };
  }

  getChildren(item) {
    if (!item || typeof item !== "object") return [];
    return item.children || item.items || item.buttons || [];
  }

  isNavigate(item) {
    if (!item || typeof item !== "object") return false;
    return item.type === "navigate" || Array.isArray(item.children) || Array.isArray(item.items);
  }

  resolveButtonIconName(item) {
    if (item.icon) return item.icon;
    if (item.widget) return item.widget;
    if (this.isNavigate(item)) return "menu";
    if (item.url || item.type === "url") return "link";
    return "power";
  }

  renderIconSvg(iconName) {
    if (window.FLOORPLAN_ICONS?.renderButtonSvg) {
      return window.FLOORPLAN_ICONS.renderButtonSvg(iconName, 20);
    }
    return '<svg class="action-btn-svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  }

  resolveColorStyle(color) {
    if (!color) return "";
    const trimmed = String(color).trim();
    const mapped = ACTION_COLOR_HEX[trimmed.toLowerCase()] || trimmed;
    return ` style="color: ${this.escapeAttr(mapped)};"`;
  }

  renderButtonHtml(item, idx) {
    const label = item.label || item.name || item.title || "";
    const iconName = this.resolveButtonIconName(item);
    const svg = this.renderIconSvg(iconName);
    const colorStyle = this.resolveColorStyle(item.color);
    const navClass = this.isNavigate(item) ? " action-btn-navigate" : "";
    const captionHtml = label
      ? `<span class="actions-modal-caption">${this.escapeHtml(label)}</span>`
      : "";

    const btnHtml = `<button type="button" class="mode-btn actions-btn${navClass}" data-action-idx="${idx}" title="${this.escapeAttr(label)}" aria-label="${this.escapeAttr(label || iconName)}"${colorStyle}>${svg}</button>`;
    return `<div class="actions-modal-item">${btnHtml}${captionHtml}</div>`;
  }

  render() {
    const cfg = this.getPanelConfig();
    const buttonsHtml = cfg.buttons.map((item, idx) => this.renderButtonHtml(item, idx)).join("");

    this.innerHTML = `
      <div class="cooler-panel actions-panel">
        <div class="cooler-buttons actions-buttons">
          ${buttonsHtml}
        </div>
      </div>
    `;

    this.querySelectorAll(".actions-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.actionIdx);
        const item = cfg.buttons[idx];
        if (item) this.handleItemClick(item, cfg.closeOnAction);
      });
    });
  }

  handleItemClick(item, inheritedCloseOnAction = false, insideModal = false) {
    if (this.isNavigate(item)) {
      const nextLevel = {
        title: item.title || item.label || item.name || "Actions",
        buttons: this.getChildren(item),
        closeOnAction: item.closeOnAction ?? inheritedCloseOnAction
      };
      if (insideModal && this.modalEl) {
        this.navStack.push(nextLevel);
        this.renderModalContent();
      } else {
        this.openModal(nextLevel);
      }
      return;
    }

    if (window.HAActions?.execute) {
      window.HAActions.execute(item);
    }

    const shouldClose = item.closeOnAction !== undefined ? item.closeOnAction : inheritedCloseOnAction;
    if (insideModal && shouldClose) {
      this.closeModal();
    }
  }

  openModal(rootLevel) {
    this.closeModal();
    this.navStack = [rootLevel];

    const modal = document.createElement("div");
    modal.className = "actions-modal";
    modal.innerHTML = `
      <div class="actions-modal-card" role="dialog" aria-modal="true">
        <div class="actions-modal-header">
          <button type="button" class="actions-modal-back" aria-label="Back" title="Back">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <span class="actions-modal-title"></span>
          <button type="button" class="actions-modal-close" aria-label="Close" title="Close">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div class="actions-modal-grid"></div>
      </div>
    `;

    document.body.appendChild(modal);
    this.modalEl = modal;

    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.closeModal();
    });
    modal.querySelector(".actions-modal-close").addEventListener("click", () => this.closeModal());
    modal.querySelector(".actions-modal-back").addEventListener("click", () => {
      if (this.navStack.length > 1) {
        this.navStack.pop();
        this.renderModalContent();
      } else {
        this.closeModal();
      }
    });

    this._onEscapeKey = (e) => {
      if (e.key === "Escape") this.closeModal();
    };
    document.addEventListener("keydown", this._onEscapeKey);

    this.renderModalContent();
  }

  renderModalContent() {
    if (!this.modalEl || this.navStack.length === 0) return;
    const current = this.navStack[this.navStack.length - 1];
    const titleEl = this.modalEl.querySelector(".actions-modal-title");
    const backBtn = this.modalEl.querySelector(".actions-modal-back");
    const gridEl = this.modalEl.querySelector(".actions-modal-grid");

    if (titleEl) {
      const breadcrumb = this.navStack.map((lvl) => lvl.title).join(" / ");
      titleEl.textContent = breadcrumb;
    }
    if (backBtn) {
      backBtn.style.visibility = this.navStack.length > 1 ? "visible" : "hidden";
    }
    if (!gridEl) return;

    const buttons = current.buttons || [];
    gridEl.innerHTML = buttons.map((item, idx) => this.renderButtonHtml(item, idx)).join("");

    gridEl.querySelectorAll(".actions-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.actionIdx);
        const item = buttons[idx];
        if (item) this.handleItemClick(item, current.closeOnAction, true);
      });
    });
  }

  closeModal() {
    if (this._onEscapeKey) {
      document.removeEventListener("keydown", this._onEscapeKey);
      this._onEscapeKey = null;
    }
    if (this.modalEl) {
      this.modalEl.remove();
      this.modalEl = null;
    }
    this.navStack = [];
  }
}

customElements.define("ha-actions", HAActions);
