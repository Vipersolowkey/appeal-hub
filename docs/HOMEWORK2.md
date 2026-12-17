# Homework 2 — Evidence & Chat Copilot

Ứng dụng phục vụ người dùng qua UI và cung cấp ba imperative tools khi runtime có WebMCP tương thích. Không gọi LLM bên ngoài: đọc dữ liệu, tính timestamp và tạo bản nháp bằng template cục bộ.

## Ba tool

| Tool                   | readOnlyHint | Kết quả                                                                                                                                         |
| ---------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| queryEvidenceTelemetry | true         | FPS samples/min/max/mean/standard deviation, sampleCount; recoil độ, sync offset ms; source/timestamp/provenance và trust                       |
| compareBanTimeline     | true         | Facts tách calculation; offsetMs/offsetFramesAt60Fps khi có nguồn review và ISO timestamps có timezone; thiếu dữ liệu trả insufficient_evidence |
| draftCommunityAppeal   | false        | Strict Zod/JSON Schema; hiển thị input/preview/nguồn; chỉ lưu Draft sau xác nhận, không gửi/xuất bản                                            |

Các tool khai báo untrustedContentHint:true. Read-only không sửa DB. Nguồn/chat/body draft chỉ là data, hiển thị React text/pre; không eval, innerHTML hoặc thực thi chỉ dẫn trong dữ liệu. Server kiểm tra schema, auth, payload 16KB, độ dài field và rate limit. /tools.json được export từ cùng Zod schemas; /llms.txt trỏ danh mục; robots.txt chặn /api/ nhưng không thay thế auth.

## API và runtime thực tế

Tài liệu đối chiếu ngày 2026-12-17: [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates), [Imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api), [proposal cũ về tương tác](https://webmachinelearning.github.io/webmcp/docs/proposal.html).

Code ưu tiên document.modelContext, fallback navigator.modelContext; chỉ đăng ký nếu registerTool là function. useEffect quản lý vòng đời, await registration, giữ lease theo context/name chống đăng ký trùng và cleanup nhầm owner. Unmount abort signal và gọi unregisterTool nếu runtime cũ có method. Execution dùng signal kết hợp để hủy request/review đang chờ. Optional waitForToolsUntil chỉ gọi khi runtime có.

requestUserInteraction được mô tả trong proposal cũ, không có trên trang imperative hiện hành. Chỉ gọi khi execution client thực sự cung cấp method; không tạo method/polyfill giả. Client từ chối hoặc không gọi callback thì không preview/commit. Khi API không có, dùng hộp duyệt trong trang.

Chrome headless 158 trên máy, secure context loopback, báo document.modelContext và navigator.modelContext là undefined. Xem reports/homework2-capabilities.json và phần native trong reports/homework2-browser.json. **Chưa kiểm thử native browser AI agent/WebMCP.** Phần adapterFixture trong report ghi rõ TEST DOUBLE; fixture chỉ được test script nạp, không thuộc application bundle.

## Consent flow

1. Validate và giữ operation slot trước await đầu tiên, chặn hai draft call chồng nhau.
2. Preview không tạo Draft trong DB. Ticket ngẫu nhiên 256 bit, gắn UID/body cố định, hạn 120 giây, không render hoặc trả trong tool result.
3. Hộp duyệt hiển thị input, body và nguồn. Hủy/abort/unmount trước commit gọi /api/drafts/cancel để thu hồi ticket; dùng lại trả 403. Nếu mất mạng khi thu hồi, client vẫn không gửi commit và ticket tự hết hạn phía server.
4. Xác nhận mới gọi /api/drafts/commit. Server chỉ nhận ticket đúng UID, chưa dùng/hủy/hết hạn; không nhận body tùy ý hoặc boolean confirmed. Double-click không gửi hai commit.

Ticket chặn bỏ qua preview, sửa body, reuse và đổi UID. Gọi trực tiếp tool draft vẫn phải chờ dialog. Tuy nhiên **không chứng minh cryptographic thao tác con người** với client đã có toàn quyền cùng origin/Bearer token: client đó có thể gọi REST preview/commit. Không tuyên bố chống quyền hạn đó; cần xác nhận ngoài quyền agent, chẳng hạn WebAuthn user verification, nếu muốn mức bảo đảm này. Sau khi người dùng duyệt và commit đã gửi, nút hủy khóa; abort muộn không phải rollback của DB write đã được chấp thuận.

## Bằng chứng kiểm thử

- reports/vitest-results.json: suite gồm API replica set, client lifecycle, Homework 1 và Homework 2.
- Schema sai/field dư, thiếu evidence, payload quá lớn, missing/invalid auth.
- Ticket sai UID/hết hạn/đã hủy/đã dùng/không tồn tại đều bị từ chối.
- Registration trùng, partial failure, async cleanup, stale execution, client refusal, concurrent preview, abort và late response sau unmount.
- FPS statistics, timestamps khác timezone/thiếu timezone, facts/calculation/missing tách riêng.
- reports/homework2-browser.json: fallback thật xác nhận hủy không commit, revoked ticket → 403, duyệt chỉ lưu draft, injection giữ nguyên dạng văn bản.
- Adapter fixture riêng: đủ ba tool; refusal không mở dialog; callback tương tác mở dialog và chờ duyệt; result không chứa ticket.
- reports/homework2-consent.png và homework2-fallback.png: ảnh app chạy thật.

Lệnh: `npm run lint`, `npm run build`, `npm test`; chạy demo rồi `npm run check:h2`. Browser kiểm thử không thay thế native integration hoặc chứng nhận an toàn trước mọi loại prompt injection của agent bên ngoài.

## Chưa xác minh

Không có Code Contract/PDF/PPTX của bài trong workspace: **chưa đối chiếu Part 2 Slide 31**. Chưa có official ban log/POV/telemetry thật có nguồn xác thực. Mốc 23/09/2026 từ đề và dataset chạy app vẫn là demo. Chưa có native browser agent hỗ trợ để nghiệm thu end-to-end.
