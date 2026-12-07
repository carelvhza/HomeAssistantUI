/**
 * Tablet Dashboard Main Application Controller
 */
const startApp = () => {
  console.log("[App] Initializing Home Assistant Tablet Dashboard...");

  // Prevent unwanted pinch-zoom gestures on tablet touchscreens
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("touchmove", (e) => {
    if (e.scale && e.scale !== 1) e.preventDefault();
  }, { passive: false });

  // Initialize Home Assistant WebSocket connection
  window.ha.init();

  // Initialize view switching
  initializeViewSwitching();
};

/**
 * View Switching Manager with localStorage Persistence
 * Uses CSS classes to show/hide sections instead of hiding entire views
 */
const initializeViewSwitching = () => {
  const STORAGE_KEY = "dashboard-last-view";
  const VALID_VIEWS = ["main", "house", "cameras"];
  const currentView = { view: "main" };

  const switchView = (newView) => {
    if (currentView.view === newView) return;

    const viewMain = document.getElementById("view-main");
    if (!viewMain) return;

    // Remove all view classes
    viewMain.classList.remove("view-main-active", "view-house-active", "view-cameras-active");

    // Add the new active view class
    if (newView === "main") {
      viewMain.classList.add("view-main-active");
      currentView.view = "main";
    } else if (newView === "house") {
      viewMain.classList.add("view-house-active");
      currentView.view = "house";
    } else if (newView === "cameras") {
      viewMain.classList.add("view-cameras-active");
      currentView.view = "cameras";
    }

    // Trigger layout recalculation for video elements
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent("view-changed", { detail: { view: newView } }));
    }, 50);

    // Persist view choice to localStorage
    try {
      localStorage.setItem(STORAGE_KEY, newView);
    } catch (e) {
      console.warn("[App] Could not save view to localStorage:", e);
    }

    console.log(`[App] Switched to view: ${newView}`);
  };

  // Listen for view-change events from topbar
  window.addEventListener("view-changed", (e) => {
    switchView(e.detail.view);
  });

  // Restore view from localStorage or default to main
  let savedView = "main";
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && VALID_VIEWS.includes(stored)) {
      savedView = stored;
    }
  } catch (e) {
    console.warn("[App] Could not read view from localStorage:", e);
  }

  console.log(`[App] Restoring view: ${savedView}`);
  switchView(savedView);
};

// Scripts are injected by the loader in index.html, so the DOM may already be ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startApp);
} else {
  startApp();
}

/**
 * Universal fullscreen kiosk toggle (supports iOS WebKit & Android Chrome)
 */
window.toggleFullscreen = function toggleFullscreen() {
  const doc = document;
  const docEl = document.documentElement;

  const isFs = !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

  if (!isFs) {
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen().catch(() => {});
    } else if (docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen();
    } else if (docEl.mozRequestFullScreen) {
      docEl.mozRequestFullScreen();
    } else if (docEl.msRequestFullscreen) {
      docEl.msRequestFullscreen();
    }
  } else {
    if (doc.exitFullscreen) {
      doc.exitFullscreen().catch(() => {});
    } else if (doc.webkitExitFullscreen) {
      doc.webkitExitFullscreen();
    } else if (doc.mozCancelFullScreen) {
      doc.mozCancelFullScreen();
    } else if (doc.msExitFullscreen) {
      doc.msExitFullscreen();
    }
  }
};

/**
 * Refresh Page Button
 */
window.refreshPage = function refreshPage() {
  window.location.reload()
};