import "./StationForm.css";
import { useEffect, useMemo, useState } from "react";
import { useStations } from "../context/StationsContext";
// Import đầy đủ các hàm từ rosNav, bao gồm cả stopNavigation
import { sendGoalPose, waitForNavDone, stopNavigation } from "../hooks/rosNav"; 

export default function StationForm() {
  const {
    stations,
    updateStationPosition,
    goStation,
    resetStatus,
    runAutoStations,
  } = useStations();

  const [name, setName] = useState("");
  const [showEditor, setShowEditor] = useState(false);
  const [editorName, setEditorName] = useState("");
  const [editorPosition, setEditorPosition] = useState("");

  useEffect(() => {
    if (!name && stations.length > 0) {
      setName(stations[0].name);
    }

    if (name && stations.length > 0) {
      const stillExists = stations.some((item) => item.name === name);
      if (!stillExists) {
        setName(stations[0].name);
      }
    }

    if (stations.length === 0) {
      setName("");
    }
  }, [stations, name]);

  const currentStation = useMemo(
    () => stations.find((item) => item.name === name),
    [stations, name]
  );

  const openEditor = () => {
    const found = stations.find((item) => item.name === name);

    setEditorName(found?.name || "");
    setEditorPosition(found?.position || "");
    setShowEditor(true);
  };

  const closeEditor = () => setShowEditor(false);

  const handleEditorSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = editorName.trim();
    const trimmedPosition = editorPosition.trim();

    if (!trimmedName || !trimmedPosition) return;

    try {
      await updateStationPosition({
        name: trimmedName,
        position: trimmedPosition,
      });

      setName(trimmedName);
      setShowEditor(false);
      alert(`Đã lưu điểm ${trimmedName}`);
    } catch (error) {
      alert(error.message || "Không lưu được");
    }
  };

  const handleGo = async () => {
    const current = stations.find((item) => item.name === name);
    if (!current) return alert("Chưa có station");

    try {
      // Bắn lệnh chạy xe
      sendGoalPose({
        position: current.position,
        frameId: "map",
        orientation: { x: 0, y: 0, z: 0, w: 1 },
      });

      // Chờ xe báo tới đích (nếu ở sẵn đích sẽ pass qua ngay lập tức)
      await Promise.all([
        goStation({ name: current.name }), 
        waitForNavDone(30000) // Đợi tối đa 30s để xe chạy
      ]);

      alert(`Đã hoàn thành di chuyển đến: ${name}`);
    } catch (err) {
      console.error("Lỗi khi Go:", err);
      // Bắt lỗi nếu người dùng bấm nút E-Stop
      if (err.message === "Navigation reset") {
        console.log("Đã hủy lệnh Go do kích hoạt E-Stop");
      } else {
        alert("Lệnh di chuyển bị gián đoạn, lỗi hoặc quá thời gian!");
      }
    }
  };

  const handleAuto = async () => {
    if (stations.length === 0) return alert("Chưa có station");

    try {
      await runAutoStations();
      alert("Auto xong");
    } catch (err) {
      // Bắt lỗi nếu người dùng bấm nút E-Stop
      if (err.message === "Navigation reset") {
        console.log("Tiến trình Auto đã bị dừng do kích hoạt E-Stop");
      } else {
        alert("Auto lỗi");
      }
    }
  };

  const handleReset = async () => {
    try {
      await resetStatus();
      window.location.reload();
    } catch {
      alert("Reset lỗi");
    }
  };

  // Hàm xử lý khi bấm nút Emergency Stop
  const handleStop = async () => {
    stopNavigation();
    alert("🛑 ĐÃ KÍCH HOẠT DỪNG KHẨN CẤP (E-STOP)!");
    
    try {
      await resetStatus();
    } catch (error) {
      console.error("Không thể reset status sau E-Stop:", error);
    }
  };

  return (
    <>
      {/* CARD CHÍNH */}
      <div className="card">
        <div style={{ marginBottom: '20px', borderBottom: '1px solid var(--border-color-light)', paddingBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--text-main)' }}>Station Control</h2>
        </div>

        <div className="station-form">
          {/* SELECT STATION */}
          <div className="form-group">
            <label>Select Target Station</label>
            <select
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="station-input"
            >
              {stations.length === 0 ? (
                <option value="">Chưa có station</option>
              ) : (
                stations.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* PREVIEW BOX */}
          <div style={{ background: 'var(--bg-body)', padding: '16px', borderRadius: 'var(--radius-sm)', fontSize: '14px', border: '1px solid var(--border-color-light)', marginBottom: '12px' }}>
            <div style={{ marginBottom: '8px' }}><b>Station:</b> {name || "—"}</div>
            <div style={{ marginBottom: '8px' }}>
              <b>Status:</b> <span style={{ color: currentStation?.status === 'Success' ? 'var(--success)' : 'inherit' }}>{currentStation?.status || "—"}</span>
            </div>
            <div><b>Position:</b> {currentStation?.position || "—"}</div>
          </div>

          {/* ACTIONS */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
            <button className="btn-submit" onClick={openEditor} style={{ marginTop: 0 }}>
              Set Point
            </button>

            <button 
              className="btn-submit" 
              onClick={handleGo} 
              style={{ marginTop: 0, background: 'var(--success)', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)' }}
            >
              Go to Station
            </button>

            <button 
              className="btn-submit" 
              onClick={handleAuto} 
              style={{ marginTop: 0, background: '#8b5cf6', boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)' }}
            >
              Auto Route
            </button>

            <button 
              className="btn-submit" 
              onClick={handleReset} 
              style={{ marginTop: 0, background: 'var(--text-sub)', boxShadow: '0 4px 12px rgba(107, 127, 144, 0.25)' }}
            >
              Reset
            </button>
          </div>

          {/* NÚT E-STOP */}
          <button 
            className="btn-submit" 
            onClick={handleStop} 
            style={{ 
              width: '100%', 
              marginTop: 0, 
              background: '#ef4444', 
              color: 'white',
              fontWeight: 'bold',
              fontSize: '16px',
              padding: '12px',
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)' 
            }}
          >
            🛑 EMERGENCY STOP
          </button>
        </div>
      </div>

      {/* MODAL EDITOR */}
      {showEditor && (
        <div 
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.4)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, padding: '16px' }} 
          onClick={closeEditor}
        >
          <div 
            style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: 'var(--radius-lg)', width: '100%', maxWidth: '400px', boxShadow: '0 20px 60px rgba(0,0,0,0.18)' }} 
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 20px 0', color: 'var(--text-main)', fontSize: '18px' }}>Set Station Position</h3>

            <form onSubmit={handleEditorSubmit} className="station-form">
              <div className="form-group">
                <label>Station Name</label>
                <input
                  className="station-input"
                  value={editorName}
                  onChange={(e) => setEditorName(e.target.value)}
                  placeholder="Ví dụ: Station A"
                  required
                />
              </div>

              <div className="form-group">
                <label>Coordinates (X, Y)</label>
                <input
                  className="station-input"
                  value={editorPosition}
                  onChange={(e) => setEditorPosition(e.target.value)}
                  placeholder="Ví dụ: 1.5, -2.0"
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="submit" className="btn-submit" style={{ flex: 1, marginTop: 0 }}>
                  Save Point
                </button>
                <button
                  type="button"
                  className="btn-submit"
                  onClick={closeEditor}
                  style={{ flex: 1, marginTop: 0, background: '#e2e8f0', color: '#475569', boxShadow: 'none' }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}