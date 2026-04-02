import "./RobotStatusCard.css";
import { useEffect, useState } from "react";
import {
  connectRosbridge as connectOdom,
  addOdomListener,
} from "../hooks/rosOdom";

import {
  connectAmclRosbridge,
  addAmclListener,
} from "../hooks/rosAmcl";

const MAX_LINEAR_SPEED = 2.0; // m/s
const MAX_ANGULAR_SPEED = 2.0; // rad/s

// COMPONENT CON: Vẽ Đồng Hồ Kim (SVG)
const SpeedometerGauge = ({ label, value, unit, percent, colorVar }) => {
  const angle = (percent / 100) * 180 - 90;
  const dashOffset = 125.6 - (percent / 100) * 125.6;

  return (
    <div className="gauge-container">
      <div className="gauge-label">{label}</div>
      
      {/* VẼ SVG ĐỒNG HỒ */}
      <svg viewBox="0 0 100 55" className="gauge-svg">
        {/* Đường vòng cung nền */}
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="var(--border-color)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Đường vòng cung màu (Chạy theo phần trăm tốc độ) */}
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke={`var(${colorVar})`}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray="125.6"
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 0.15s ease-out" }}
        />
        
        {/* KIM ĐỒNG HỒ */}
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50px 50px", transition: "transform 0.15s ease-out" }}>
          <polygon points="47,50 53,50 50,15" fill={`var(${colorVar})`} />
          <circle cx="50" cy="50" r="4.5" fill={`var(${colorVar})`} />
          <circle cx="50" cy="50" r="2" fill="var(--bg-card)" />
        </g>
      </svg>

      <div className="gauge-value" style={{ color: `var(${colorVar})` }}>
        {value.toFixed(2)} <span className="gauge-unit">{unit}</span>
      </div>
    </div>
  );
};

export default function RobotStatusCard() {
  const [robot, setRobot] = useState({
    x: 0,
    y: 0,
    linearX: 0,
    angularZ: 0,
  });
  
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    connectOdom();
    connectAmclRosbridge();
    setIsConnected(true);

    const removeAmcl = addAmclListener((data) => {
      setRobot((prev) => ({ ...prev, x: data?.x ?? 0, y: data?.y ?? 0 }));
    });

    const removeOdom = addOdomListener((data) => {
      setRobot((prev) => ({ ...prev, linearX: data?.linearX ?? 0, angularZ: data?.angularZ ?? 0 }));
    });

    return () => {
      removeAmcl();
      removeOdom();
      setIsConnected(false);
    };
  }, []);

  // Tính toán phần trăm (Giới hạn từ 0 -> 100%)
  const linearPercent = Math.min((Math.abs(robot.linearX) / MAX_LINEAR_SPEED) * 100, 100);
  const angularPercent = Math.min((Math.abs(robot.angularZ) / MAX_ANGULAR_SPEED) * 100, 100);

  return (
    <div className="status-card-container">
      {/* HEADER */}
      <div className="status-card-header">
        <h2 className="status-title">Robot Status</h2>
        <div className={`status-indicator ${isConnected ? "online" : ""}`}>
          <span className={`dot ${isConnected ? "online" : "offline"}`}></span>
          {isConnected ? "Connected" : "Disconnected"}
        </div>
      </div>

      {/* PHẦN 1: TỌA ĐỘ (X, Y) */}
      <div className="telemetry-grid">
        <div className="telemetry-item">
          <div className="telemetry-label">Position X</div>
          <div className="telemetry-value">{robot.x.toFixed(2)} m</div>
        </div>

        <div className="telemetry-item">
          <div className="telemetry-label">Position Y</div>
          <div className="telemetry-value">{robot.y.toFixed(2)} m</div>
        </div>
      </div>

      {/* PHẦN 2: SPEEDOMETER (KIM ĐỒNG HỒ) */}
      <div className="gauge-grid">
        <SpeedometerGauge 
          label="Linear Vel" 
          value={robot.linearX} 
          unit="m/s" 
          percent={linearPercent} 
          colorVar="--primary" 
        />
        <SpeedometerGauge 
          label="Angular Vel" 
          value={robot.angularZ} 
          unit="rad/s" 
          percent={angularPercent} 
          colorVar="--purple" 
        />
      </div>
    </div>
  );
}