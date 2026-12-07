/**
 * Camera Stream Web Component: <ha-camera>
 * Supports two tile modes:
 *  - "webrtc": Live Home Assistant WebRTC stream (for primary cameras)
 *  - "snapshot": Staggered 1s JPEG snapshot polling over the HA WebSocket (for secondary tiles)
 * Clicking any camera opens a modal with a live WebRTC feed.
 */

if (!window._cameraConnectionQueue) {
  window._cameraConnectionQueue = [];
  window._cameraConnectionActive = 0;
  window._maxConcurrentConnections = navigator.deviceMemory
    ? Math.max(1, Math.min(2, Math.floor(navigator.deviceMemory / 2)))
    : 1;
}

class HACamera extends HTMLElement {
  constructor() {
    super();
    this.peerConnection = null;
    this.remoteStream = null;
    this.sessionId = null;
    this.localCandidates = [];
    this.generation = 0;
    this.startPromise = null;
    this.unsubscribeOffer = null;
    this.connectionRetries = 0;
    this.maxRetries = 5;
    this.retryBackoffMs = 1000;
    this.reconnectTimer = null;
    this.connectionTimeoutId = null;
    this.iceDisconnectTimer = null;
    this.snapshotTimer = null;
    this.snapshotFailures = 0;
    this.snapshotAbortController = null;
    this.snapshotObjectUrl = null;
    this.cameraIndex = 0;
    this.streamMode = "webrtc";
    this._settleQueueWait = null;
  }

  connectedCallback() {
    const idxAttr = this.getAttribute("camera-index");
    this.cameraIndex = idxAttr !== null ? parseInt(idxAttr, 10) || 0 : 0;
    const configCam = idxAttr !== null ? window.CONFIG.cameras?.[this.cameraIndex] : null;

    if (configCam) {
      this.entity = configCam.entity;
      this.entityHd = configCam.entityHd || "";
      this.cameraName = configCam.name;
      this.mockImage = configCam.mockImage || "";
    } else {
      this.entity = this.getAttribute("entity") || "camera.outside_driveway_camera_and_doorbell_clear";
      this.entityHd = this.getAttribute("entity-hd") || "";
      this.cameraName = this.getAttribute("camera-name") || "Camera";
      this.mockImage = this.getAttribute("mock-image") || "";
    }

    this.streamMode = configCam?.mode || this.getAttribute("mode") || (this.hasAttribute("small") ? "snapshot" : "webrtc");

    this.render();

    this._onConnection = () => {
      if (this.isInActiveView() && !document.hidden) {
        this.connectionRetries = 0;
        this.startStream();
      }
    };
    this._onDisconnection = () => {
      this.stopStream();
      this.setStatus("connecting", "RECONNECTING");
    };
    this._onVisibilityChange = () => {
      if (document.hidden) {
        this.stopStream();
      } else if (this.isInActiveView()) {
        this.connectionRetries = 0;
        this.startStream();
      }
    };
    this._onViewChanged = () => {
      if (this.isInActiveView() && !document.hidden) {
        this.connectionRetries = 0;
        this.startStream();
      } else {
        this.stopStream();
      }
    };

    window.addEventListener("ha-connected", this._onConnection);
    window.addEventListener("ha-disconnected", this._onDisconnection);
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    window.addEventListener("view-changed", this._onViewChanged);

    if (this.isInActiveView() && !document.hidden) {
      this.startStream();
    }
  }

  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    window.removeEventListener("ha-connected", this._onConnection);
    window.removeEventListener("ha-disconnected", this._onDisconnection);
    window.removeEventListener("view-changed", this._onViewChanged);
    this.stopStream();
    if (this.snapshotObjectUrl) {
      URL.revokeObjectURL(this.snapshotObjectUrl);
      this.snapshotObjectUrl = null;
    }
  }

  /**
   * Check whether this camera element is visible in the currently active dashboard view.
   */
  isInActiveView() {
    if (!this.isConnected) return false;
    const viewMain = document.getElementById("view-main");
    if (!viewMain) return false;

    let activeView = null;
    if (viewMain.classList.contains("view-main-active")) activeView = "main";
    else if (viewMain.classList.contains("view-house-active")) activeView = "house";
    else if (viewMain.classList.contains("view-cameras-active")) activeView = "cameras";
    else activeView = "main";

    // House view hides all camera containers.
    if (activeView === "house") return false;

    if (this.closest(".view-section-main-only")) return activeView === "main";
    if (this.closest(".view-section-cameras-only")) return activeView === "cameras";
    if (this.closest(".view-section-main-and-house")) return activeView === "main" || activeView === "house";
    if (this.closest(".sidebar-section, .view-section-main-and-cameras")) {
      return activeView === "main" || activeView === "cameras";
    }

    return false;
  }

  render() {
    const small = this.hasAttribute("small") ? "small" : "";
    const initialMode = window.CONFIG.useMock ? "mock" : this.streamMode;
    this.innerHTML = `
      <div class="camera-card" data-player="${initialMode}">
        <div class="camera-live-indicator ${small}" data-status="connecting">
          <span class="camera-live-dot"></span>
          <span class="camera-status-text ${small}">CONNECTING</span>
        </div>
        <img class="camera-img" src="${window.CONFIG.useMock ? this.mockImage : ""}" alt="${this.cameraName}" />
        <video class="camera-video" autoplay muted playsinline></video>
        <div class="camera-badge ${small}">${this.cameraName}</div>
      </div>
    `;
    this.cardEl = this.querySelector(".camera-card");
    this.imgEl = this.querySelector(".camera-img");
    this.videoEl = this.querySelector(".camera-video");
    this.statusEl = this.querySelector(".camera-live-indicator");
    this.statusTextEl = this.querySelector(".camera-status-text");

    this.videoEl.addEventListener("loadeddata", () => this.setStatus("live", "LIVE"));
    this.videoEl.addEventListener("error", () => this.setStatus("error", "VIDEO ERROR"));

    if (window.CONFIG.useMock) {
      this.setStatus("mock", "MOCK");
    }

    this.cardEl.addEventListener("click", () => this.openModal());
  }

  setStatus(status, label) {
    if (!this.statusEl || !this.statusTextEl) return;
    this.statusEl.dataset.status = status;
    this.statusTextEl.textContent = label;
  }

  startStream() {
    if (window.CONFIG.useMock) {
      if (this.cardEl) this.cardEl.dataset.player = "mock";
      this.setStatus("mock", "MOCK");
      return;
    }

    if (!window.ha?.connected) {
      this.setStatus("connecting", "CONNECTING");
      return;
    }

    if (this.streamMode === "snapshot") {
      this.startSnapshotLoop();
    } else {
      this.startWebRtc();
    }
  }

  stopStream() {
    if (this.streamMode === "snapshot") {
      this.stopSnapshotLoop();
    } else {
      this.stopWebRtc();
    }
  }

  // --- Snapshot Polling Mode (1s updates over existing HA WebSocket) ---

  startSnapshotLoop() {
    if (this.snapshotTimer !== null || this.startPromise) return;

    if (this.cardEl) this.cardEl.dataset.player = "snapshot";
    const generation = ++this.generation;
    this.snapshotFailures = 0;

    if (!this.imgEl?.getAttribute("src")) {
      this.setStatus("connecting", "LOADING");
    }

    // Stagger initial poll across side cameras so they don't hit HA simultaneously.
    const staggerMs = (this.cameraIndex % 4) * 250;
    this.snapshotTimer = setTimeout(() => {
      this.snapshotTimer = null;
      this.fetchSnapshotTick(generation);
    }, staggerMs);
  }

  async fetchSnapshotTick(generation) {
    if (
      generation !== this.generation ||
      !window.ha?.connected ||
      document.hidden ||
      !this.isInActiveView()
    ) {
      return;
    }

    const startedAt = Date.now();
    try {
      const nextSrc = await this.fetchCameraProxySnapshot();

      if (generation !== this.generation || document.hidden || !this.isInActiveView()) {
        if (nextSrc.startsWith("blob:")) URL.revokeObjectURL(nextSrc);
        return;
      }

      if (nextSrc) {
        const previousBlobUrl = this.snapshotObjectUrl;
        this.snapshotObjectUrl = nextSrc.startsWith("blob:") ? nextSrc : null;
        this.imgEl.src = nextSrc;
        if (previousBlobUrl && previousBlobUrl !== this.snapshotObjectUrl) {
          URL.revokeObjectURL(previousBlobUrl);
        }
        this.snapshotFailures = 0;
        this.setStatus("snapshot", "1S");
      }

      const elapsed = Date.now() - startedAt;
      const nextDelay = Math.max(250, 1000 - elapsed);
      this.snapshotTimer = setTimeout(() => {
        this.snapshotTimer = null;
        this.fetchSnapshotTick(generation);
      }, nextDelay);
    } catch (err) {
      if (
        err?.name === "AbortError" ||
        generation !== this.generation ||
        !window.ha?.connected ||
        document.hidden ||
        !this.isInActiveView()
      ) {
        return;
      }

      this.snapshotFailures++;
      if (this.snapshotFailures >= 3) {
        this.setStatus("error", "SNAP ERROR");
      }
      const backoff = Math.min(1000 * Math.pow(2, this.snapshotFailures - 1), 10000);
      this.snapshotTimer = setTimeout(() => {
        this.snapshotTimer = null;
        this.fetchSnapshotTick(generation);
      }, backoff);
    }
  }

  async fetchCameraProxySnapshot() {
    const baseUrl = window.CONFIG.haUrl.replace(/\/+$/, "");
    const entityPath = encodeURIComponent(this.entity);
    const accessToken = window.ha?.getState?.(this.entity)?.attributes?.access_token;

    let sameOrigin = true;
    try {
      sameOrigin = !window.location?.origin || window.location.origin === "null"
        ? false
        : new URL(baseUrl).origin === window.location.origin;
    } catch (_err) {
      sameOrigin = true;
    }

    if (!sameOrigin && accessToken && typeof Image !== "undefined") {
      const tokenUrl = `${baseUrl}/api/camera_proxy/${entityPath}?token=${encodeURIComponent(accessToken)}&t=${Date.now()}`;
      return new Promise((resolve, reject) => {
        const loader = new Image();
        loader.onload = () => resolve(tokenUrl);
        loader.onerror = () => reject(new Error("Snapshot image load failed"));
        loader.src = tokenUrl;
      });
    }

    this.snapshotAbortController = new AbortController();
    const url = `${baseUrl}/api/camera_proxy/${entityPath}?t=${Date.now()}`;
    const response = await fetch(url, {
      headers: window.CONFIG.haToken ? { Authorization: `Bearer ${window.CONFIG.haToken}` } : {},
      cache: "no-store",
      signal: this.snapshotAbortController.signal
    });
    this.snapshotAbortController = null;

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  stopSnapshotLoop() {
    this.generation++;
    if (this.snapshotAbortController) {
      this.snapshotAbortController.abort();
      this.snapshotAbortController = null;
    }
    if (this.snapshotTimer !== null) {
      clearTimeout(this.snapshotTimer);
      this.snapshotTimer = null;
    }
  }

  // --- Live WebRTC Mode ---

  startWebRtc() {
    if (window.CONFIG.useMock) {
      if (this.cardEl) this.cardEl.dataset.player = "mock";
      this.setStatus("mock", "MOCK");
      return;
    }

    if (!window.ha?.connected) {
      this.setStatus("connecting", "CONNECTING");
      return;
    }

    if (this.peerConnection || this.startPromise) return;

    if (this.cardEl) this.cardEl.dataset.player = "webrtc";
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const generation = ++this.generation;
    this.setStatus("connecting", "STARTING WEBRTC");

    this.startPromise = this.queueConnection(generation)
      .catch(() => {
        // Reconnect status and retry scheduling are handled inside connectWebRtc.
      })
      .finally(() => {
        if (generation === this.generation) this.startPromise = null;
      });
  }

  queueConnection(generation) {
    return new Promise((resolve, reject) => {
      window._cameraConnectionQueue.push({ camera: this, generation, resolve, reject });
      HACamera.processConnectionQueue();
    });
  }

  static processConnectionQueue() {
    if (!window._cameraConnectionQueue || window._cameraConnectionQueue.length === 0) return;
    if (window._cameraConnectionActive >= window._maxConcurrentConnections) return;

    const item = window._cameraConnectionQueue.shift();
    if (item.generation !== item.camera.generation) {
      item.resolve();
      HACamera.processConnectionQueue();
      return;
    }

    window._cameraConnectionActive++;

    item.camera.connectWebRtc(item.generation)
      .then(() => item.resolve())
      .catch((error) => item.reject(error))
      .finally(() => {
        window._cameraConnectionActive--;
        HACamera.processConnectionQueue();
      });
  }

  async connectWebRtc(generation) {
    if (typeof RTCPeerConnection === "undefined") {
      this.setStatus("error", "NO WEBRTC");
      throw new Error("WebRTC is not supported by this browser");
    }

    let peer = null;
    let unsubscribeOffer = null;
    let settled = false;
    let resolveReady;
    const readyPromise = new Promise((res) => { resolveReady = res; });
    const settleQueue = () => {
      if (!settled) {
        settled = true;
        resolveReady();
      }
    };
    this._settleQueueWait = settleQueue;

    const clearTimers = () => {
      if (this.connectionTimeoutId) {
        clearTimeout(this.connectionTimeoutId);
        this.connectionTimeoutId = null;
      }
      if (this.iceDisconnectTimer) {
        clearTimeout(this.iceDisconnectTimer);
        this.iceDisconnectTimer = null;
      }
    };

    const handleFailure = (reason) => {
      if (generation !== this.generation) return;
      clearTimers();
      settleQueue();
      this.setStatus("error", reason);
      this.stopWebRtc();
      this.scheduleReconnect(this.generation);
    };

    try {
      const clientConfig = await window.ha.callWS({
        type: "camera/webrtc/get_client_config",
        entity_id: this.entity
      });
      if (generation !== this.generation) {
        settleQueue();
        return;
      }

      peer = new RTCPeerConnection(clientConfig.configuration);
      this.peerConnection = peer;
      this.remoteStream = new MediaStream();
      this.localCandidates = [];
      this.sessionId = null;

      const timeoutDuration = this.detectSlowNetwork() ? 30000 : 20000;
      this.connectionTimeoutId = setTimeout(() => {
        if (generation === this.generation && peer.connectionState !== "connected") {
          handleFailure("CONNECTION TIMEOUT");
        }
      }, timeoutDuration);

      if (clientConfig.dataChannel) peer.createDataChannel(clientConfig.dataChannel);
      peer.addTransceiver("audio", { direction: "recvonly" });
      peer.addTransceiver("video", { direction: "recvonly" });

      peer.ontrack = (event) => {
        if (generation !== this.generation) return;
        clearTimers();
        this.connectionRetries = 0;
        this.remoteStream.addTrack(event.track);
        this.videoEl.srcObject = this.remoteStream;
        this.videoEl.play().catch(() => {});
        event.track.onended = () => {
          if (generation === this.generation) {
            handleFailure("STREAM ENDED");
          }
        };
        settleQueue();
      };

      peer.onicecandidate = (event) => {
        if (!event.candidate || generation !== this.generation) return;
        const candidate = event.candidate.toJSON();
        if (this.sessionId) {
          this.sendCandidate(this.sessionId, candidate);
        } else {
          this.localCandidates.push(candidate);
        }
      };

      peer.oniceconnectionstatechange = () => {
        if (generation !== this.generation) return;
        const iceState = peer.iceConnectionState;
        if (iceState === "failed") {
          handleFailure("ICE FAILED");
        } else if (iceState === "disconnected") {
          if (!this.iceDisconnectTimer) {
            this.iceDisconnectTimer = setTimeout(() => {
              this.iceDisconnectTimer = null;
              if (generation === this.generation && peer.iceConnectionState === "disconnected") {
                handleFailure("ICE DISCONNECTED");
              }
            }, 5000);
          }
        } else if (iceState === "connected" || iceState === "completed") {
          clearTimers();
          settleQueue();
        }
      };

      peer.onconnectionstatechange = () => {
        if (generation !== this.generation) return;
        const connState = peer.connectionState;
        if (connState === "failed" || connState === "closed") {
          handleFailure("PEER CONNECTION FAILED");
        } else if (connState === "connected") {
          clearTimers();
          settleQueue();
        }
      };

      const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await peer.setLocalDescription(offer);
      if (generation !== this.generation) {
        peer.close();
        settleQueue();
        return;
      }

      unsubscribeOffer = await window.ha.subscribeMessage({
        type: "camera/webrtc/offer",
        entity_id: this.entity,
        offer: peer.localDescription.sdp
      }, (message) => {
        this.handleWebRtcMessage(message, peer, generation, handleFailure);
      });

      if (generation === this.generation) {
        this.unsubscribeOffer = unsubscribeOffer;
        // Hold the queue slot until media/ICE connects, fails, or times out.
        await readyPromise;
      } else {
        unsubscribeOffer();
        peer.close();
        settleQueue();
      }
    } catch (error) {
      if (unsubscribeOffer) {
        unsubscribeOffer();
      }
      if (peer && generation === this.generation) {
        peer.close();
      }
      handleFailure("WEBRTC ERROR");
      throw error;
    }
  }

  detectSlowNetwork() {
    if (!navigator.connection) return false;
    const type = navigator.connection.type || navigator.connection.effectiveType;
    return type === "slow-2g" || type === "2g" || type === "3g";
  }

  scheduleReconnect(expectedGeneration) {
    if (this.connectionRetries >= this.maxRetries) {
      this.setStatus("error", "MAX RETRIES - TAP TO RETRY");
      return;
    }

    this.connectionRetries++;
    const delay = Math.min(this.retryBackoffMs * Math.pow(2, this.connectionRetries - 1), 15000);
    this.setStatus("reconnecting", `RETRY ${this.connectionRetries}/${this.maxRetries}`);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (
        expectedGeneration === this.generation &&
        !document.hidden &&
        this.isInActiveView()
      ) {
        this.startWebRtc();
      }
    }, delay);
  }

  async handleWebRtcMessage(message, peer, generation, handleFailure) {
    if (generation !== this.generation || peer !== this.peerConnection) return;

    try {
      if (message.type === "session") {
        this.sessionId = message.session_id;
        this.localCandidates.forEach((candidate) => this.sendCandidate(this.sessionId, candidate));
        this.localCandidates = [];
      } else if (message.type === "answer") {
        await peer.setRemoteDescription({ type: "answer", sdp: message.answer });
        this.setStatus("connecting", "NEGOTIATING");
      } else if (message.type === "candidate") {
        await peer.addIceCandidate({
          ...message.candidate,
          sdpMid: message.candidate.sdpMid || (message.candidate.sdpMLineIndex == null ? "0" : undefined)
        });
      } else if (message.type === "error") {
        handleFailure("WEBRTC REJECTED");
      }
    } catch (_error) {
      handleFailure("WEBRTC ERROR");
    }
  }

  stopWebRtc() {
    this.generation++;
    this.startPromise = null;
    if (this._settleQueueWait) {
      this._settleQueueWait();
      this._settleQueueWait = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.connectionTimeoutId) {
      clearTimeout(this.connectionTimeoutId);
      this.connectionTimeoutId = null;
    }
    if (this.iceDisconnectTimer) {
      clearTimeout(this.iceDisconnectTimer);
      this.iceDisconnectTimer = null;
    }
    if (this.unsubscribeOffer) {
      this.unsubscribeOffer();
      this.unsubscribeOffer = null;
    }
    if (this.remoteStream) {
      this.remoteStream.getTracks().forEach((track) => track.stop());
      this.remoteStream = null;
    }
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    if (this.videoEl) this.videoEl.srcObject = null;
    this.sessionId = null;
    this.localCandidates = [];

    HACamera.processConnectionQueue();
  }

  openModal() {
    const modal = document.createElement("div");
    modal.className = "camera-modal";
    modal.innerHTML = `
      <div class="camera-modal-content">
        <button class="camera-modal-close" aria-label="Close camera">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <div class="camera-modal-video-container">
          <img class="camera-modal-img" src="${window.CONFIG.useMock ? this.mockImage : ""}" alt="${this.cameraName}" />
          <video class="camera-modal-video" autoplay muted playsinline></video>
          <div class="camera-modal-badge">${this.cameraName}</div>
          <div class="camera-modal-status" data-status="connecting">
            <span class="camera-modal-live-dot"></span>
            <span class="camera-modal-status-text">CONNECTING</span>
          </div>
          <button class="camera-modal-fullscreen" aria-label="Toggle fullscreen">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const modalVideoEl = modal.querySelector(".camera-modal-video");
    const modalImgEl = modal.querySelector(".camera-modal-img");
    const modalStatusEl = modal.querySelector(".camera-modal-status");
    const modalStatusTextEl = modal.querySelector(".camera-modal-status-text");
    const closeBtn = modal.querySelector(".camera-modal-close");
    const fullscreenBtn = modal.querySelector(".camera-modal-fullscreen");
    const videoContainer = modal.querySelector(".camera-modal-video-container");

    if (window.CONFIG.useMock) {
      modalImgEl.style.display = "block";
      modalVideoEl.style.display = "none";
      modalStatusEl.dataset.status = "mock";
      modalStatusTextEl.textContent = "MOCK";
    } else {
      modalImgEl.style.display = "none";
      modalVideoEl.style.display = "block";
    }

    const handleVideoLoadedData = () => {
      modalStatusEl.dataset.status = "live";
      modalStatusTextEl.textContent = "LIVE";
    };
    const handleVideoError = () => {
      modalStatusEl.dataset.status = "error";
      modalStatusTextEl.textContent = "VIDEO ERROR";
    };

    modalVideoEl.addEventListener("loadeddata", handleVideoLoadedData);
    modalVideoEl.addEventListener("error", handleVideoError);

    const entityToUse = this.entityHd || this.entity;
    const needsDedicatedWebRtc =
      this.streamMode === "snapshot" ||
      Boolean(this.entityHd) ||
      !this.remoteStream ||
      !this.videoEl?.srcObject;

    if (!window.CONFIG.useMock) {
      if (needsDedicatedWebRtc) {
        this.connectWebRtcForModal(entityToUse, modal, modalVideoEl, modalStatusEl, modalStatusTextEl);
      } else {
        modalVideoEl.srcObject = this.remoteStream;
        modalVideoEl.play().catch(() => {});
        modalStatusEl.dataset.status = "live";
        modalStatusTextEl.textContent = "LIVE";
      }
    }

    const isLandscapeFeed = () => {
      const vw = modalVideoEl.videoWidth || 0;
      const vh = modalVideoEl.videoHeight || 0;
      if (vw > 0 && vh > 0) return vw > vh;
      const iw = modalImgEl.naturalWidth || 0;
      const ih = modalImgEl.naturalHeight || 0;
      if (iw > 0 && ih > 0) return iw > ih;
      return !this.hasAttribute("small");
    };

    const getFullscreenEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;

    const unlockOrientation = () => {
      try {
        const res = window.screen?.orientation?.unlock?.();
        if (res && typeof res.catch === "function") res.catch(() => {});
      } catch (_err) {}
    };

    const lockLandscapeIfSupported = () => {
      try {
        const lockFn = window.screen?.orientation?.lock;
        if (typeof lockFn === "function") {
          Promise.resolve(lockFn.call(window.screen.orientation, "landscape")).catch(() => {});
        }
      } catch (_err) {}
    };

    const syncFullscreenOrientation = () => {
      const fsEl = getFullscreenEl();
      const inContainerFs = fsEl === videoContainer || fsEl === modal;
      if (!inContainerFs) {
        videoContainer.classList?.remove?.("is-rotated-landscape");
        unlockOrientation();
        return;
      }

      const landscapeFeed = isLandscapeFeed();
      if (landscapeFeed) {
        lockLandscapeIfSupported();
      }
      const isPortraitViewport = (window.innerHeight || 0) > (window.innerWidth || 0);
      videoContainer.classList?.toggle?.("is-rotated-landscape", Boolean(landscapeFeed && isPortraitViewport));
    };

    modalVideoEl.addEventListener("loadedmetadata", syncFullscreenOrientation);
    document.addEventListener("fullscreenchange", syncFullscreenOrientation);
    document.addEventListener("webkitfullscreenchange", syncFullscreenOrientation);
    window.addEventListener("resize", syncFullscreenOrientation);

    const closeModal = () => {
      document.removeEventListener("keydown", handleEscapeKey);
      document.removeEventListener("fullscreenchange", syncFullscreenOrientation);
      document.removeEventListener("webkitfullscreenchange", syncFullscreenOrientation);
      window.removeEventListener("resize", syncFullscreenOrientation);
      modalVideoEl.removeEventListener("loadedmetadata", syncFullscreenOrientation);
      modalVideoEl.removeEventListener("loadeddata", handleVideoLoadedData);
      modalVideoEl.removeEventListener("error", handleVideoError);

      videoContainer.classList?.remove?.("is-rotated-landscape");
      if (getFullscreenEl()) {
        try {
          if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (_err) {}
      }
      unlockOrientation();

      modalVideoEl.pause();
      modalVideoEl.srcObject = null;

      if (modal._modalRemoteStream) {
        modal._modalRemoteStream.getTracks().forEach((track) => track.stop());
      }
      if (modal._modalPeerConnection) {
        modal._modalPeerConnection.close();
      }
      if (modal._modalUnsubscribeOffer) {
        modal._modalUnsubscribeOffer();
      }

      modal.remove();
    };

    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    fullscreenBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!getFullscreenEl()) {
        try {
          if (typeof videoContainer.requestFullscreen === "function") {
            await videoContainer.requestFullscreen();
            syncFullscreenOrientation();
          } else if (typeof videoContainer.webkitRequestFullscreen === "function") {
            videoContainer.webkitRequestFullscreen();
            syncFullscreenOrientation();
          } else if (typeof modalVideoEl.webkitEnterFullscreen === "function") {
            modalVideoEl.webkitEnterFullscreen();
          }
        } catch (_err) {
          if (typeof modalVideoEl.webkitEnterFullscreen === "function") {
            try { modalVideoEl.webkitEnterFullscreen(); } catch (_iosErr) {}
          }
        }
      } else {
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (_err) {}
        syncFullscreenOrientation();
      }
    });

    const handleEscapeKey = (e) => {
      if (e.key === "Escape") {
        closeModal();
      }
    };
    document.addEventListener("keydown", handleEscapeKey);
  }

  async connectWebRtcForModal(entityHd, modal, modalVideoEl, modalStatusEl, modalStatusTextEl) {
    if (typeof RTCPeerConnection === "undefined" || !window.ha?.connected) {
      modalStatusEl.dataset.status = "error";
      modalStatusTextEl.textContent = "WEBRTC UNAVAILABLE";
      return;
    }

    let peer = null;
    let remoteStream = null;
    let unsubscribeOffer = null;

    try {
      const clientConfig = await window.ha.callWS({
        type: "camera/webrtc/get_client_config",
        entity_id: entityHd
      });

      peer = new RTCPeerConnection(clientConfig.configuration);
      remoteStream = new MediaStream();
      let sessionId = null;
      const localCandidates = [];

      if (clientConfig.dataChannel) peer.createDataChannel(clientConfig.dataChannel);
      peer.addTransceiver("audio", { direction: "recvonly" });
      peer.addTransceiver("video", { direction: "recvonly" });

      peer.ontrack = (event) => {
        remoteStream.addTrack(event.track);
        modalVideoEl.srcObject = remoteStream;
        modalVideoEl.play().catch(() => {});
        modalStatusEl.dataset.status = "live";
        modalStatusTextEl.textContent = "LIVE";
      };

      peer.onicecandidate = (event) => {
        if (!event.candidate) return;
        const candidate = event.candidate.toJSON();
        if (sessionId) {
          this.sendCandidate(sessionId, candidate, entityHd);
        } else {
          localCandidates.push(candidate);
        }
      };

      peer.oniceconnectionstatechange = () => {
        if (peer.iceConnectionState === "failed") {
          modalStatusEl.dataset.status = "error";
          modalStatusTextEl.textContent = "ICE FAILED";
        }
      };

      peer.onconnectionstatechange = () => {
        if (peer.connectionState === "failed") {
          modalStatusEl.dataset.status = "error";
          modalStatusTextEl.textContent = "CONNECTION FAILED";
        }
      };

      const offer = await peer.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await peer.setLocalDescription(offer);

      unsubscribeOffer = await window.ha.subscribeMessage({
        type: "camera/webrtc/offer",
        entity_id: entityHd,
        offer: peer.localDescription.sdp
      }, async (message) => {
        try {
          if (message.type === "session") {
            sessionId = message.session_id;
            for (const candidate of localCandidates) {
              this.sendCandidate(sessionId, candidate, entityHd);
            }
            localCandidates.length = 0;
          } else if (message.type === "answer") {
            await peer.setRemoteDescription({ type: "answer", sdp: message.answer });
            modalStatusEl.dataset.status = "connecting";
            modalStatusTextEl.textContent = "NEGOTIATING";
          } else if (message.type === "candidate") {
            const candidate = message.candidate;
            await peer.addIceCandidate({
              ...candidate,
              sdpMid: candidate.sdpMid || (candidate.sdpMLineIndex == null ? "0" : undefined)
            });
          } else if (message.type === "error") {
            modalStatusEl.dataset.status = "error";
            modalStatusTextEl.textContent = "WEBRTC ERROR";
          }
        } catch (error) {
          console.error("[HACamera] Modal WebRTC error:", error);
        }
      });

      modal._modalPeerConnection = peer;
      modal._modalRemoteStream = remoteStream;
      modal._modalUnsubscribeOffer = unsubscribeOffer;
    } catch (error) {
      console.error("[HACamera] Modal WebRTC connection failed:", error);
      if (unsubscribeOffer) {
        unsubscribeOffer();
      }
      if (remoteStream) {
        remoteStream.getTracks().forEach((track) => track.stop());
      }
      if (peer) {
        peer.close();
      }
      modalStatusEl.dataset.status = "error";
      modalStatusTextEl.textContent = "WEBRTC ERROR";
    }
  }

  sendCandidate(sessionId, candidate, entityId = null) {
    window.ha.callWS({
      type: "camera/webrtc/candidate",
      entity_id: entityId || this.entity,
      session_id: sessionId,
      candidate
    }).catch(() => {});
  }
}

customElements.define("ha-camera", HACamera);
