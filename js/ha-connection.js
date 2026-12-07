/**
 * Zero-dependency Home Assistant WebSocket client.
 * Connects directly to Home Assistant's WebSocket API (/api/websocket).
 * Handles authentication, initial state sync, live delta updates,
 * automatic reconnect, and mock simulator fallback.
 */
class HAConnection {
  constructor() {
    this.ws = null;
    this.msgId = 1;
    this.states = new Map();
    this.pendingRequests = new Map();
    this.eventHandlers = new Map();
    this.connected = false;
    this.reconnectTimer = null;
    this.reconnectDelay = 2000;
    this.heartbeatTimer = null;
    this.heartbeatTimeout = null;
  }

  init() {
    if (window.CONFIG.useMock) {
      console.log("[HAConnection] Running in MOCK mode.");
      this._startMockSimulator();
      return;
    }

    this._connect();
  }

  _connect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    // Normalize URL and replace http/https with ws/wss
    const cleanUrl = window.CONFIG.haUrl.replace(/\/+$/, "").replace(/^http/, "ws");
    const wsUrl = `${cleanUrl}/api/websocket`;

    console.log(`[HAConnection] Connecting to ${wsUrl}...`);

    try {
      this.ws = new WebSocket(wsUrl);
    } catch (err) {
      console.error("[HAConnection] WebSocket init error:", err);
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      console.log("[HAConnection] WebSocket opened.");
    };

    this.ws.onmessage = (event) => {
      this._handleMessage(JSON.parse(event.data));
    };

    this.ws.onclose = () => {
      console.warn("[HAConnection] WebSocket connection closed.");
      this._setDisconnected();
      this._scheduleReconnect();
    };

    this.ws.onerror = (err) => {
      console.error("[HAConnection] WebSocket error:", err);
    };
  }

  _handleMessage(msg) {
    if (msg.type === "auth_required") {
      this.ws.send(JSON.stringify({
        type: "auth",
        access_token: window.CONFIG.haToken
      }));
      return;
    }

    if (msg.type === "auth_ok") {
      console.log("[HAConnection] Authenticated successfully with Home Assistant!");
      this.connected = true;
      this.reconnectDelay = 2000;
      this._startHeartbeat();
      window.dispatchEvent(new CustomEvent("ha-connected"));

      // Request initial entity states
      this._sendMessage({ type: "get_states" }, (result) => {
        if (Array.isArray(result)) {
          for (const stateObj of result) {
            this.states.set(stateObj.entity_id, stateObj);
          }
          window.dispatchEvent(new CustomEvent("ha-initial-states", {
            detail: { states: this.states }
          }));
        }
      });

      // Subscribe to live state updates
      this._sendMessage({
        type: "subscribe_events",
        event_type: "state_changed"
      });
      return;
    }

    if (msg.type === "auth_invalid") {
      console.error("[HAConnection] Authentication failed:", msg.message);
      this._setDisconnected("Authentication failed. Please verify token in config.js");
      return;
    }

    if (msg.type === "pong") {
      const handler = this.pendingRequests.get(msg.id);
      if (handler) {
        this.pendingRequests.delete(msg.id);
        if (typeof handler === "function") handler(msg);
        else handler.resolve(msg);
      }
      return;
    }

    if (msg.type === "result") {
      const handler = this.pendingRequests.get(msg.id);
      if (handler) {
        this.pendingRequests.delete(msg.id);
        if (msg.success) {
          if (typeof handler === "function") {
            handler(msg.result);
          } else {
            handler.resolve(msg.result);
          }
        } else {
          console.error("[HAConnection] Request error:", msg.error);
          if (typeof handler !== "function") {
            handler.reject(new Error(msg.error?.message || "Home Assistant request failed"));
          }
        }
      }
      return;
    }

    if (msg.type === "event") {
      this.eventHandlers.get(msg.id)?.(msg.event);
    }

    if (msg.type === "event" && msg.event?.event_type === "state_changed") {
      const { entity_id, new_state } = msg.event.data;
      if (new_state) {
        this.states.set(entity_id, new_state);
        window.dispatchEvent(new CustomEvent("ha-state-changed", {
          detail: { entity_id, new_state }
        }));
      }
    }
  }

  _sendMessage(payload, callback) {
    const id = this.msgId++;
    payload.id = id;
    if (callback) {
      this.pendingRequests.set(id, callback);
    }
    this.ws.send(JSON.stringify(payload));
  }

  callWS(payload) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("WebSocket is not open"));
    }
    return new Promise((resolve, reject) => {
      const id = this.msgId++;
      payload.id = id;
      this.pendingRequests.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(payload));
    });
  }

  subscribeMessage(payload, onEvent) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("WebSocket is not open"));
    }
    return new Promise((resolve, reject) => {
      const id = this.msgId++;
      payload.id = id;
      this.eventHandlers.set(id, onEvent);
      this.pendingRequests.set(id, {
        resolve: () => resolve(() => {
          this.eventHandlers.delete(id);
          if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
            this._sendMessage({ type: "unsubscribe_events", subscription: id });
          }
        }),
        reject: (error) => {
          this.eventHandlers.delete(id);
          reject(error);
        }
      });
      this.ws.send(JSON.stringify(payload));
    });
  }

  _startHeartbeat() {
    this._stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.heartbeatTimeout = setTimeout(() => {
        console.warn("[HAConnection] WebSocket heartbeat timed out; closing.");
        try { this.ws?.close(); } catch (_err) {}
      }, 10000);
      this.callWS({ type: "ping" })
        .then(() => {
          if (this.heartbeatTimeout) {
            clearTimeout(this.heartbeatTimeout);
            this.heartbeatTimeout = null;
          }
        })
        .catch(() => {});
    }, 30000);
  }

  _stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }
  }

  _scheduleReconnect() {
    if (window.CONFIG.useMock) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 30000);
      this._connect();
    }, this.reconnectDelay);
  }

  _setDisconnected(reason = "Disconnected") {
    this.connected = false;
    this._stopHeartbeat();
    for (const [, handler] of this.pendingRequests) {
      if (typeof handler !== "function" && handler.reject) {
        handler.reject(new Error(reason));
      }
    }
    this.pendingRequests.clear();
    this.eventHandlers.clear();
    window.dispatchEvent(new CustomEvent("ha-disconnected", { detail: { reason } }));
  }

  getState(entityId) {
    return this.states.get(entityId) || null;
  }

  callService(domain, service, serviceData = {}) {
    if (window.CONFIG.useMock) {
      console.log(`[MOCK Service Call] ${domain}.${service}:`, serviceData);
      this._mockServiceCall(domain, service, serviceData);
      return;
    }

    if (!this.connected) {
      console.warn("[HAConnection] Cannot call service - not connected.");
      return;
    }

    this._sendMessage({
      type: "call_service",
      domain,
      service,
      service_data: serviceData
    });
  }

  // --- Mock Mode Simulator ---
  _startMockSimulator() {
    this.connected = true;
    window.dispatchEvent(new CustomEvent("ha-connected"));

    if (window.MockData) {
      for (const [entityId, stateObj] of Object.entries(window.MockData.initialStates)) {
        this.states.set(entityId, stateObj);
      }

      window.dispatchEvent(new CustomEvent("ha-initial-states", {
        detail: { states: this.states }
      }));

      // Start realistic periodic simulation
      window.MockData.startSimulation((entity_id, new_state) => {
        this.states.set(entity_id, new_state);
        window.dispatchEvent(new CustomEvent("ha-state-changed", {
          detail: { entity_id, new_state }
        }));
      });
    }
  }

  _mockServiceCall(domain, service, serviceData) {
    const entityId = serviceData.entity_id;
    if (!entityId) return;

    const current = this.states.get(entityId) || { entity_id: entityId, state: "off", attributes: {} };
    let nextState = current.state;

    if (service === "turn_on") nextState = "on";
    else if (service === "turn_off") nextState = "off";
    else if (service === "toggle") nextState = (current.state === "on" ? "off" : "on");
    else if (service === "select_option") nextState = serviceData.option;

    const updated = {
      ...current,
      state: nextState,
      last_changed: new Date().toISOString()
    };
    this.states.set(entityId, updated);
    window.dispatchEvent(new CustomEvent("ha-state-changed", {
      detail: { entity_id: entityId, new_state: updated }
    }));
  }
}

// Global singleton instance
window.ha = new HAConnection();
