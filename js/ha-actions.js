/**
 * Shared Home Assistant Action Executor: window.HAActions
 * Handles single commands/values, 2-state toggles, and URL opens for
 * both <ha-floorplan> clickable widgets and <ha-actions> menu items.
 */
(function (global) {
  function parseEntityRef(rawRef) {
    if (!rawRef || typeof rawRef !== "string") return { entityId: null, attribute: null };
    const pipeIdx = rawRef.indexOf("|");
    if (pipeIdx === -1) {
      return { entityId: rawRef.trim() || null, attribute: null };
    }
    return {
      entityId: rawRef.slice(0, pipeIdx).trim() || null,
      attribute: rawRef.slice(pipeIdx + 1).trim() || null
    };
  }

  function getAttrValue(stateObj, attribute) {
    if (!stateObj) return undefined;
    if (!attribute) return stateObj.state;
    const attrs = stateObj.attributes;
    if (!attrs || typeof attrs !== "object") return undefined;
    if (Object.prototype.hasOwnProperty.call(attrs, attribute)) return attrs[attribute];
    let cur = attrs;
    for (const part of String(attribute).split(".")) {
      if (cur == null || typeof cur !== "object") return undefined;
      cur = cur[part];
    }
    return cur;
  }

  function pickToggleTarget(action, stateObj, attribute = null) {
    const rawStates = Array.isArray(action.states)
      ? action.states
      : (Array.isArray(action.toggleStates) ? action.toggleStates : null);
    if (!rawStates || rawStates.length === 0) return undefined;
    const pair = rawStates.slice(0, 2);
    if (pair.length === 1) return pair[0];
    const currentRaw = getAttrValue(stateObj, attribute);
    const currentNorm = String(currentRaw ?? "").trim().toLowerCase();
    return currentNorm === String(pair[0]).trim().toLowerCase() ? pair[1] : pair[0];
  }

  function mapDomainValueToService(domain, targetValue, extraData = {}) {
    const rawStr = String(targetValue ?? "").trim();
    const norm = rawStr.toLowerCase();

    if (domain === "button" || domain === "input_button") {
      return { domain, service: "press", data: extraData };
    }
    if (domain === "scene" || domain === "script") {
      return { domain, service: norm === "off" && domain === "script" ? "turn_off" : "turn_on", data: extraData };
    }
    if (domain === "lock") {
      if (norm === "lock" || norm === "locked") return { domain, service: "lock", data: extraData };
      if (norm === "unlock" || norm === "unlocked") return { domain, service: "unlock", data: extraData };
      if (norm === "open") return { domain, service: "open", data: extraData };
    }
    if (domain === "cover") {
      if (norm === "open") return { domain, service: "open_cover", data: extraData };
      if (norm === "close" || norm === "closed") return { domain, service: "close_cover", data: extraData };
      if (norm === "stop") return { domain, service: "stop_cover", data: extraData };
      if (norm === "toggle") return { domain, service: "toggle", data: extraData };
    }
    if (domain === "climate") {
      if (norm === "off") return { domain, service: "turn_off", data: extraData };
      if (["cool", "heat", "heat_cool", "auto", "dry", "fan_only"].includes(norm)) {
        return { domain, service: "set_hvac_mode", data: { hvac_mode: norm, ...extraData } };
      }
      if (rawStr !== "" && !isNaN(Number(rawStr))) {
        return { domain, service: "set_temperature", data: { temperature: Number(rawStr), ...extraData } };
      }
    }
    if (domain === "vacuum") {
      if (["cleaning", "clean", "start"].includes(norm)) return { domain, service: "start", data: extraData };
      if (["paused", "pause"].includes(norm)) return { domain, service: "pause", data: extraData };
      if (norm === "stop") return { domain, service: "stop", data: extraData };
      if (["returning", "return_to_base", "dock", "docked"].includes(norm)) {
        return { domain, service: "return_to_base", data: extraData };
      }
      if (norm === "locate") return { domain, service: "locate", data: extraData };
    }
    if (domain === "input_select" || domain === "select") {
      return { domain, service: "select_option", data: { option: rawStr, ...extraData } };
    }
    if (domain === "input_text" || domain === "text") {
      return { domain, service: "set_value", data: { value: rawStr, ...extraData } };
    }
    if (domain === "input_number" || domain === "number") {
      return { domain, service: "set_value", data: { value: Number(rawStr), ...extraData } };
    }
    if (domain === "media_player") {
      if (norm === "play") return { domain, service: "media_play", data: extraData };
      if (norm === "pause") return { domain, service: "media_pause", data: extraData };
      if (norm === "stop") return { domain, service: "media_stop", data: extraData };
      if (norm === "play_pause") return { domain, service: "media_play_pause", data: extraData };
    }

    if (norm === "on" || norm === "true") return { domain, service: "turn_on", data: extraData };
    if (norm === "off" || norm === "false") return { domain, service: "turn_off", data: extraData };
    if (norm === "toggle") return { domain, service: "toggle", data: extraData };

    return { domain, service: rawStr || "toggle", data: extraData };
  }

  function resolveServiceCall(entityId, action, stateObj = null, attribute = null) {
    if (!entityId || !entityId.includes(".")) return null;
    const entityDomain = entityId.split(".")[0];
    const extraData = action.data || action.serviceData || {};

    if (action.service && typeof action.service === "string") {
      const [svcDomain, svcName] = action.service.includes(".")
        ? action.service.split(".", 2)
        : [entityDomain, action.service];
      return {
        domain: svcDomain,
        service: svcName,
        data: { entity_id: entityId, ...extraData }
      };
    }

    // 2-state toggle takes precedence when `states` / `toggleStates` is specified
    const toggleTarget = pickToggleTarget(action, stateObj, attribute);
    if (toggleTarget !== undefined) {
      const mapped = mapDomainValueToService(entityDomain, toggleTarget, extraData);
      return {
        domain: mapped.domain,
        service: mapped.service,
        data: { entity_id: entityId, ...mapped.data },
        targetValue: toggleTarget
      };
    }

    if (action.command !== undefined && action.command !== null && action.command !== "") {
      const cmdStr = String(action.command).trim();
      if (cmdStr.includes(".")) {
        const [svcDomain, svcName] = cmdStr.split(".", 2);
        return { domain: svcDomain, service: svcName, data: { entity_id: entityId, ...extraData } };
      }
      const cmdNorm = cmdStr.toLowerCase();
      const mapped = (cmdNorm === "on" || cmdNorm === "off" || cmdNorm === "toggle")
        ? mapDomainValueToService(entityDomain, cmdNorm, extraData)
        : { domain: entityDomain, service: cmdStr, data: extraData };
      return {
        domain: mapped.domain,
        service: mapped.service,
        data: { entity_id: entityId, ...mapped.data }
      };
    }

    const explicitValue = action.value !== undefined ? action.value : action.state;
    if (explicitValue !== undefined && explicitValue !== null) {
      const mapped = mapDomainValueToService(entityDomain, explicitValue, extraData);
      return {
        domain: mapped.domain,
        service: mapped.service,
        data: { entity_id: entityId, ...mapped.data },
        targetValue: explicitValue
      };
    }

    // Default toggle action
    const fallback = mapDomainValueToService(entityDomain, "toggle", extraData);
    return {
      domain: fallback.domain,
      service: fallback.service,
      data: { entity_id: entityId, ...fallback.data }
    };
  }

  function execute(action, context = {}) {
    if (!action || typeof action !== "object") return false;

    if (action.type === "url" || action.url) {
      const url = action.url;
      if (!url) return false;
      if (action.newTab === false && global.location?.assign) {
        global.location.assign(url);
      } else if (typeof global.open === "function") {
        global.open(url, action.target || "_blank", "noopener,noreferrer");
      }
      return true;
    }

    const explicitRef = parseEntityRef(action.entity);
    const defaultRef = parseEntityRef(context.defaultEntity);
    const entityId = explicitRef.entityId || defaultRef.entityId;
    if (!entityId) return false;

    const getState = typeof context.getState === "function"
      ? context.getState
      : (id) => global.ha?.getState?.(id) || global._stateCache?.get(id) || null;
    const stateObj = getState(entityId);
    const toggleAttribute = action.attribute || explicitRef.attribute || null;
    const call = resolveServiceCall(entityId, action, stateObj, toggleAttribute);
    if (!call || !global.ha?.callService) return false;

    global.ha.callService(call.domain, call.service, call.data);
    return true;
  }

  global.HAActions = {
    parseEntityRef,
    pickToggleTarget,
    resolveServiceCall,
    execute
  };
})(typeof window !== "undefined" ? window : globalThis);
