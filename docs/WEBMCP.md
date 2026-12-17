# WebMCP compatibility — kiểm tra ngày 2026-12-17

Rà soát tiếp theo bổ sung lease chống đăng ký trùng, operation slot chống preview đồng thời và thu hồi ticket khi hủy. Xem [báo cáo Homework 2](HOMEWORK2.md). Report mới nhất là reports/homework2-browser.json, tách native-unavailable fallback khỏi adapter fixture.

Tài liệu đã đọc:

- [Chrome API updates](https://developer.chrome.com/docs/ai/webmcp/updates)
- [Chrome Imperative API](https://developer.chrome.com/docs/ai/webmcp/imperative-api)
- [WebML proposal cũ, 2025-08-13](https://webmachinelearning.github.io/webmcp/docs/proposal.html)
- [WebML current specification](https://webmachinelearning.github.io/webmcp/)

Đề dùng navigator.modelContext, unregisterTool và client.requestUserInteraction. Tài liệu Chrome hiện hành chuyển modelContext sang document, đăng ký async và dùng AbortSignal cho việc gỡ tool. Code feature-detect document trước rồi navigator, await registerTool, abort controller khi unmount và gọi unregisterTool nếu runtime cũ có.

requestUserInteraction có trong proposal cũ; trang imperative hiện hành không mô tả API này. Code chỉ gọi khi object runtime thực sự cung cấp method, không tạo method giả hoặc gắn polyfill vào navigator. Nếu không có, dùng dialog tương tác thật trong giao diện, vẫn bắt buộc bước duyệt trước commit.

Ba tool có JSON Schema từ cùng Zod schema dùng server; read-only hints và untrustedContentHint được khai báo. Adapter có unit tests về async registration cleanup, refusal và abort. Trình duyệt kiểm thử thực tế và kết quả feature detection nằm ở reports/browser-results.json. Test adapter bằng mock không chứng minh tích hợp native browser agent; không tuyên bố đạt phần đó khi runtime không cung cấp WebMCP.

Đăng ký tool gắn lifecycle của App, callbacks ổn định qua useCallback. Giao diện React không dùng StrictMode replay cho native registrations trong môi trường development. Kết quả tool đọc xuất hiện cả UI và lời đáp cho agent; kết quả draft không chứa confirmation ticket.
