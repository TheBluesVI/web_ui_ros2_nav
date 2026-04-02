import StationForm from "../components/StationForm";
import StationList from "../components/StationList";
import RobotStatusCard from "../components/RobotStatusCard";
import MapView from "../components/MapView";

import "./home-page.css";

export default function StationPage() {
  return (
    <div className="dashboard-container">
      
      {/* CỘT TRÁI (SIDEBAR) - CHỨA ĐIỀU KHIỂN VÀ TRẠNG THÁI */}
      <div className="dashboard-sidebar">
        {/* Widget 1: Robot Status luôn nằm trên cùng để dễ giám sát */}
        <RobotStatusCard />
        
        {/* Widget 2: Form thao tác tạo/sửa trạm */}
        <StationForm />
      </div>

      {/* CỘT PHẢI (MAIN) - CHỨA BẢN ĐỒ VÀ DỮ LIỆU */}
      <div className="dashboard-main">
        {/* Khu vực Bản Đồ - Sẽ tự động scale to ra nhờ flex: 1 */}
        <div className="dashboard-map-section">
          <MapView />
        </div>
        
        {/* Khu vực Danh Sách - Nằm cố định bên dưới, cuộn độc lập nếu dài */}
        <div className="dashboard-list-section">
          <StationList />
        </div>
      </div>
      
    </div>
  );
}