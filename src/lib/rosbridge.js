let rosSocket = null;
let rosConnected = false;

const ROSBRIDGE_URL = "ws://localhost:9090";
const ROS_GOAL_TOPIC = "/goal_pose"; 
// Nếu dùng move_base kiểu cũ, đổi thành "/move_base_simple/goal"

export function connectRosbridge() {
  if (rosSocket && rosSocket.readyState === WebSocket.OPEN) {
    return rosSocket;
  }

  rosSocket = new WebSocket(ROSBRIDGE_URL);

  rosSocket.onopen = () => {
    rosConnected = true;
    console.log("Connected to rosbridge:", ROSBRIDGE_URL);
  };

  rosSocket.onclose = () => {
    rosConnected = false;
    console.log("Disconnected from rosbridge");
  };

  rosSocket.onerror = (error) => {
    rosConnected = false;
    console.error("Rosbridge websocket error:", error);
  };

  return rosSocket;
}

export function isRosConnected() {
  return rosConnected && rosSocket?.readyState === WebSocket.OPEN;
}

export function advertiseGoalTopic() {
  if (!isRosConnected()) {
    throw new Error("Rosbridge is not connected");
  }

  rosSocket.send(
    JSON.stringify({
      op: "advertise",
      topic: ROS_GOAL_TOPIC,
      type: "geometry_msgs/PoseStamped",
    })
  );
}

function nowRosTime() {
  const now = Date.now();
  const secs = Math.floor(now / 1000);
  const nsecs = (now % 1000) * 1_000_000;

  return { secs, nsecs };
}

export function parsePosition(position) {
  const [xRaw, yRaw] = String(position).split(",");
  const x = Number(xRaw);
  const y = Number(yRaw);

  if (Number.isNaN(x) || Number.isNaN(y)) {
    throw new Error(`Invalid position format: ${position}`);
  }

  return { x, y };
}

export function publishGoalPose({
  position,
  frameId = "map",
  orientation = { x: 0, y: 0, z: 0, w: 1 },
}) {
  if (!isRosConnected()) {
    throw new Error("Rosbridge is not connected");
  }

  const { x, y } = parsePosition(position);

  const msg = {
    op: "publish",
    topic: ROS_GOAL_TOPIC,
    msg: {
      header: {
        stamp: nowRosTime(),
        frame_id: frameId,
      },
      pose: {
        position: {
          x,
          y,
          z: 0,
        },
        orientation,
      },
    },
  };

  rosSocket.send(JSON.stringify(msg));
}