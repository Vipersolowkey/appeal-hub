# Homework 1 — kết quả hoàn thiện

## Phạm vi

Hoàn thiện phần kỹ thuật trên dữ liệu demo tổng hợp. Chưa có POV/official server log/telemetry thật hoặc Code Contract Part 2 Slide 30. Không coi mốc 23/09/2026 từ đề là bằng chứng đã xảy ra một lệnh cấm.

## Những điểm sửa trong lần rà soát này

- Tách ReelCard và useReels để kiểm tra riêng lifecycle video, lỗi giao diện và request filtering.
- Khi tab ẩn, video dừng; khi quay lại, chỉ video còn đạt ngưỡng IntersectionObserver 65% được phát. Callback sau unmount không được khởi động video lại. play() rejection vẫn được xử lý.
- Feed và từng reel cao 100dvh, scroll-snap theo trục dọc; caption không ép chiều cao reel vượt viewport. HUD có điều khiển dừng chữ chạy dùng bàn phím, aria-pressed và hỗ trợ reduced-motion.
- Nhãn DEMO / CHƯA XÁC MINH NGUỒN / ĐÃ XÁC MINH NGUỒN phụ thuộc metadata từng reel. Chỉ gắn verified khi đã có cờ review, URL HTTP(S), timestamp, reviewer và thời gian review hợp lệ; đây là kiểm tra metadata, không tự xác minh sự thật của nguồn. Dữ liệu được seed vẫn hoàn toàn là demo.
- Không dùng poster demo cho record không phải demo. Link nguồn không cho phép scheme thực thi như javascript:.
- useReels dùng AbortController cho mọi request; cả success/error/finally đều kiểm tra signal, nên kết quả cũ dù trả về trễ cũng không ghi đè dữ liệu mới. visible là derived state tính trực tiếp trong render.

## Backend được xác minh

AppealSignature là collection riêng, unique index đúng thứ tự { reelId: 1, voterHash: 1 }. voterHash do server HMAC từ UID đã xác thực; client không thể chọn hash qua body.

Transaction gồm kiểm tra reel, insert chữ ký và $inc endorsements. Tests chạy trên MongoDB replica set thật cô lập:

- Endorse thành công tăng đúng 1.
- Endorse trùng trả 409, số chữ ký và bộ đếm vẫn bằng 1.
- 8 request đồng thời cùng UID: 1 success và 7 conflict, chỉ có 1 chữ ký.
- 8 UID khác nhau đồng thời: 8 chữ ký và counter 8.
- Nếu counter update lỗi sau insert chữ ký, transaction rollback, không còn chữ ký mồ côi.
- Reel không tồn tại trả 404; thiếu/sai token trả 401.
- Cùng UID có thể endorse hai reel khác nhau; body chứa voterHash tự chọn bị trả 400.

## Kiểm thử

- reports/vitest-results.json: 32 tests, 3 files; gồm API, client lifecycle và tests/homework1.test.tsx.
- reports/homework1-browser.json: Chrome thật kiểm tra lỗi API 503 và retry, filter bằng Enter, empty state, endorse/409, pause marquee, playback khi cuộn và không tràn ngang ở 390px.
- Feed đo được 1000px ở viewport cao 1000px, CSS scrollSnapType: y mandatory.
- reports/homework1-desktop.png và homework1-mobile.png: ảnh app sau các thay đổi.
- Lint và TypeScript/Vite build đã qua. Lighthouse được lưu trong reports/lighthouse-*.html/.json; xem summary cho kết quả từng view.

Lệnh chạy kiểm tra browser riêng: `npm run check:h1` khi demo :3001 đang chạy. Script dùng fixture demo mới, vì kiểm tra endorse cần counter ban đầu bằng 0. API tests luôn dùng database cô lập và không sửa database production.

## Chưa thể nghiệm thu

**Code Contract Part 2 Slide 30:** tìm lại trong workspace hiện tại vẫn không có PDF/PPTX/contract của bài. Chưa đối chiếu và không khẳng định tuân thủ nội dung chưa được cung cấp.

**Grounded esports case:** cần video POV hợp lệ, official ban log, telemetry nguồn, timezone/timestamp đồng bộ, provenance và người review thực tế. Các trường thiếu tiếp tục là null; đối chiếu timeline trả insufficient_evidence. Không có record thật nào được đánh dấu verified trong lần làm này.
