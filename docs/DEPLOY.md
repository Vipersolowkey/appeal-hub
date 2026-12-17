# Deployment handoff

Chưa có cấu hình dịch vụ và hosting trong workspace; không có URL công khai đã triển khai.

## Chuẩn bị

1. MongoDB Atlas replica set hoặc replica set có authentication/TLS; DB user đủ quyền index, transaction và changeStream. Không dùng MongoDB standalone.
2. Firebase project đã bật Google provider, domain hosting được authorize; Admin Application Default Credentials từ secret manager/workload identity.
3. Pusher Channels app với private-channel auth và cluster chính xác. Không đưa PUSHER_SECRET vào build args/VITE_*.
4. Hosting/container registry, domain và HTTPS; một instance backend cho bản hiện tại. TLS termination ở platform.
5. Runtime variables trong .env.example; VITE_* được chèn lúc build, không thay đổi bằng runtime env của image đã build.

## Build/run image

```powershell
docker build --build-arg VITE_FIREBASE_API_KEY --build-arg VITE_FIREBASE_AUTH_DOMAIN --build-arg VITE_FIREBASE_PROJECT_ID --build-arg VITE_PUSHER_KEY --build-arg VITE_PUSHER_CLUSTER -t appeal-hub .
docker run --rm -p 3001:3001 --env-file .env appeal-hub
```

Lệnh build lấy public values từ environment đã được cấu hình; không nhập server secrets vào build args. Nếu dùng credential file local, mount read-only file nằm ngoài repository và trỏ GOOGLE_APPLICATION_CREDENTIALS tới đường dẫn bên trong container. Platform production nên cấp ADC qua workload identity.

## Smoke checks sau deploy

- /api/health báo DB connected; /api/realtime-status không báo lỗi.
- Đăng nhập Google thực tế; missing/invalid Bearer token → 401.
- Cấp Membership cho hai tài khoản thử; người chưa được cấp không thể đọc/gửi/authorize private channel.
- Hai browser clients nhận tin đúng phòng qua Pusher cloud, đổi room/unmount không rò socket.
- Endorse cùng uid đồng thời chỉ tăng một lần; 409 khi trùng.
- Native WebMCP nếu browser hỗ trợ; nếu không, thủ công vẫn hoạt động và dialog vẫn bắt buộc.
- Chạy Lighthouse trên URL HTTPS thật và kiểm tra keyboard/mobile.

Dockerfile/Compose chưa được build/chạy trên máy vì Docker daemon chưa hoạt động. Không coi việc có cấu hình là bằng chứng deploy thành công. Chưa có durable outbox; xem giới hạn delivery trong ARCHITECTURE.md trước khi vận hành nhiều instance.

## Handoff cập nhật Homework 3

Có compose.deploy.yaml để truyền public VITE_* build args từ .env và runtime env riêng. Lệnh mẫu: `docker compose -f compose.deploy.yaml --env-file .env up -d --build`. Ví dụ bind API vào loopback để đặt sau HTTPS reverse proxy trên host; không tự cung cấp domain/TLS hoặc tài khoản cloud.

- Đổi APP_ORIGIN thành origin HTTPS thật, không path hoặc trailing slash; đặt TRUST_PROXY_HOPS đúng số proxy giữa client và app (không tùy tiện trust mọi proxy).
- .env.example mặc định development phục vụ local. Container override NODE_ENV=production và PORT=3001. Kiểm tra đủ Firebase public config, Pusher public key/cluster lúc build; thiếu thì build fail.
- MONGODB_URI phải trỏ Atlas/replica set thật; HMAC secret ngẫu nhiên đủ 32 ký tự; cả bốn Pusher server fields cần có.
- Cấp Firebase Admin ADC qua workload identity của platform hoặc mount read-only credential file từ ngoài repo và đặt GOOGLE_APPLICATION_CREDENTIALS thành đường dẫn trong container. Compose mẫu không tự mount credential file và không giả lập credential.
- /api/ready báo DB và lỗi stream/publish; healthcheck không chứng minh Google OAuth hoặc Pusher cloud đã hoạt động. Sau lỗi fatal Change Stream hoặc publish thất bại hết retry, cần operator/platform xử lý/restart; Docker Compose restart policy không tự restart chỉ vì trạng thái unhealthy.
- Chạy một instance vì chưa có distributed stream ownership/outbox. CI workflow đã soạn nhưng chưa chạy trên remote GitHub. Docker build/Compose chưa xác minh vì daemon local chưa hoạt động.

Báo cáo hiện trạng: reports/deploy-status.json. Không có public URL được triển khai trong phiên này.
