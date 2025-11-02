// src/services/api.js
// API Integration Service for connecting to Python Flask backend (Socket.IO client)

import { io } from "socket.io-client";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const WS_BASE = import.meta.env.VITE_WS_URL || "http://localhost:5000"; // note: http(s) for socket.io-client

/**
 * Fetch helpers (unchanged)
 */
export const fetchAttackData = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/attacks/recent`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch attack data");
    return await response.json();
  } catch (error) {
    console.error("Error fetching attack data:", error);
    return null;
  }
};

export const fetchStatistics = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/statistics`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch statistics");
    return await response.json();
  } catch (error) {
    console.error("Error fetching statistics:", error);
    return null;
  }
};

export const fetchAttackTypeDistribution = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/attacks/distribution`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch attack distribution");
    return await response.json();
  } catch (error) {
    console.error("Error fetching attack distribution:", error);
    return null;
  }
};

export const fetchTrafficData = async (timeRange = "24h") => {
  try {
    const response = await fetch(`${API_BASE_URL}/traffic?range=${timeRange}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    if (!response.ok) throw new Error("Failed to fetch traffic data");
    return await response.json();
  } catch (error) {
    console.error("Error fetching traffic data:", error);
    return null;
  }
};

export const predictAttack = async (packetData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(packetData),
    });
    if (!response.ok) throw new Error("Failed to get prediction");
    return await response.json();
  } catch (error) {
    console.error("Error predicting attack:", error);
    return null;
  }
};

/**
 * Socket.IO connection for real-time updates
 *
 * onMessage expects the same shape you used before: an object with `type` field
 * e.g. { type: 'new_attack', attack: {...} } or { type: 'stats_update', stats: {...} }
 *
 * Returns an object with `close()` to disconnect.
 */
export const connectWebSocket = (onMessage) => {
  // socket.io-client will automatically attempt reconnects by default
  const socket = io(WS_BASE, {
    transports: ["websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
  });

  socket.on("connect", () => {
    console.log("✅ Socket.IO connected");
    // notify caller that connection succeeded (preserves previous contract)
    onMessage({ type: "connection_response", status: "connected" });
  });

  socket.on("disconnect", (reason) => {
    console.log("❌ Socket.IO disconnected:", reason);
    onMessage({ type: "connection_response", status: "disconnected" });
  });

  socket.on("connect_error", (err) => {
    console.warn("Socket.IO connect_error:", err);
    onMessage({ type: "connection_response", status: "error", error: err?.message || err });
  });

  // server events (these names match your backend emits)
  socket.on("new_attack", (payload) => {
    // backend emits { type: 'new_attack', attack: {...} } — handle both if backend sends object or raw
    if (payload && payload.type === "new_attack") {
      onMessage(payload);
    } else {
      onMessage({ type: "new_attack", attack: payload });
    }
  });

  socket.on("stats_update", (payload) => {
    // backend may emit { type: 'stats_update', data: {...} } or raw stats
    if (payload && payload.type === "stats_update") {
      onMessage(payload);
    } else {
      onMessage({ type: "stats_update", stats: payload.data || payload });
    }
  });

  socket.on("attack_distribution_update", (payload) => {
    onMessage({ type: "attack_distribution_update", distribution: payload });
  });

  socket.on("traffic_update", (payload) => {
    onMessage({ type: "traffic_update", traffic: payload });
  });

  // fallback raw messages (in case backend sends plain JSON text)
  socket.on("message", (raw) => {
    try {
      const d = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (d && d.type) onMessage(d);
    } catch (e) {
      // ignore
    }
  });

  return {
    close: () => {
      if (socket && socket.connected) socket.disconnect();
    },
    socket, // exported for advanced usage (optional)
  };
};
