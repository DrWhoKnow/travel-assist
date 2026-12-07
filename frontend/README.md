# Việt Nam Du Ký — Khám phá điểm đến 3D

Website khám phá du lịch Việt Nam: **gõ hoặc nói** nơi muốn đến → **bản đồ Việt Nam** bay tới điểm đó → bước vào **phòng 3D** để tham quan từng điểm nhấn, kèm **tổng hợp đánh giá** và **kinh nghiệm của chuyên gia**.

## Chạy thử

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # xuất bản tĩnh vào dist/ (có thể host trên bất kỳ static hosting nào)
```

## Tính năng

| Tính năng | Mô tả |
|---|---|
| Tìm kiếm thông minh | Không cần dấu, hiểu câu tự nhiên: “tôi muốn đi biển tháng 6”, “hang động”, “halong”, tên tỉnh cũ (“Quảng Bình”, “Hà Giang”…) |
| Tìm bằng giọng nói | Nút 🎙 dùng Web Speech API tiếng Việt (`vi-VN`) — chạy tốt trên Chrome/Edge |
| Bản đồ Việt Nam | Leaflet + OpenStreetMap, ghim màu theo miền, 34 tỉnh thành (sau sáp nhập 01/07/2025), luôn hiển thị **Quần đảo Hoàng Sa, Trường Sa** của Việt Nam |
| Phòng 3D | Three.js, 17 loại địa hình dựng thủ tục (vịnh đá vôi, ruộng bậc thang, hang động, phố cổ đèn lồng, kinh thành, chợ nổi…). Điểm chạm có nhãn, bay camera, **ngày / hoàng hôn / đêm**, tham quan tự động, chụp ảnh, liên kết ảnh 360° thực tế (Google Street View) |
| Đánh giá | Điểm chuyên gia, 5 tiêu chí, tóm tắt “du khách khen / phàn nàn”, liên kết đọc đánh giá gốc trên Google Maps, Tripadvisor, Wikipedia, Booking |
| Kinh nghiệm | Thời điểm đẹp, số ngày nên ở, chi phí, mẹo của chuyên gia, món phải thử, điểm gần đó |
| Link chia sẻ | `#/d/hoi-an`, `#/d/hoi-an/3d`, `#/p/lao-cai` |

## Cấu trúc

```
src/
  data/destinations.js   44 điểm đến (phủ đủ 34 tỉnh thành) — thêm điểm mới tại đây
  data/provinces.js      34 tỉnh thành mới + tên tỉnh cũ đã sáp nhập
  services/search.js     tìm kiếm không dấu, theo tháng, điểm gần đây
  services/reviews.js    liên kết nguồn đánh giá + móc nối API đánh giá trực tuyến
  three/                 engine 3D: utils (noise, rng), props (cây, thuyền, nhà…), scenes (17 chủ đề), Viewer
  components/            SearchBar (giọng nói), MapView (Leaflet), Explore3D
```

### Thêm một điểm đến

Thêm một object vào `DESTINATIONS` với `scene` là một trong:
`bay, karst, terraces, mountain, waterfall, highland, lake, oldtown, citadel, beach, dunes, delta, forest, cave, temple, monument, city`
(kèm `variant` nếu có). Mỗi phần tử `highlights` trở thành một điểm chạm trong phòng 3D; với cảnh biển có thể ghim vị trí bằng `at: "beach" | "reef" | "feature" | "island" | "village" | "temple" | "hill" | "sunset" | "cable" | "lighthouse"`.

### Về dữ liệu đánh giá

Website tĩnh không tự “cào” dữ liệu từ Google/Tripadvisor (vi phạm điều khoản & bị chặn CORS).
Phần đánh giá hiện là **bản tóm tắt biên tập** các chủ đề lặp lại trong nhận xét công khai, kèm liên kết tới trang gốc.
Để hiển thị số sao / số lượt / trích đoạn thời gian thực, hãy dựng một API phía server dùng khóa hợp lệ (vd. Google Places API) và đặt:

```bash
VITE_REVIEWS_API=https://your-api.example.com/reviews npm run build
```

API nhận `?q=&lat=&lng=` và trả về `[{ source, rating, count, url, snippets: [] }]` — giao diện sẽ tự hiển thị khối “Đánh giá trực tuyến”.
