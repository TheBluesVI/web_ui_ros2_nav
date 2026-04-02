# TB3 WebApp

Giao diện web điều khiển và giám sát robot TurtleBot3 / AMR sử dụng **React + JSX + CSS** ở phía frontend, kết nối với **ROS2** thông qua `rosbridge_websocket`.

---

## 1. Mục đích dự án

Dự án này dùng để:

- điều khiển robot thủ công bằng giao diện web
- hiển thị bản đồ `/map`
- hiển thị vị trí robot
- chọn và lưu các điểm station trên map
- quản lý danh sách station
- gửi lệnh vận tốc `cmd_vel` tới robot

---

## 2. Vì sao dự án dùng React + JSX + CSS

### 2.1. Vì sao không dùng HTML + JS + CSS thuần

Về mặt kỹ thuật, giao diện ROS2 vẫn có thể viết bằng:

- HTML
- JavaScript
- CSS

Tuy nhiên cách đó chỉ phù hợp khi ứng dụng rất nhỏ, ví dụ:

- chỉ có vài nút bấm
- chỉ có một trang
- không có nhiều trạng thái thay đổi
- không cần chia component

Trong dự án này, giao diện có nhiều phần riêng biệt như:

- ManualControlPad
- MapEditorPanel
- StationForm
- StationList
- quản lý kết nối ROS
- hiển thị dữ liệu realtime từ topic
- điều khiển robot
- quản lý danh sách station

Nếu dùng HTML + JS thuần, code sẽ nhanh chóng trở nên:

- khó đọc
- khó mở rộng
- khó tái sử dụng
- khó đồng bộ dữ liệu giữa các phần giao diện
- phải thao tác DOM thủ công nhiều

---

### 2.2. Vì sao dùng React + JSX

Dự án dùng **React + JSX** vì React giúp chia giao diện thành từng component độc lập.

Ví dụ:

- `ManualControlPad.jsx`: điều khiển robot
- `MapEditorPanel.jsx`: hiển thị map và robot
- `StationForm.jsx`: nhập và lưu station
- `StationList.jsx`: danh sách station

Lợi ích của React + JSX:

- dễ chia nhỏ giao diện thành component
- dễ bảo trì khi dự án lớn hơn
- dữ liệu thay đổi thì UI tự cập nhật
- dễ truyền dữ liệu giữa các phần bằng props và state
- phù hợp với dashboard robot có dữ liệu realtime

`JSX` là cách viết giao diện trong React theo cú pháp gần giống HTML, nhưng thực tế nó vẫn được xử lý thành JavaScript.

Nói ngắn gọn:

- HTML thuần: viết giao diện trực tiếp
- JSX: viết giao diện theo kiểu component, dễ tái sử dụng hơn

---

### 2.3. Vì sao dùng CSS

Dự án dùng **CSS** để xử lý:

- màu sắc
- khoảng cách
- bố cục
- responsive
- hiệu ứng
- trạng thái hover / active / disabled

CSS là công cụ chuẩn của web để làm giao diện.  
Nó phù hợp hơn nhiều so với việc nhét toàn bộ style vào JavaScript.

Trong dự án này, CSS được dùng để:

- tạo giao diện dark mode
- làm panel điều khiển đẹp và rõ ràng
- quản lý layout các page
- thống nhất style giữa các component

---

## 3. Vì sao cách này phù hợp với giao diện ROS2

Một giao diện robot thường có các đặc điểm:

- dữ liệu thay đổi liên tục
- nhiều topic ROS2 chạy song song
- nhiều vùng giao diện cần cập nhật realtime
- cần phân tách phần hiển thị và phần logic

React rất phù hợp cho bài toán này vì:

- state thay đổi → giao diện tự render lại
- code chia được thành từng phần rõ ràng
- dễ mở rộng khi thêm topic, thêm panel, thêm trang

Ví dụ:

- topic `/map` cập nhật → `MapEditorPanel` cập nhật
- topic pose robot cập nhật → marker robot đổi vị trí
- khi lưu station → `StationList` cập nhật ngay
- khi đổi trạng thái active/inactive → UI thay đổi tự động

---

## 4. Cách frontend lấy dữ liệu từ ROS2

Trình duyệt web không giao tiếp trực tiếp kiểu native với ROS2 node như Python hay C++.

Frontend trong dự án này lấy dữ liệu theo luồng:

**ROS2 Topic → rosbridge_websocket → roslibjs → React hooks → UI**

### 4.1. Luồng hoạt động

1. ROS2 đang publish dữ liệu topic  
2. `rosbridge_websocket` mở một websocket bridge  
3. Frontend dùng thư viện `roslib` để kết nối websocket  
4. Frontend subscribe các topic ROS2  
5. Dữ liệu nhận được được lưu vào state  
6. React render lại giao diện theo dữ liệu mới

---

### 4.2. Ví dụ các topic được dùng

- `/map`: dữ liệu bản đồ
- `/cmd_vel`: gửi lệnh vận tốc
- `/robot_pose` hoặc topic pose tương đương: lấy vị trí robot

---

### 4.3. Ví dụ lấy dữ liệu topic trong React

Frontend thường viết các hook như:

- `useMap(ros)`
- `useRobotPose(ros)`
- `useCmdVel(ros)`

Ví dụ:

- `useMap` subscribe topic `/map`
- `useRobotPose` subscribe topic pose robot
- `useCmdVel` publish lệnh vận tốc tới `/cmd_vel`

Cách làm này giúp tách riêng:

- phần ROS communication
- phần UI component

nên code dễ quản lý hơn.

---

## 5. Kiến trúc code trong dự án

Ví dụ cấu trúc:

```bash
src/
├── components/
│   └── manual/
│       ├── ManualControlPad.jsx
│       ├── MapEditorPanel.jsx
│       ├── StationForm.jsx
│       ├── StationList.jsx
│       └── manual.css
├── context/
│   └── RosContext.jsx
├── hooks/
│   ├── useCmdVel.js
│   ├── useMap.js
│   ├── useRobotPose.js
│   └── useStations.js
├── pages/
│   └── ManualControlPage.jsx
└── App.jsx