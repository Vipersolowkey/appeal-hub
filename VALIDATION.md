# Kết quả kiểm tra thực tế

Ngày: 2026-12-17. Môi trường: Windows, Node 24.14.0, npm 11.9.0, headless Chrome 158.0.0.0.

| Lệnh / phép đo                                                                             | Kết quả                                                                                |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| npm run lint                                                                               | Exit 0                                                                                 |
| npm run build                                                                              | TypeScript + Vite build thành công, exit 0                                             |
| npx vitest run --reporter=default --reporter=json --outputFile=reports/vitest-results.json | 59/59 tests passed, 8 test files                                                       |
| npm run check:browser                                                                      | Exit 0, không có pageerror; reports/browser-results.json                               |
| npm run check:a11y                                                                         | Reels 100, Copilot 100, Chat 100; desktop 1440×1000; initial logged-out views          |
| npm audit --omit=dev --audit-level=high                                                    | 0 vulnerabilities tại thời điểm chạy                                                   |
| WebSocket transport fixture                                                                | Pusher JS + WebSocket thật, 25 messages, 1 connection, 1 close sau cleanup             |
| Native WebMCP feature detection                                                            | documentModelContext=false, navigatorModelContext=false                                |
| MongoDB                                                                                    | Replica set MongoDB 7.0.14 cô lập dùng cho test; transaction và Change Streams đã chạy |

## Luồng trình duyệt đã xác minh

- Lọc player/stage, empty state, endorse và duplicate conflict.
- Xem timeline thiếu bằng chứng trả insufficient_evidence.
- Hủy bản nháp rồi xác nhận lưu bản nháp.
- Tin chứa `<script>` được hiển thị nguyên văn, không thực thi.
- Chuyển phòng không mang tin của phòng cũ sang phòng mới.
- Drawer 390×844 có aria-expanded đúng và không tràn ngang.
- Video native phát khi đạt ngưỡng vùng nhìn và dừng sau cuộn sang reel tiếp theo.
- Pusher JS dùng protocol fixture cục bộ; không kết nối Pusher cloud.

## Những kiểm tra không được tuyên bố đã chạy

Google OAuth và Firebase Admin live, Pusher cloud end-to-end, native browser agent/WebMCP, Docker build, public deployment, đối chiếu Code Contract, xác minh esports case, và audit toàn diện WCAG bằng assistive technology. Xem ACCEPTANCE.md.

## Rà soát Homework 1 tiếp theo

Đã chạy `npm run check:h1` thành công trên Chrome thật: API 503/retry, filter bằng bàn phím, empty state, endorse/409, marquee pause, playback và mobile. Feed đo đúng 100dvh và scroll-snap. Xem `docs/HOMEWORK1.md` và `reports/homework1-browser.json`.

## Rà soát Homework 2

`npm run check:h2` đã qua. Fallback: hủy không commit, ticket đã hủy trả 403, duyệt tạo một draft, injection không thực thi. Adapter fixture riêng: ba tools, refusal chặn, interaction callback mở dialog và result không chứa ticket. Không phải native WebMCP. Xem reports/homework2-browser.json và docs/HOMEWORK2.md.

## Rà soát Homework 3

reports/homework3-browser.json đo hook React thật + Pusher JS với local WebSocket fixture: 25 tin/1 socket; reload vẫn 1; chủ động ngắt và đổi phòng tạo tổng 3 socket, cleanup đóng cả 3. Bubble contrast 10.9766:1; breakpoint 599/600/601; mobile 390px, các target được đo ≥44×44px. Browser send failure/retry giữ text và clientId. Lighthouse mới nhất: reels/copilot/chat desktop và chat-mobile đều 100. SDK boundary mocks không thay thế live Firebase/Pusher; xem reports/deploy-status.json.

## Rà soát cuối trước khi nộp

Sửa hai lỗi chỉ xuất hiện ở production: CSP chặn loader của Firebase Google popup, và ID token không được refresh sau 1 giờ (xem AI_FAILURE_AUDIT.md). Sau khi sửa đã chạy lại: lint, build, 59/59 tests, `check:browser`, `check:h1`, `check:h2`, `check:h3`, `check:a11y` (4 phép đo đều 100). `check:browser` và `check:h3` cần Vite dev ở 127.0.0.1:5173 trong lúc chạy.
