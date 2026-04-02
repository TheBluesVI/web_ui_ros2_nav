// =======================
// ROS ODOM (POSITION + VELOCITY)
// =======================

let rosSocket = null;
let isConnected = false;
let isSubscribed = false;

const listeners = new Set();

const ROSBRIDGE_URL = "ws://localhost:9090";
const ODOM_TOPIC = "/odom";

// =======================
// CONNECT
// =======================

export function connectRosbridge() {
  if (rosSocket && rosSocket.readyState === WebSocket.OPEN) {
    return rosSocket;
  }

  if (rosSocket && rosSocket.readyState === WebSocket.CONNECTING) {
    return rosSocket;
  }

  rosSocket = new WebSocket(ROSBRIDGE_URL);

  rosSocket.onopen = () => {
    isConnected = true;
    console.log("✅ Connected to rosbridge (odom)");

    subscribeOdom();
  };

  rosSocket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.topic !== ODOM_TOPIC || !data.msg) return;

      const msg = data.msg;

      const p = msg.pose?.pose?.position ?? {};
      const q = msg.pose?.pose?.orientation ?? {};
      const twist = msg.twist?.twist ?? {};

      const payload = {
        x: p.x ?? 0,
        y: p.y ?? 0,
        z: p.z ?? 0,
        yaw: yawFromQuaternion(q),

        // ✅ velocity THỰC
        linearX: twist.linear?.x ?? 0,
        angularZ: twist.angular?.z ?? 0,
      };

      listeners.forEach((cb) => {
        try {
          cb(payload, msg);
        } catch (err) {
          console.error("listener error:", err);
        }
      });
    } catch (err) {
      console.error("❌ parse error:", err);
    }
  };

  rosSocket.onclose = () => {
    console.warn("⚠️ Socket closed");
    isConnected = false;
    isSubscribed = false;
  };

  rosSocket.onerror = (err) => {
    console.error("❌ Socket error:", err);
  };

  return rosSocket;
}

// =======================
// SUBSCRIBE
// =======================

function subscribeOdom() {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN || isSubscribed) {
    return;
  }

  rosSocket.send(
    JSON.stringify({
      op: "subscribe",
      topic: ODOM_TOPIC,
      throttle_rate: 100,
    })
  );

  console.log("📡 Subscribed /odom");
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

export function addOdomListener(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isRosConnected() {
  return isConnected && rosSocket?.readyState === WebSocket.OPEN;
}