# low-latency-mobile-obs-stream

[![WebRTC](https://img.shields.io/badge/WebRTC-P2P-orange.svg?style=flat-square)](https://webrtc.org/)
[![Node.js](https://img.shields.io/badge/Node.js-v18+-green.svg?style=flat-square)](https://nodejs.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-v4-blue.svg?style=flat-square)](https://socket.io/)
[![Twilio](https://img.shields.io/badge/Twilio-TURN%2FSTUN-red.svg?style=flat-square)](https://www.twilio.com/)
[![License](https://img.shields.io/badge/License-MIT-brightgreen.svg?style=flat-square)](LICENSE)

Hệ thống truyền tải luồng video độ trễ siêu thấp (Ultra Low-Latency) thời gian thực sử dụng công nghệ **WebRTC P2P** hỗ trợ phát trực tiếp từ camera Điện thoại di động (Mobile) trực tiếp lên Máy tính (PC) hoặc tích hợp trực tiếp làm nguồn Browser Source trong phần mềm **OBS Studio**. 

Dự án được tối ưu hóa kết nối xuyên mạng bằng cách tích hợp dịch vụ **Twilio STUN/TURN** và sử dụng **Socket.io** làm kênh truyền tín hiệu (Signaling).

---

## 💡 Gợi ý tên Repository (GitHub)
Dưới đây là một số gợi ý tên repo phù hợp để bạn đăng lên GitHub:
1. **`low-latency-mobile-obs-stream`** (Được đề xuất - rõ nghĩa, chuẩn kỹ thuật)
2. **`webrtc-mobile-to-pc-stream`** (Rõ ràng về công nghệ và mục đích sử dụng)
3. **`p2p-webrtc-streamer`** (Ngắn gọn, nhấn mạnh giao thức P2P)
4. **`mobile-obs-webrtc-link`** (Tập trung vào tính năng kết nối điện thoại và OBS)

---

## ✨ Các tính năng nổi bật
- ⚡ **Độ trễ cực thấp (Ultra Low-Latency):** Dưới 1 giây (<500ms trong điều kiện lý tưởng) nhờ kết nối trực tiếp ngang hàng WebRTC (P2P).
- 📶 **Kết nối xuyên mạng (NAT Traversal):** Sử dụng API động của **Twilio STUN/TURN** để đục lỗ NAT, đảm bảo kết nối hoạt động ổn định ngay cả khi thiết bị phát (Mobile) và thiết bị nhận (PC/OBS) sử dụng các mạng khác nhau (như 4G/5G và mạng Wifi gia đình).
- 📲 **Giao diện di động cao cấp:** Thiết kế giao diện phát sóng (Broadcaster) tràn viền hiện đại, hỗ trợ nút xoay đổi camera nhanh (Camera Switcher) và hiệu ứng mờ kính (Glassmorphism).
- 🖥️ **Tích hợp OBS hoàn hảo:** Hỗ trợ màn hình truyền tải không nền trong suốt (`obs.html`) để import trực tiếp làm nguồn trình duyệt (Browser Source) trong OBS Studio.
- ⚙️ **Signaling Server tối giản:** Server Node.js sử dụng Express và Socket.io nhẹ nhàng, dễ triển khai lên các dịch vụ Cloud như Render, Heroku, Railway hoặc VPS.

---

## 🛠️ Kiến trúc & Luồng hoạt động

```mermaid
sequenceDiagram
    autonumber
    actor Mobile as Mobile (Broadcaster)
    participant Server as Signaling Server (Node.js)
    actor PC as PC/OBS (Viewer)
    
    PC->>Server: Kết nối Socket.io (Đăng ký vai trò Viewer)
    Mobile->>Server: Kết nối Socket.io (Đăng ký vai trò Broadcaster)
    Server-->>PC: Thông báo Broadcaster đã Online
    PC->>Server: Yêu cầu kết nối WebRTC (Viewer Joined)
    Server-->>Mobile: Chuyển tiếp yêu cầu kết nối
    
    Note over Mobile, PC: Quá trình đàm phán WebRTC (Signaling)
    Mobile->>Server: Gửi WebRTC Offer & ICE Candidates (Lấy từ Twilio TURN)
    Server-->>PC: Chuyển tiếp Offer & ICE Candidates
    PC->>Server: Gửi WebRTC Answer & ICE Candidates
    Server-->>Mobile: Chuyển tiếp Answer
    
    Note over Mobile, PC: Kết nối P2P được thiết lập thành công
    Mobile-->>PC: Luồng Video/Audio được truyền trực tiếp (Độ trễ < 1s)
```

---

## 🚀 Hướng dẫn cài đặt

### 📋 Yêu cầu hệ thống
- Máy tính đã cài đặt **Node.js** (Phiên bản khuyến nghị: v18 trở lên).
- Một tài khoản **Twilio** (Miễn phí) để lấy thông tin Network Traversal (STUN/TURN).

### 1. Tải dự án và cài đặt thư viện
Mở terminal/cmd tại thư mục dự án và thực thi lệnh sau:
```bash
npm install
```

### 2. Cấu hình dịch vụ Twilio STUN/TURN
Để luồng stream có thể kết nối được xuyên mạng (ví dụ điện thoại dùng 4G, máy tính dùng mạng LAN/Wifi), bạn cần lấy thông số **Account SID** và **Auth Token** từ trang quản trị Twilio.

Mở tệp `server.js` và cập nhật thông số của bạn tại dòng 18 & 19:
```javascript
// ==========================================
// ⚠️ QUAN TRỌNG: ĐIỀN THÔNG SỐ TWILIO Ở ĐÂY
// ==========================================
const TWILIO_ACCOUNT_SID = 'YOUR_TWILIO_ACCOUNT_SID';
const TWILIO_AUTH_TOKEN = 'YOUR_TWILIO_AUTH_TOKEN';
```

> [!WARNING]
> **Bảo mật quan trọng:** Tuyệt đối không đẩy trực tiếp khóa bí mật Twilio lên kho lưu trữ GitHub công khai (Public Repo). 
> *Khuyến nghị:* Bạn nên sử dụng biến môi trường (Environment Variables) hoặc tạo file `.env` và thêm file `.env` vào tệp `.gitignore` trước khi push code lên Github.

### 3. Chạy Server dưới Local
Khởi động máy chủ signaling bằng lệnh:
```bash
npm start
```
Mặc định máy chủ sẽ khởi chạy tại cổng (port) `3000`. Bạn có thể truy cập qua địa chỉ: `http://localhost:3000`

---

## 💻 Hướng dẫn sử dụng chi tiết

### Bước 1: Mở giao diện phát (Broadcaster) trên Điện thoại
1. Đảm bảo điện thoại của bạn truy cập được vào máy chủ. 
   - Nếu chạy localhost trong mạng LAN, truy cập bằng IP máy tính của bạn (Ví dụ: `http://192.168.1.X:3000/mobile.html`).
   - Nếu bạn đã triển khai lên VPS hoặc các nền tảng Web Hosting (Render, Railway...), truy cập trực tiếp bằng đường link công khai dạng HTTPS (Ví dụ: `https://ten-mien-cua-ban.com/mobile.html`).
2. Cho phép thiết bị truy cập quyền sử dụng **Camera & Micro**.
3. Sử dụng nút **🔄 Đổi Camera** để chuyển đổi giữa camera trước và camera sau nếu cần.

### Bước 2: Nhận luồng phát trên Máy tính (PC / OBS)

#### Cách A: Xem trực tiếp trên Trình duyệt PC
1. Truy cập địa chỉ `http://localhost:3000/pc.html` (hoặc tên miền HTTPS của bạn).
2. Khi trạng thái chuyển sang màu xanh báo hiệu kết nối thành công, bạn sẽ thấy luồng video phát từ điện thoại hiển thị trên màn hình.
3. *Lưu ý:* Do trình duyệt có chính sách tự động tắt âm thanh (Autoplay Policy), bạn hãy bấm nút **Bấm vào đây để BẬT TIẾNG** để kích hoạt âm thanh phát ra.

#### Cách B: Tích hợp trực tiếp vào OBS Studio
1. Trong phần mềm OBS Studio, tại mục **Sources**, chọn dấu `+` và thêm một nguồn **Browser** (Trình duyệt).
2. Đặt cấu hình cho Browser Source như sau:
   - **URL:** `http://localhost:3000/obs.html` (Hoặc đường dẫn HTTPS của server).
   - **Width:** `1920` (hoặc tùy chỉnh theo độ phân giải mong muốn).
   - **Height:** `1080`.
   - Đánh dấu tick vào mục **Control audio via OBS** nếu muốn tùy biến quản lý âm thanh của camera điện thoại trực tiếp trong Mixer của OBS.
3. Luồng hình ảnh từ điện thoại sẽ xuất hiện mượt mà trên màn hình OBS không kèm theo bất cứ nút bấm hay khung viền dư thừa nào.

---

## 📁 Cấu trúc thư mục dự án
```text
├── public/                 # Thư mục chứa giao diện Client
│   ├── css/
│   │   └── style.css       # File định dạng CSS chung của ứng dụng
│   ├── js/
│   │   ├── broadcaster.js  # Xử lý logic WebRTC phía điện thoại phát
│   │   ├── viewer.js       # Xử lý logic WebRTC phía máy tính nhận
│   │   └── obs.js          # Xử lý logic tối giản cho OBS Studio
│   ├── index.html          # Trang chủ điều hướng chọn thiết bị
│   ├── mobile.html         # Giao diện phát trên điện thoại
│   ├── pc.html             # Màn hình xem trực tiếp trên PC
│   └── obs.html            # Màn hình xem không viền dành riêng cho OBS
├── server.js               # Máy chủ trung gian Signaling (Express + Socket.io + Twilio client)
├── package.json            # Định nghĩa các thư viện phụ thuộc của dự án
└── README.md               # Hướng dẫn chi tiết dự án (Tệp tin này)
```

---

## 📝 Giấy phép
Dự án này được phát hành theo Giấy phép **MIT License**. Bạn hoàn toàn có thể tự do sao chép, chỉnh sửa, đóng gói và chia sẻ cho mục đích cá nhân lẫn thương mại.
