# Kiến trúc

## Cấu trúc

```
src/                 React + TypeScript: reels, copilot, chat, auth, WebMCP
server/              Express 5, Mongoose, Firebase Admin, Pusher
shared/domain.ts     Zod schemas, types, pure calculations, demo fixtures
public/              robots, llms, tools directory, synthetic video
tests/               API integration + frontend lifecycle tests
tools/               browser/transport checks and export scripts
reports/             measured test results and screenshots
```

Vite proxy /api → Express khi development. Production Express phục vụ dist/ và API cùng origin. Client không giữ credentials server; Firebase ID token chỉ ở memory ứng dụng. Firebase SDK quản lý phiên OAuth và cập nhật token qua onIdTokenChanged.

## Mô hình dữ liệu

| Model           | Trường chính                                                                                             | Ràng buộc                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Reel            | _id string, player, stage, videoUrl, telemetry, endorsements, source, timestamp, provenance, banTimeline | Ingestion có kiểm soát, không có public write                        |
| AppealSignature | reelId, voterHash, timestamps                                                                            | unique {reelId:1,voterHash:1}; voterHash là HMAC-SHA256(uid, secret) |
| Message         | roomId, uid, displayName, text, clientId, createdAt                                                      | unique {roomId,uid,clientId}; index {roomId,createdAt}               |
| Membership      | uid, roomId                                                                                              | unique {uid,roomId}; admin cấp ngoài public API                      |
| Draft           | uid, body, reelIds, status, timestamps                                                                   | status chỉ có draft; không có send/publish route                     |

Endorse dùng session.withTransaction: kiểm tra reel tồn tại → insert AppealSignature → $inc counter. Nếu bất kỳ bước nào lỗi, tất cả rollback; duplicate key được map sang 409 sau khi abort. Indexes được init trước khi mở cổng server. MongoDB phải là replica set hoặc sharded cluster.

## API

| Method / URL                           | Auth                | Kết quả                                                 |
| -------------------------------------- | ------------------- | ------------------------------------------------------- |
| GET /api/health                        | Public              | DB/mode/realtime configuration                          |
| GET /api/v2/reels?player=&stage=       | Public              | Filtered reel list                                      |
| PATCH /api/v2/reels/:id/endorse        | Bearer              | Atomic endorsement hoặc 409                             |
| POST /api/tools/queryEvidenceTelemetry | Public              | Read-only telemetry, units, provenance                  |
| POST /api/tools/compareBanTimeline     | Public              | Facts, calculation hoặc missing evidence                |
| POST /api/drafts/preview               | Bearer              | Nonpersistent preview + short-lived confirmation ticket |
| POST /api/drafts/commit                | Bearer + ticket     | Create unpublished Draft                                |
| GET /api/rooms                         | Bearer              | Rooms allowed by Membership                             |
| GET /api/rooms/:roomId/messages        | Bearer + Membership | Latest 100 messages in room                             |
| POST /api/rooms/:roomId/messages       | Bearer + Membership | Message; idempotent by clientId                         |
| POST /api/pusher/auth                  | Bearer + Membership | Signed private channel authorization                    |
| GET /api/realtime-status               | Public production   | Published count and sanitized stream error              |

## Auth và quyền

API bổ sung: `POST /api/drafts/cancel` yêu cầu Bearer + ticket, chỉ thu hồi preview gắn với UID hiện tại; không tạo hoặc xuất bản Draft.

Google popup → Firebase ID token → Authorization: Bearer → Admin verifyIdToken(token,true) kiểm tra JWT/revocation → uid → Membership. Không tự cấp quyền cho người dùng mới. Mọi private channel được kiểm tra quyền ngay ở server.

`server/demo.ts` là entrypoint riêng, chỉ bind loopback 127.0.0.1, cấp một identity tạm, MongoDB tạm và không kết nối Pusher cloud. `server/index.ts` không có demo auth bypass. Không triển khai entrypoint demo lên production.

## Human consent và trust boundary

Tool draft validate input, lấy preview rồi mở native dialog để người dùng xem và xác nhận. Nếu browser cung cấp requestUserInteraction, callback tương tác được gọi qua API đó. Xác nhận server dùng ticket ngẫu nhiên 256 bit, gắn uid, hết hạn sau 120 giây, dùng một lần và không trả ticket trong kết quả WebMCP. Server không chấp nhận boolean `confirmed:true` hoặc body draft tự do tại commit.

Ticket bảo vệ flow khỏi commit thiếu preview, sửa body sau duyệt, reuse, và người dùng khác. Đây không phải cơ chế chứng minh cryptographic rằng một con người đã bấm nút: mã có quyền thực thi cùng origin hoặc client đã nắm Bearer token có thể gọi API preview/commit. Browser WebMCP và UI chịu trách nhiệm user interaction; ứng dụng không tuyên bố chống được agent độc hại có toàn quyền cùng origin. Nếu cần mức đó phải bổ sung cơ chế xác nhận ngoài quyền agent (ví dụ WebAuthn user verification).

Không gọi LLM bên ngoài. Draft là template có giới hạn, không phải suy luận AI. Nội dung người dùng/nguồn được đưa vào JSON dạng dữ liệu và hiển thị bằng React text/pre, không innerHTML, eval hoặc thực thi tool theo nội dung chat. Schema strict, giới hạn 16KB, length và rate limit áp dụng phía server. robots.txt chỉ là chỉ dẫn crawler.

## Real-time và giới hạn vận hành

Một Message Change Stream mỗi tiến trình, pipeline scope operationType insert + roomId. Publish nối tiếp vào `private-room-{roomId}`. Client đăng ký một lần mỗi room/token lifecycle, gỡ handler, unsubscribe, disconnect khi đổi room/unmount; message state không nằm trong effect dependencies. ID de-dup xử lý event/history/HTTP response trùng nhau. Reconnect tải lại 100 tin mới nhất.

Deploy bản hiện tại với một instance để tránh publish trùng từ nhiều Change Streams. Chưa có persistent outbox hay durable delivery retry; lỗi publish được báo qua /api/realtime-status, client có thể tải history từ DB. History hiện giới hạn 100 tin; cần pagination để xem tin cũ. Các giới hạn này được ghi rõ, không gọi đây là hệ thống production đã được vận hành xác thực.

## Cập nhật Homework 3

useChat tách tải history khỏi lifecycle transport: reload không tạo Pusher mới. Scope room/token được dùng để chặn stale history và ẩn dữ liệu ngay khi logout. Firebase token callbacks có generation guard tránh token cũ trả về sau khi đổi tài khoản. Publish retry tối đa ba lần và counters lỗi được giữ để quan sát. Production có cấu hình proxy hops, strict HTTPS/Pusher checks, /api/ready, healthcheck container và chờ drain HTTP trước khi đóng stream/DB.
