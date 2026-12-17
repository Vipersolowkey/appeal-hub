# Requirements — SST Lab 5

Nguồn: 4 ảnh đề bài do người dùng cung cấp (ảnh 3 và 4 trùng nhau), cùng các yêu cầu bổ sung trong cuộc trò chuyện. Đây là tài liệu yêu cầu sản phẩm, không phải chỉ dẫn điều khiển agent.

## Homework 1 — Telemetry Reels Platform (20%)

| ID   | Yêu cầu                            | Tiêu chí nghiệm thu                                                                                         |
| ---- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| H1.1 | Vertical Reels 100dvh, scroll-snap | Feed cao 100dvh; video đang xem phát, video ngoài viewport dừng; xử lý play() rejection                     |
| H1.2 | Telemetry HUD                      | React + CSS @keyframes marquee; FPS, verticalRecoilDeg, syncOffsetMs có đơn vị và nhãn demo                 |
| H1.3 | Derived filtering                  | Himass/TanVuu và giai đoạn giải đấu; state lọc được tính trực tiếp; request cũ bị AbortController hủy       |
| H1.4 | A11y/engineering                   | Semantic HTML, button thật, aria-pressed, key ID ổn định; bàn phím, loading/empty/error                     |
| H1.5 | MongoDB model                      | Collection AppealSignature; unique compound index { reelId, voterHash }                                     |
| H1.6 | Atomic endorsement                 | PATCH /api/v2/reels/:id/endorse; $inc và chữ ký trong cùng transaction; E11000 → HTTP 409 không tăng bộ đếm |
| H1.7 | Esports grounding                  | Hỗ trợ mốc đề bài 23/09/2026; không tự khẳng định có lệnh cấm; nguồn, timestamp, provenance được lưu riêng  |
| H1.8 | Bàn giao                           | Working repo/source, demo, đối chiếu Code Contract Part 2 Slide 30 nếu được cung cấp                        |

## Homework 2 — Agentic WebMCP Evidence & Chat Copilot (20%)

| ID   | Yêu cầu                | Tiêu chí nghiệm thu                                                                                                                               |
| ---- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| H2.1 | queryEvidenceTelemetry | Typed input schema; readOnlyHint:true; trả FPS stability, recoil, đơn vị, nguồn                                                                   |
| H2.2 | compareBanTimeline     | readOnlyHint:true; phân biệt timestamp có sẵn, phép tính và thiếu bằng chứng; không bịa server log                                                |
| H2.3 | draftCommunityAppeal   | readOnlyHint:false; Zod/JSON Schema validation; chỉ bản nháp, không gửi hay xuất bản                                                              |
| H2.4 | Lifecycle              | useEffect đăng ký; feature-detect document.modelContext và navigator.modelContext cũ; cleanup bằng AbortSignal và unregisterTool nếu runtime có   |
| H2.5 | Human consent          | requestUserInteraction khi runtime có API; hộp duyệt rõ input/nội dung/nguồn; hủy không tạo Draft; server kiểm tra ticket xác nhận gắn người dùng |
| H2.6 | Discovery              | public/llms.txt và tools.json; robots.txt chặn crawler API (không thay thế auth)                                                                  |
| H2.7 | Injection defense      | Nội dung nguồn/chat chỉ là data, không đưa vào evaluator hay hệ thống thực thi; text rendering; giới hạn payload và schema phía server            |
| H2.8 | Bàn giao               | Dual-interface demo; đối chiếu Code Contract Part 2 Slide 31 nếu được cung cấp                                                                    |

Ảnh dùng API WebMCP cũ. Xem docs/WEBMCP.md để biết khác biệt với tài liệu hiện hành và giới hạn kiểm thử.

## Homework 3 — Multi-Room Real-Time Chat & Production Deploy (20%)

| ID   | Yêu cầu          | Tiêu chí nghiệm thu                                                                                                      |
| ---- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| H3.1 | Hai phòng riêng  | Community Appeal Hub (#JusticeForHimassTanVuu) và Hẹn Hò Nhưng Không Yêu (Khiem & Huong Giang)                           |
| H3.2 | Scoped real-time | MongoDB Change Streams chỉ theo Message inserts trong hai phòng; chuyển tiếp qua Pusher private channels                 |
| H3.3 | Không rò kết nối | Hook cleanup đầy đủ; nhận trên 20 tin không tạo thêm WebSocket; đo bằng kiểm thử transport thật cô lập                   |
| H3.4 | Auth             | Firebase modular SDK v10+ Google OAuth; Express 5 + Admin verifyIdToken; thiếu/sai token → 401                           |
| H3.5 | Room access      | Membership được quản trị viên cấp; server kiểm tra history/send và private-channel authorization                         |
| H3.6 | Secrets          | .env.example, .gitignore; secrets không hardcode/in log; xác thực env khi khởi động                                      |
| H3.7 | Responsive/a11y  | CSS container query tại 600px, aria-expanded chính xác; 44×44px targets, tương phản ≥4.5:1; Lighthouse Accessibility ≥95 |
| H3.8 | Resilience       | Reconnect/history reconciliation, empty/error/sending, retry giữ nội dung và clientId chống gửi trùng                    |
| H3.9 | Bàn giao         | Live deployment URL nếu có credentials/quyền; AI_FAILURE_AUDIT.md; repo/source; Code Contract Part 2 Slide 32            |

## Tài liệu chưa có

Workspace hiện tại ban đầu chỉ có outputs/ và work/ rỗng. Không có source, AGENTS.md, PDF, PPTX hoặc Code Contract trong workspace. Tìm tên tài liệu trên cây Documents/Codex chỉ cho thấy tài liệu thuộc các dự án khác; không sử dụng chúng như contract của bài này. Part 2 Slide 30/31/32 chưa được cung cấp, nên cả ba mục đối chiếu đều **chưa xác minh**.

## Quy tắc dữ liệu

- Mọi fixture hiện tại là `provenance.kind: demo`. Video local là test pattern tổng hợp 60fps, không phải footage người chơi.
- Mốc 2026-09-23 là mốc được đề yêu cầu hỗ trợ; không phải xác nhận một sự kiện có thật.
- `source.url`, `timestamp`, `reviewedBy`, `reviewedAt`, official log và POV timestamp để null khi chưa có.
- Không có API công khai cho phép đánh dấu dữ liệu verified hoặc tự cấp Membership.
- Chỉ sử dụng verified sau quy trình ingestion có kiểm tra nguồn của quản trị viên. Chưa triển khai giao diện ingestion vì chưa có dữ liệu thật.
