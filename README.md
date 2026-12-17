# Evidence Room — Appeal Hub

Ứng dụng React/TypeScript + Express 5 + MongoDB cho ba phần SST Lab 5: Telemetry Reels, WebMCP Evidence Copilot và hai phòng chat riêng. Dữ liệu đi kèm hoàn toàn là demo tổng hợp, không phải bằng chứng esports thật.

## Chạy demo ngay (không cần tài khoản dịch vụ)

Yêu cầu Node.js 24.14+ và npm. Trong thư mục này:

```powershell
npm ci
npm run build
npm run demo
```

Mở **http://127.0.0.1:3001**, chọn **Vào phiên demo** để thử endorse, bản nháp và chat. Demo bind loopback, dùng MongoDB replica set tạm, tải binary MongoDB lần đầu (~592MB trên Windows); dữ liệu mất khi dừng. Cần Internet cho lần tải đầu. Demo không giả lập Pusher cloud: chat cho phép gửi/lưu/tải lại và hiển thị rõ Pusher chưa cấu hình.

Development UI: giữ `npm run demo` đang chạy, mở terminal khác và chạy `npx vite --host 127.0.0.1`, truy cập http://127.0.0.1:5173.

## Chạy với dịch vụ thật

1. Sao chép `.env.example` thành `.env` (đã bị Git ignore). Điền MongoDB replica set/Atlas, APP_ORIGIN, Firebase project và secret HMAC ngẫu nhiên tối thiểu 32 ký tự. Không chia sẻ file .env hoặc credential JSON.
2. Firebase Console: bật Google sign-in; thêm domain UI vào Authorized domains. Điền ba VITE_FIREBASE_* từ Web App config. Firebase client config nằm trong bundle theo thiết kế SDK; không dùng service-account secret trong VITE_*.
3. Server dùng Application Default Credentials. Đặt GOOGLE_APPLICATION_CREDENTIALS tới file credential ngoài repository hoặc dùng workload identity trên hosting. Không commit credential file.
4. Pusher Channels: điền đủ bốn PUSHER_* ở server và VITE_PUSHER_KEY/CLUSTER ở frontend. Key public khác với PUSHER_SECRET; secret chỉ ở server. Hai private channels dùng `/api/pusher/auth` và kiểm tra Membership.
5. `npm run seed` chỉ thêm demo fixtures khi ID chưa tồn tại. Không ghi đè dữ liệu hiện có. Không có nguồn verified đi kèm.
6. Cấp quyền phòng bằng `npm run grant-room -- --uid <firebase-uid> --room appeal` hoặc `--room tactics` từ máy quản trị có quyền DB. Không có endpoint tự cấp quyền.
7. `npm run dev` cho development (API :3001, Vite :5173); hoặc `npm run build` rồi `npm start` để Express phục vụ UI và API cùng cổng. APP_ORIGIN phải trùng origin UI.

MongoDB local có thể khởi tạo bằng Docker Compose:

```powershell
docker compose up -d
docker compose exec mongo mongosh --quiet --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
```

URI local cho API chạy trên host: `mongodb://127.0.0.1:27017/appeal_hub?replicaSet=rs0&directConnection=true`. Compose chỉ dành cho local, không mở DB lên Internet. Đã kiểm thử bằng replica set cô lập; Docker daemon trên máy hiện chưa chạy nên chưa xác minh Compose tại máy này.

## Kiểm tra

```powershell
npm run lint
npm run build
npm test
```

`npm test` tạo replica set cô lập để kiểm tra transaction, unique index, auth middleware, room scope, Change Streams, validation, consent flow và client lifecycle. Firebase verifier/Pusher authorization dùng test doubles trong API tests; không phải live integration.

Browser/transport: chạy demo build và Vite ở hai terminal như trên, rồi `npm run check:browser`. Script dùng Chrome tại đường dẫn mặc định Windows; có thể đặt CHROME_PATH để đổi. Chạy trên demo mới để counter bắt đầu từ 0. Test dùng WebSocket thật với server fixture cục bộ triển khai phần protocol Pusher cần thiết, không dùng Pusher cloud. Reports/screenshot được lưu trong reports/.

Lighthouse: `npm run check:a11y` khi demo :3001 đang chạy. Báo cáo HTML/JSON nằm trong reports/. Kết quả Lighthouse chỉ áp dụng cho các view/viewport đã đo, không phải chứng nhận toàn bộ WCAG.

## Triển khai

Dockerfile và `.dockerignore` đi kèm. Build image với public VITE_* build args; cấp secrets chỉ lúc runtime. Dùng MongoDB Atlas hoặc replica set và một API instance; TLS ở reverse proxy/hosting; APP_ORIGIN là URL HTTPS thật. `npm start` chạy production entrypoint, tuyệt đối không deploy `npm run demo`.

Không có tài khoản hosting, cấu hình Firebase/Pusher hoặc URL đích trong workspace hiện tại. Chưa deploy công khai. Xem docs/DEPLOY.md, docs/ARCHITECTURE.md, REQUIREMENTS.md, ACCEPTANCE.md và AI_FAILURE_AUDIT.md.

## Đầu vào còn thiếu

- Code Contract Part 2 Slide 30, 31, 32.
- Video POV được phép sử dụng, telemetry gốc, official server ban logs, timestamp đồng bộ và nguồn có thể xác thực. Mốc 23/09/2026 chỉ đến từ đề.
- Firebase project/Google OAuth, Admin credentials, Pusher Channels và tài khoản/đích deployment.
- Danh sách Firebase UID được cấp từng phòng; reviewer chịu trách nhiệm đánh dấu verified.

## Homework 1 đã rà soát riêng

Xem [báo cáo Homework 1](docs/HOMEWORK1.md). Chạy `npm run check:h1` với phiên demo mới để đo feed, kiểm tra lọc/keyboard, API error/retry, endorse/409 và playback bằng Chrome. Bộ kiểm thử hiện có 32 tests; metadata review không đầy đủ không được gắn badge verified. Code Contract Part 2 Slide 30 vẫn chưa có để đối chiếu.

## Homework 2 đã rà soát riêng

Xem [báo cáo Homework 2](docs/HOMEWORK2.md). Chạy demo rồi `npm run check:h2` để kiểm tra fallback và adapter fixture được ghi nhãn rõ. Chrome thử nghiệm chưa có native WebMCP; Code Contract Part 2 Slide 31 chưa có để đối chiếu. Hủy preview thu hồi ticket phía server; chỉ xác nhận trong dialog gửi commit.

## Homework 3 đã rà soát riêng

Xem [báo cáo Homework 3](docs/HOMEWORK3.md). Bộ kiểm thử gồm auth/room scope, Change Streams và hook React thực tế. Lệnh `npm run check:h3` cần demo :3001 và Vite :5173 đang chạy; kiểm tra 25 tin/1 WebSocket, refresh không reconnect, ngắt mạng có chủ đích, đổi phòng/unmount, send retry, drawer và contrast. `npm run check:a11y` đo desktop ba view và chat mobile.

`npm run check:deploy` ghi báo cáo chỉ chứa tên field thiếu, không in giá trị secrets. `npm run check:client-env` kiểm tra public VITE_* trước Docker build. Dùng `docker compose -f compose.deploy.yaml --env-file .env up -d --build` sau khi điền cấu hình, cấp Firebase ADC qua platform/secret mount và có reverse proxy HTTPS. NODE_ENV=production yêu cầu Pusher đầy đủ, APP_ORIGIN HTTPS và TRUST_PROXY_HOPS đúng topology. Docker runtime cung cấp /api/ready và graceful shutdown. Chưa có live deployment hoặc native Google OAuth/Pusher cloud verification.
