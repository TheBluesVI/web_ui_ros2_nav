// =======================
// ROS AMCL (MAP POSITION)
// =======================

let rosSocket = null;
let isConnected = false;
let isSubscribed = false;

const listeners = new Set();

const ROSBRIDGE_URL = "ws://localhost:9090";
const AMCL_TOPIC = "/amcl_pose";

// =======================
// CONNECT
// =======================

export function connectAmclRosbridge() {
  if (rosSocket && rosSocket.readyState === WebSocket.OPEN) {
    return rosSocket;
  }

  if (rosSocket && rosSocket.readyState === WebSocket.CONNECTING) {
    return rosSocket;
  }

  rosSocket = new WebSocket(ROSBRIDGE_URL);

  rosSocket.onopen = () => {
    isConnected = true;
    console.log("✅ Connected to rosbridge (amcl)");

    subscribeAmcl();
  };

  rosSocket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.topic !== AMCL_TOPIC || !data.msg) return;

      const msg = data.msg;

      const p = msg.pose?.pose?.position ?? {};
      const q = msg.pose?.pose?.orientation ?? {};

      const payload = {
        x: p.x ?? 0,
        y: p.y ?? 0,
        yaw: yawFromQuaternion(q),
      };

      listeners.forEach((cb) => {
        try {
          cb(payload, msg);
        } catch (err) {
          console.error("amcl listener error:", err);
        }
      });
    } catch (err) {
      console.error("❌ AMCL parse error:", err);
    }
  };

  rosSocket.onclose = () => {
    console.warn("⚠️ AMCL socket closed");
    isConnected = false;
    isSubscribed = false;
  };

  rosSocket.onerror = (err) => {
    console.error("❌ AMCL socket error:", err);
  };

  return rosSocket;
}

// =======================
// SUBSCRIBE
// =======================

function subscribeAmcl() {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN || isSubscribed) {
    return;
  }

  rosSocket.send(
    JSON.stringify({
      op: "subscribe",
      topic: AMCL_TOPIC,
      // 👉 có thể bỏ type cho an toàn
      throttle_rate: 100,
    })
  );

  console.log("📡 Subscribed /amcl_pose");
  isSubscribed = true;
}

// =======================
// UTILS
// =======================

function yawFromQuaternion(q) {
  return Math.atan2(
    2 * ((q?.w ?? 0) * (q?.z ?? 0) + (q?.x ?? 0) * (q?.y ?? 0)),
    1 - 2 * ((q?.y ?? 0) * (q?.y ?? 0) + (q?.z ?? 0) * (q?.z ?? 0))
  );
}

// =======================
// API
// =======================

export function addAmclListener(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isAmclConnected() {
  return isConnected && rosSocket?.readyState === WebSocket.OPEN;
}