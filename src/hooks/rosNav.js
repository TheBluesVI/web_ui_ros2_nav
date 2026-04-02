// src/hooks/rosNav.js

let rosSocket = null;
let isConnected = false;
let isGoalAdvertised = false;
let isNavStatusSubscribed = false;

const statusListeners = new Set();

const ROSBRIDGE_URL = "ws://localhost:9090";
const GOAL_TOPIC = "/goal_pose";
const NAV_STATUS_TOPIC = "/navigate_to_pose/_action/status";

let waitingNav = null;
let lastNavStatus = null;
let pendingSucceeded = false;

// ----------------- CONNECT -----------------

export function connectRosbridge() {
  if (rosSocket && rosSocket.readyState === WebSocket.OPEN) {
    return rosSocket;
  }

  rosSocket = new WebSocket(ROSBRIDGE_URL);

  rosSocket.onopen = () => {
    isConnected = true;
    advertiseGoalTopic();
    subscribeNavStatusTopic();
  };

  rosSocket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);

      if (data.topic === NAV_STATUS_TOPIC && data.msg?.status_list?.length) {
        const latestStatus =
          data.msg.status_list[data.msg.status_list.length - 1].status;

        lastNavStatus = latestStatus;

        statusListeners.forEach((listener) => {
          listener(latestStatus, data.msg);
        });

        if (latestStatus === 4) {
          if (waitingNav) {
            waitingNav.resolve();
            waitingNav = null;
            pendingSucceeded = false;
          } else {
            pendingSucceeded = true; // buffer lại nếu chưa có ai chờ
          }
        }

        if (latestStatus === 5 || latestStatus === 6) {
          pendingSucceeded = false;
          if (waitingNav) {
            waitingNav.reject(new Error("Navigation failed"));
            waitingNav = null;
          }
        }
      }
    } catch (error) {
      console.error("Rosbridge parse error:", error);
    }
  };

  rosSocket.onclose = () => {
    isConnected = false;
    isGoalAdvertised = false;
    isNavStatusSubscribed = false;
  };

  rosSocket.onerror = (error) => {
    console.error("Rosbridge error:", error);
  };

  return rosSocket;
}

export function isRosbridgeConnected() {
  return isConnected && rosSocket?.readyState === WebSocket.OPEN;
}

export function getLastNavStatus() {
  return lastNavStatus;
}

// ----------------- NAV WAIT -----------------

export function waitForNavDone(timeoutMs = 10000) {
  if (waitingNav) {
    waitingNav.reject(new Error("Interrupted by new goal"));
    waitingNav = null;
  }

  // SUCCEEDED đã đến trước → resolve ngay
  if (pendingSucceeded) {
    pendingSucceeded = false;
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (waitingNav) {
        waitingNav = null;
        resolve();
      }
    }, timeoutMs);

    waitingNav = {
      resolve: () => { clearTimeout(timer); resolve(); },
      reject:  (err) => { clearTimeout(timer); reject(err); },
    };
  });
}

// ----------------- RESET PENDING -----------------

export function resetPendingNav() {
  pendingSucceeded = false;
  if (waitingNav) {
    waitingNav.reject(new Error("Navigation reset"));
    waitingNav = null;
  }
}

// ----------------- ROS TOPIC -----------------

function advertiseGoalTopic() {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN || isGoalAdvertised) return;

  rosSocket.send(JSON.stringify({
    op: "advertise",
    topic: GOAL_TOPIC,
    type: "geometry_msgs/msg/PoseStamped",
  }));

  isGoalAdvertised = true;
}

function subscribeNavStatusTopic() {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN || isNavStatusSubscribed) return;

  rosSocket.send(JSON.stringify({
    op: "subscribe",
    topic: NAV_STATUS_TOPIC,
    type: "action_msgs/msg/GoalStatusArray",
    // Đã xóa throttle_rate: 200 ở đây để không bị miss gói tin SUCCEEDED
  }));

  isNavStatusSubscribed = true;
}

// ----------------- GOAL -----------------

function nowRosTime() {
  const now = Date.now();
  return {
    sec: Math.floor(now / 1000),
    nanosec: (now % 1000) * 1000000,
  };
}

export function parsePosition(position) {
  const [xRaw, yRaw] = String(position).split(",");
  const x = Number(xRaw);
  const y = Number(yRaw);

  if (Number.isNaN(x) || Number.isNaN(y)) {
    throw new Error(`Invalid position: ${position}`);
  }

  return { x, y };
}

export function sendGoalPose({
  position,
  frameId = "map",
  orientation = { x: 0, y: 0, z: 0, w: 1 },
}) {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN) {
    throw new Error("Rosbridge not connected");
  }

  // THÊM MỚI: Reset lại các pending cũ trước khi cấp lệnh mới
  resetPendingNav();

  advertiseGoalTopic();

  const { x, y } = parsePosition(position);

  rosSocket.send(JSON.stringify({
    op: "publish",
    topic: GOAL_TOPIC,
    msg: {
      header: { frame_id: frameId, stamp: nowRosTime() },
      pose: {
        position: { x, y, z: 0 },
        orientation,
      },
    },
  }));
}

// ----------------- MULTI WAYPOINT -----------------

export async function runWaypointList(waypoints) {
  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    sendGoalPose({ position: wp, frameId: "map" });
    await new Promise((r) => setTimeout(r, 200));
    await waitForNavDone();
  }
}

// ----------------- LISTENER -----------------

export function addNavStatusListener(callback) {
  statusListeners.add(callback);
  return () => { statusListeners.delete(callback); };
}

// ----------------- EMERGENCY STOP -----------------

export function stopNavigation() {
  if (!rosSocket || rosSocket.readyState !== WebSocket.OPEN) return;

  // 1. Gửi lệnh Hủy (Cancel All Goals) xuống ROS 2 Action Server
  rosSocket.send(JSON.stringify({
    op: "call_service",
    service: "/navigate_to_pose/_action/cancel_goal",
    type: "action_msgs/srv/CancelGoal",
    args: {
      goal_info: {
        goal_id: {
          // Mảng 16 số 0 đại diện cho lệnh "Hủy toàn bộ các mục tiêu đang chạy"
          uuid: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] 
        }
      }
    }
  }));

  // 2. Ép các Promise đang waitForNavDone() trên giao diện văng ra lỗi 
  // để vòng lặp dừng lại ngay lập tức
  resetPendingNav();
}