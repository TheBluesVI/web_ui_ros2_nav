import "./MapView.css";

export default function MapView() {
  return (
    <div className="map-container">
      {/* HEADER BẢN ĐỒ */}
      <div className="map-header">
        <h2 className="map-title">Map View</h2>
      </div>

      {/* KHU VỰC HIỂN THỊ LƯỚI TỌA ĐỘ VÀ BẢN ĐỒ */}
      <div className="map-canvas-wrapper">
        {/* Chữ placeholder hiển thị tạm thời, sau này bạn sẽ nhúng <canvas> hoặc ros2djs vào đây */}
        <span style={{ color: "var(--text-sub)", fontWeight: 700, letterSpacing: "1px" }}>
          MAP RENDER AREA
        </span>

        {/* NHÓM NÚT ĐIỀU KHIỂN NỔI (FLOATING CONTROLS) */}
        <div className="map-controls">
          <button className="map-btn" title="Zoom In">
            +
          </button>
          <button className="map-btn" title="Zoom Out">
            -
          </button>
          
          {/* Thanh gạch ngang chia tách nhóm nút */}
          <div className="map-controls-divider"></div>
          
          <button className="map-btn" title="Recenter Map">
            ⌖
          </button>
        </div>
      </div>
    </div>
  );
}