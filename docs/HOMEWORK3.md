# Homework 3 — Multi-Room Real-Time Chat & Deploy

## Phần triển khai

Tài liệu đối chiếu: [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin), [Firebase Admin token/revocation](https://firebase.google.com/docs/auth/admin/manage-sessions), [Pusher private channels](https://pusher.com/docs/channels/using_channels/private-channels/), [Mongoose Change Streams](https://mongoosejs.com/docs/change-streams.html).

- Hai phòng riêng: Community Appeal Hub (#JusticeForHimassTanVuu) và Hẹn Hò Nhưng Không Yêu (Khiem & Huong Giang).
- Firebase modular SDK 13.5.1 dùng GoogleAuthProvider/signInWithPopup/onIdTokenChanged. Client bỏ qua token cũ trả về trễ khi đổi tài khoản hoặc unsubscribe.
- Express 5 gọi Firebase Admin verifyIdToken(token,true); token thiếu/sai bị trả 401. Membership kiểm tra tại history/send và Pusher private-channel auth. Không có API tự cấp quyền.
- MongoDB Message Change Stream chỉ lấy insert trong hai phòng, không watch toàn DB. Chuyển event qua private-room-{roomId}; publish thử lại tối đa 3 lần, ghi counters retries/failed/published và lỗi đã lược bỏ thông tin nhạy cảm.
- useChat tạo client theo room/token lifecycle. Message rerender hoặc nút Tải lại không tạo client mới. Cleanup unbind/unsubscribe/disconnect; bỏ history trễ của phòng cũ và không giữ tin hiển thị khi logout.
- Re-subscription tải history để bù tin bị lỡ; de-dup bằng message ID. Server gửi idempotent theo room/UID/clientId; lỗi gửi giữ nội dung và cùng clientId để thử lại. Room selector khóa trong lúc gửi để tránh gửi nhầm phòng.
- CSS container query tại 600px, aria-expanded đồng bộ. Trạng thái loading/offline/reconnecting/subscription error có nhãn; bàn phím, focus, tên truy cập và log tin nhắn được hỗ trợ.

## Kiểm tra thực tế

Report: reports/homework3-browser.json.

| Phép đo                                                       | Kết quả                                                              |
| ------------------------------------------------------------- | -------------------------------------------------------------------- |
| useChat React thật + Pusher JS thật, WebSocket fixture cục bộ | 25 tin unique, duplicate bị bỏ, chỉ 1 kết nối                        |
| Tải history thủ công                                          | Vẫn 1 kết nối; phục hồi thêm tin từ history                          |
| Ngắt socket có chủ đích                                       | Tạo lại đúng 1 kết nối; re-subscribe và reconcile history            |
| Đổi phòng rồi unmount                                         | Tổng 3 kết nối có chủ đích / 3 kết nối được đóng                     |
| Send failure/retry qua UI                                     | Giữ text và cùng clientId, không gửi trùng                           |
| Room isolation                                                | Tin Appeal không xuất hiện trong Tactics                             |
| Breakpoint                                                    | 599, 600, 601px đúng drawer/aria-expanded; Enter điều khiển được     |
| Mobile                                                        | 390×844 không tràn ngang; các target được đo trong viewport ≥44×44px |
| Bubble contrast                                               | rgb(240,245,250) trên rgb(38,56,73): khoảng 10.98:1                  |

Ảnh: reports/homework3-desktop.png và homework3-mobile.png. Lighthouse HTML/JSON trong reports/, summary phân biệt desktop và chat-mobile. Lighthouse chỉ là phép đo tự động cho view/state đã chạy, không phải chứng nhận toàn bộ WCAG 2.2 AA.

Unit/integration tests gồm auth SDK boundary, race khi token refresh, 401/403, quyền private channel, history scope, Change Stream 25 inserts, retry publish, hook lifecycle, stale response/logout và production config. Firebase SDK được mock trong boundary tests: đây không phải live Google OAuth hoặc chứng minh chữ ký JWT đã được kiểm tra với project thật.

## Cấu hình và deploy handoff

Xem README.md, .env.example và DEPLOY.md. Dockerfile có build/runtime stages, client build-env check, non-root runtime, /api/ready healthcheck và graceful shutdown. compose.deploy.yaml lấy public build args và runtime env từ .env; không chứa credentials. CI workflow có lint/build/test nhưng chưa chạy trên remote GitHub.

Production bắt buộc Pusher đủ bốn field và APP_ORIGIN HTTPS; TRUST_PROXY_HOPS là số hop proxy được cấu hình rõ. Firebase Admin dùng ADC; secrets không ở VITE_*. Membership được cấp bằng công cụ quản trị grant-room. Chỉ chạy một API instance cho phiên bản này để không phát event trùng từ nhiều Change Streams.

## Chưa xác minh và giới hạn

- Không có .env dịch vụ, tài khoản hosting hoặc URL đích được cung cấp. Firebase Google OAuth thật, Firebase Admin ADC và Pusher cloud end-to-end chưa chạy; chưa có public deployment. Xem reports/deploy-status.json.
- Docker daemon chưa hoạt động: Dockerfile/Compose chưa build/run tại máy. Cấu hình có sẵn không phải bằng chứng deploy thành công.
- Firebase SDK/native browser login khác với demo loopback. Demo dùng identity tạm và DB tạm; không triển khai demo entrypoint lên hosting.
- WebSocket fixture triển khai phần protocol Pusher dùng để đo hook; không chứng minh mọi hành vi của Pusher cloud.
- Chưa có persistent outbox/resume token lưu qua process restart. Publish lỗi sau ba lần được báo qua readiness; history vẫn lưu trong MongoDB để tải lại. Fatal Change Stream error cần platform/operator restart process; lỗi không bị che bởi một lần publish thành công sau đó.
- History hiện lấy 100 tin gần nhất; chưa có pagination cho tin cũ. Membership bị thu hồi áp dụng ở request/auth tiếp theo; chưa có cơ chế đá ngay socket đã được cấp quyền trước đó.
- Không tìm thấy Code Contract Part 2 Slide 32 trong workspace. Chưa đối chiếu, không khẳng định tuân thủ tài liệu chưa nhận được.
