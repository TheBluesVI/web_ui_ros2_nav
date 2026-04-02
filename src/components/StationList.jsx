import "./StationList.css";
import { useStations } from "../context/StationsContext";

export default function StationList() {
  const {
    stations,
    currentStation,
    reorderStations,
    deleteStation,
    clearStations,
  } = useStations();

  const isAutoRunning = currentStation !== null;

  const moveItem = (index, direction) => {
    if (isAutoRunning) return;

    const target = index + direction;
    if (target < 0 || target >= stations.length) return;

    const next = [...stations];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);

    reorderStations(next);
  };

  const handleDelete = (name) => {
    if (isAutoRunning) return;
    deleteStation(name);
  };

  const handleClearAll = () => {
    if (isAutoRunning) return;

    if (window.confirm("Xóa toàn bộ station? Hành động này không thể hoàn tác.")) {
      clearStations();
    }
  };

  return (
    <div className="card">
      {/* HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--text-main)' }}>Station List</h2>

        <button
          onClick={handleClearAll}
          disabled={isAutoRunning || stations.length === 0}
          style={{
            padding: '8px 16px',
            background: (isAutoRunning || stations.length === 0) ? '#f1f5f9' : '#fee2e2',
            color: (isAutoRunning || stations.length === 0) ? '#94a3b8' : 'var(--danger)',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            fontWeight: '600',
            fontSize: '13px',
            cursor: (isAutoRunning || stations.length === 0) ? 'not-allowed' : 'pointer',
            transition: 'var(--transition)'
          }}
        >
          Delete All
        </button>
      </div>

      {/* WARNING BOX (Hiển thị khi Auto đang chạy) */}
      {isAutoRunning && (
        <div style={{ background: '#fffbeb', color: '#b45309', padding: '12px 16px', borderRadius: 'var(--radius-sm)', marginBottom: '16px', fontSize: '13px', fontWeight: '600', border: '1px solid #fef3c7' }}>
          ⚠️ Auto Routing is active... Editing is temporarily locked.
        </div>
      )}

      {/* BẢNG DỮ LIỆU */}
      <div className="station-table-wrapper">
        {stations.length === 0 ? (
          <div className="empty-table-state">
            Chưa có trạm nào được lưu. Hãy thêm trạm ở form bên trên.
          </div>
        ) : (
          <table className="station-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>#</th>
                <th style={{ width: '25%' }}>Name</th>
                <th style={{ width: '30%' }}>Position (X, Y)</th>
                <th style={{ width: '15%' }}>Status</th>
                <th style={{ width: '15%', textAlign: 'center' }}>Order</th>
                <th style={{ width: '10%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {stations.map((station, index) => {
                const isNavigating = station.name === currentStation;
                const isActive = station.status === "on";
                const showOn = isAutoRunning ? isNavigating : isActive;

                const pos =
                  typeof station.position === "object"
                    ? `${station.position.x}, ${station.position.y}`
                    : station.position;

                return (
                  <tr
                    key={station.name}
                    className={showOn ? "active-row" : ""}
                  >
                    <td>{index + 1}</td>
                    <td style={{ fontWeight: '600' }}>{station.name}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-sub)' }}>{pos}</td>

                    {/* STATUS BADGE */}
                    <td>
                      <span
                        className={`status-badge ${
                          showOn ? "status-running" : "status-pending"
                        }`}
                      >
                        {showOn ? "ACTIVE" : "STANDBY"}
                      </span>
                    </td>

                    {/* ORDER BUTTONS */}
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: '4px', background: 'var(--bg-body)', padding: '4px', borderRadius: '6px' }}>
                        <button
                          onClick={() => moveItem(index, -1)}
                          disabled={index === 0 || isAutoRunning}
                          style={{
                            border: 'none', background: 'transparent', padding: '4px 8px', cursor: (index === 0 || isAutoRunning) ? 'not-allowed' : 'pointer', color: (index === 0 || isAutoRunning) ? '#cbd5e1' : 'var(--text-main)', borderRadius: '4px'
                          }}
                          title="Move Up"
                        >
                          ▲
                        </button>
                        <button
                          onClick={() => moveItem(index, 1)}
                          disabled={index === stations.length - 1 || isAutoRunning}
                          style={{
                            border: 'none', background: 'transparent', padding: '4px 8px', cursor: (index === stations.length - 1 || isAutoRunning) ? 'not-allowed' : 'pointer', color: (index === stations.length - 1 || isAutoRunning) ? '#cbd5e1' : 'var(--text-main)', borderRadius: '4px'
                          }}
                          title="Move Down"
                        >
                          ▼
                        </button>
                      </div>
                    </td>

                    {/* DELETE ACTION */}
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="action-btn"
                        onClick={() => handleDelete(station.name)}
                        disabled={isAutoRunning}
                        style={{ opacity: isAutoRunning ? 0.5 : 1, cursor: isAutoRunning ? 'not-allowed' : 'pointer' }}
                        title="Delete Station"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}