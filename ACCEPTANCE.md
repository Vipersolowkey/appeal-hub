# Bảng nghiệm thu

Phạm vi kiểm tra: local ngày 2026-12-17, Node 24.14.0, Chrome headless 158 trên Windows. Dữ liệu mẫu là demo; không phải ground truth esports. Các trạng thái dưới đây áp dụng đúng phạm vi được ghi.

| Hạng mục                                                                 | Trạng thái    | Bằng chứng / giới hạn                                                                                                                                  |
| ------------------------------------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| H1: feed 100dvh, scroll-snap, IntersectionObserver, xử lý play rejection | Đạt           | src/style.css, src/video.ts; client tests; reports/browser-results.json: nativeVideoPlaybackAndPause                                                   |
| H1: HUD, đơn vị, marquee, reduced-motion                                 | Đạt           | src/App.tsx, style.css; telemetryResult API test                                                                                                       |
| H1: derived player/stage filters, AbortController                        | Đạt           | shared/domain.ts, src/App.tsx; unit/API/browser filter tests                                                                                           |
| H1: loading/error/empty, button/aria-pressed/key ID                      | Đạt           | React source; browser empty state và duplicate error; Lighthouse                                                                                       |
| H1: AppealSignature index + atomic transaction/$inc                      | Đạt           | API integration trên MongoDB replica set: 8 duplicate requests → 1 success + 7 conflict; 8 uid riêng → 8 signatures/count; lỗi counter rollback chữ ký |
| H1: official esports case / verified evidence                            | Chưa xác minh | Chưa có POV, telemetry nguồn, official log; dữ liệu demo được ghi nhãn rõ                                                                              |
| H1: Part 2 Slide 30                                                      | Chưa xác minh | Không có tài liệu contract trong workspace                                                                                                             |
| H2: ba typed tools, schema, hints, read-only APIs                        | Đạt           | src/webmcp.ts, shared schemas, public/tools.json, API tests                                                                                            |
| H2: registration/unregister/AbortSignal cleanup                          | Đạt           | Client lifecycle tests; verified adapter only                                                                                                          |
| H2: native browser agent/WebMCP                                          | Chưa xác minh | Chrome 158 ở lần đo có documentModelContext=false và navigatorModelContext=false                                                                       |
| H2: runtime requestUserInteraction thực tế                               | Chưa xác minh | Proposal cũ có API; runtime thử không cung cấp; adapter gọi conditional, fallback dialog thật                                                          |
| H2: preview/confirmation/cancel, server-bound expiring single-use ticket | Đạt           | API tests + browser draftCancelled/draftConfirmed; không có send/publish route                                                                         |
| H2: chống direct commit thiếu ticket / uid sai / expired / reuse         | Đạt           | tests/api.test.ts; threat boundary được mô tả ở ARCHITECTURE.md                                                                                        |
| H2: injection treated as data, schema/limits, discovery                  | Đạt           | Strict Zod, JSON serialization, React text; browser literalUntrustedChat; public/llms.txt và robots.txt                                                |
| H2: Part 2 Slide 31                                                      | Chưa xác minh | Không có tài liệu contract                                                                                                                             |
| H3: hai phòng, server Membership và private channel scope                | Đạt           | API deny/allow tests, browser roomIsolation                                                                                                            |
| H3: MongoDB Change Stream scoped insert → publisher                      | Đạt           | API test ghi 25 messages vào replica set và xác minh 25 events đúng room; publisher transport là test double                                           |
| H3: một WebSocket sau >20 tin và cleanup                                 | Đạt           | Browser: 25 tin / 1 WebSocket / 1 connection closed; dùng Pusher JS thật với local protocol fixture, không phải cloud                                  |
| H3: Google OAuth/Firebase Admin code path                                | Đạt           | Modular Firebase client, Admin verifyIdToken(token,true); invalid/missing token tests dùng verifier test double                                        |
| H3: Google OAuth/Firebase Admin live                                     | Chưa xác minh | Chưa có Firebase config và Admin ADC                                                                                                                   |
| H3: Pusher cloud end-to-end                                              | Chưa xác minh | Chưa có Pusher app credentials; demo hiển thị fallback tải lại                                                                                         |
| H3: mobile drawer container query/aria-expanded                          | Đạt           | Browser 390×844, không overflow ngang; CSS breakpoint 600px                                                                                            |
| H3: reconnect, duplicate guard, retry, subscription status               | Đạt           | Source hook/state cleanup, history reconciliation, idempotent clientId API tests; cloud reconnect chưa xác minh                                        |
| H3: Lighthouse Accessibility ≥95                                         | Đạt           | reports/lighthouse-summary.json: reels/copilot/chat 100; desktop 1440×1000, logged-out initial states                                                  |
| H3: toàn bộ WCAG 2.2 AA trên mọi trạng thái                              | Chưa xác minh | Chưa audit thủ công toàn diện bằng assistive technology; không coi Lighthouse là chứng nhận WCAG                                                       |
| H3: env validation, .env ignore, không hardcode service secrets          | Đạt           | .env.example, .gitignore, config validation test; không có credentials thật trong source                                                               |
| H3: public production deploy                                             | Chưa đạt      | Chưa có tài khoản/đích deploy và service configuration; có Dockerfile, Compose và hướng dẫn handoff                                                    |
| H3: Docker image/Compose tại máy này                                     | Chưa xác minh | Docker daemon không chạy; đã kiểm thử replica set qua mongodb-memory-server                                                                            |
| H3: Part 2 Slide 32                                                      | Chưa xác minh | Không có tài liệu contract                                                                                                                             |
| H3: AI failure audit                                                     | Đạt           | AI_FAILURE_AUDIT.md ghi lỗi thực tế và giới hạn, không tạo log giả                                                                                     |

## Reports

- reports/vitest-results.json: kết quả test tự động cuối cùng.
- reports/browser-results.json: feature detection, UI và WebSocket transport metrics.
- reports/lighthouse-summary.json cùng lighthouse-{reels,copilot,chat}.html/.json: các phép đo Accessibility.
- reports/desktop-reels.png, desktop-copilot.png, desktop-chat.png, mobile-reels.png: ảnh chụp app đang chạy.

Không có mục nào được đánh dấu triển khai công khai hoặc đối chiếu contract thành công khi chưa có bằng chứng.

## Cập nhật riêng Homework 1

Các mục H1 đã được kiểm tra lại sau khi tách `src/ReelCard.tsx` và `src/useReels.ts`. `reports/homework1-browser.json` đo feed 1000px tại viewport 1000px, y mandatory, kiểm tra keyboard filtering, empty/error/retry, endorse/409, video lifecycle và mobile. `tests/homework1.test.tsx` kiểm tra abort/race, trở lại tab, metadata verified và lỗi UI. Toàn bộ suite: 32 tests qua. Xem `docs/HOMEWORK1.md`. Nguồn esports và Slide 30 tiếp tục Chưa xác minh.

## Cập nhật riêng Homework 2

Đạt trong phạm vi local: ba typed tools/hints, schema server/client, discovery, chặn preview đồng thời, cancellation thu hồi ticket, expiry/reuse/UID guard, injection-as-data và cleanup/lease adapter. Native browser agent/requestUserInteraction thực tế và Code Contract Slide 31 vẫn Chưa xác minh. Không tuyên bố ticket chứng minh thao tác con người với client có toàn quyền cùng origin. Xem docs/HOMEWORK2.md và reports/homework2-browser.json.

## Tổng hợp cuối Homework 3

| Bài / phần                                                   | Trạng thái    | Bằng chứng và giới hạn                                                                                            |
| ------------------------------------------------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| H1: Reels, HUD, filter, atomic endorsement                   | Đạt           | Unit/integration/browser trong reports; docs/HOMEWORK1.md                                                         |
| H1: dữ liệu esports thật và Slide 30                         | Chưa xác minh | Chưa có nguồn/contract                                                                                            |
| H2: ba tool, schemas, lifecycle, consent và discovery        | Đạt           | docs/HOMEWORK2.md, homework2-browser.json; adapter có nhãn test double                                            |
| H2: native browser agent và Slide 31                         | Chưa xác minh | Chrome native API không được cung cấp; contract chưa có                                                           |
| H3: hai phòng, auth guards, Membership/private channel scope | Đạt           | API + SDK boundary tests; Google OAuth live chưa xác minh                                                         |
| H3: Change Streams + publish retry                           | Đạt           | MongoDB replica set integration; publisher được thay bằng test double                                             |
| H3: hook và WebSocket lifecycle                              | Đạt           | homework3-browser.json: useChat React thật, 25 tin/1 socket, intentional reconnect/room switch; 3 socket/3 closed |
| H3: responsive/target/contrast/keyboard                      | Đạt           | 599/600/601px; 390px; các target được đo ≥44×44; bubble 10.98:1                                                   |
| H3: Lighthouse Accessibility ≥95                             | Đạt           | Desktop 3 view và chat-mobile đều 100; xem lighthouse-summary.json                                                |
| H3: toàn bộ WCAG 2.2 AA                                      | Chưa xác minh | Chưa audit assistive technology toàn diện/mọi trạng thái                                                          |
| H3: Firebase Google OAuth và Pusher cloud end-to-end         | Chưa xác minh | Chưa có cấu hình dịch vụ/ADC thật                                                                                 |
| H3: deploy configuration, env template, failure audit        | Đạt           | Dockerfile, compose.deploy.yaml, .env.example, DEPLOY.md, AI_FAILURE_AUDIT.md                                     |
| H3: Docker image/Compose chạy thật và remote CI              | Chưa xác minh | Docker daemon không hoạt động; CI chưa chạy remote                                                                |
| H3: public deployment                                        | Chưa đạt      | Chưa có hosting destination/tài khoản và service configuration                                                    |
| H3: Slide 32                                                 | Chưa xác minh | Không có tài liệu contract trong workspace                                                                        |

Bộ kiểm thử cuối được lưu trong reports/vitest-results.json; các báo cáo cũ phản ánh lần kiểm tra trước, không được dùng làm bằng chứng native/cloud/deploy.

## Cập nhật trước khi nộp

Suite hiện tại: 59 tests qua. Đã sửa CSP chặn `apis.google.com` (Google popup báo `auth/internal-error` trên bản production) và thiếu refresh ID token sau 1 giờ. Đăng nhập bằng tài khoản Google thật và phiên dài hơn 1 giờ với Firebase thật vẫn Chưa xác minh.
