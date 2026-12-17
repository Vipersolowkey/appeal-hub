# AI failure audit

Ngày thực hiện: 2026-12-17. Chỉ ghi các vấn đề thực sự quan sát trong phiên này. Chưa có log production hoặc feedback người dùng thực tế.

| Vấn đề                                                                                                         | Tác động                                                   | Phát hiện                              | Cách sửa                                                                                                                          | Trạng thái                                                      |
| -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Bản cài jsdom mới nhất yêu cầu Node 24.15 trong khi máy là 24.14                                               | Nguy cơ môi trường kiểm thử không tương thích              | npm EBADENGINE                         | Dùng jsdom 26 và lockfile                                                                                                         | Test client đã chạy thành công                                  |
| Bản backend đầu tiên truyền string rộng vào trường enum Mongoose 9                                             | Build TypeScript thất bại                                  | npm run build                          | Parse roomId bằng Zod enum trước mọi query                                                                                        | Build sau sửa thành công                                        |
| Một tham số error middleware bị lint báo unused                                                                | Lint không qua                                             | npm run lint                           | Giữ chữ ký 4 tham số Express và dùng void cho next                                                                                | Lint sau sửa thành công                                         |
| Lệnh ffmpeg đầu tiên dùng tùy chọn không được binary 2013 hỗ trợ                                               | Chưa sinh được video demo                                  | Exit code và thông báo ffmpeg          | Dùng testsrc và các tùy chọn được binary hỗ trợ                                                                                   | MP4 tổng hợp 60fps đã tạo, Chrome phát được                     |
| Browser test đầu tiên chờ phát video trong khi video còn dưới viewport và chưa đạt ngưỡng IntersectionObserver | Test timeout; không phải bằng chứng lifecycle video bị lỗi | Playwright timeout tại waitForFunction | Cuộn feed vào viewport trước khi kiểm tra phát/dừng                                                                               | Browser test sau sửa đã qua                                     |
| Cấu hình Docker ban đầu để tsx ở devDependencies nhưng npm start cần tsx sau npm ci --omit=dev                 | Image production sẽ thiếu runtime executable               | Rà soát Dockerfile và package.json     | Chuyển tsx sang dependencies                                                                                                      | Đã sửa cấu hình; Docker build chưa xác minh vì daemon chưa chạy |
| Đề dùng API WebMCP cũ; nếu chép nguyên sẽ không tương thích API hiện hành                                      | Native tool registration/cleanup có thể không hoạt động    | Đối chiếu tài liệu Chrome/WebML        | document.modelContext ưu tiên, navigator fallback, async register, AbortSignal cleanup; requestUserInteraction chỉ khi runtime có | Adapter tests qua; Chrome 158 test không có WebMCP native       |
| Một lệnh npm build được gọi từ workspace cha chưa có package.json                                              | Lệnh không chạy, không làm thay đổi source                 | ENOENT package.json                    | Chạy lại trong outputs/appeal-hub                                                                                                 | Build đúng thư mục đã qua                                       |

Không có kết luận esports hay trích dẫn nguồn trận đấu được tạo trong phiên này. Dữ liệu thiếu được giữ null hoặc trả insufficient_evidence. Bản nháp là template cục bộ; chưa có suy luận LLM bên ngoài để đánh giá độ chính xác.

## Ranh giới chưa kiểm chứng

Rà soát Homework 2 phát hiện preview đồng thời có thể vượt qua kiểm tra busy trước await và hủy dialog chưa thu hồi ticket. Đã giữ operation slot trước await, thêm API cancel gắn UID và kiểm thử abort/unmount/đồng thời. Browser adapter fixture ban đầu timeout do tsx đưa helper __name vào function được Playwright serialize; đã chuyển fixture sang JS độc lập, sau đó kiểm tra qua. Test offset frame ban đầu dùng equality chính xác với số thực; đổi sang toBeCloseTo và phép tính trực tiếp ms×60/1000. Không dùng các test double này để tuyên bố WebMCP native đã hoạt động.

Rà soát Homework 1 tiếp theo phát hiện và sửa: video không tự phát lại khi quay về tab dù vẫn còn trong viewport; nhãn và poster video bị gắn cố định là demo; request lọc chưa có test trả kết quả sai thứ tự. Đã bổ sung state vùng nhìn cho visibilitychange, nhãn theo metadata, poster có điều kiện và test request cũ trả về trễ. 32 tests và kiểm tra Chrome riêng Homework 1 đã qua; xem docs/HOMEWORK1.md.

- Live Google OAuth, Firebase Admin credential thực tế, Pusher cloud và public deployment chưa được chạy.
- Native WebMCP browser agent chưa được chạy. Test mock/adapter không thay thế tích hợp native.
- Ticket xác nhận không phải bằng chứng cryptographic về thao tác của người dùng khi tác nhân đã nắm quyền cùng origin; xem ARCHITECTURE.md.
- Lighthouse không chứng nhận toàn bộ WCAG, không kiểm tra mọi trạng thái động hay thiết bị trợ năng.
- Chưa có Code Contract Part 2 Slide 30/31/32 để so sánh.

## Rà soát Homework 3

- Phát hiện dependency generation của hook khiến mỗi lần Tải lại khởi tạo Pusher mới. Đã tách reload history; unit và Chrome với useChat thật xác nhận 25 tin và reload vẫn một WebSocket.
- Token callback cũ có thể về muộn sau đổi tài khoản. Đã thêm generation/alive guard, kiểm thử bằng modular Firebase SDK test double. Không gọi đây là live OAuth.
- Publisher ban đầu bỏ event sau một lỗi publish. Đã thêm ba lần thử và counters lỗi; replica-set integration xác nhận retry một lỗi tạm thời. Vẫn chưa có durable outbox/resume qua process restart.
- Build sau khi bổ sung test room history bắt lỗi TypeScript string rộng thay vì enum. Đã sửa fixture loop thành tuple as const; không bỏ type checking.
- Target brand link ban đầu cao dưới 44px. Đã bổ sung minimum target; Chrome đo lại các target mobile hiện trong viewport đều đạt ≥44×44px. Không suy diễn rằng phép đo này chứng nhận toàn bộ WCAG.
- Docker daemon và cấu hình dịch vụ thật vẫn thiếu. Không tạo public deployment URL, cloud credentials hoặc báo cáo live Firebase/Pusher giả.

## Rà soát cuối trước khi nộp (2026-12-17)

- CSP production chỉ có `script-src 'self'`, trong khi Firebase `signInWithPopup` tải `https://apis.google.com/js/api.js`. Tái hiện trên Chrome với bản build dùng Firebase config giả và header thật từ `createApp`: script bị chặn, UI báo `auth/internal-error`. Demo và test dùng SDK mock nên 57 test cũ không phát hiện. Đã cho phép đúng origin `https://apis.google.com` trong script-src, thêm regression test; chạy lại cùng phép thử thì loader và `/__/auth/iframe` tải được. Chưa hoàn tất đăng nhập bằng tài khoản Google thật.
- Client giữ ID token và chờ `onIdTokenChanged` để nhận token mới, nhưng listener công khai này không bật proactive refresh của Firebase Auth (SDK chỉ bật khi có internal listener). Phát hiện qua rà soát code và đối chiếu source SDK đã cài; hệ quả là request trả 401 sau khi token 1 giờ hết hạn. Đã gọi `getIdToken()` định kỳ khi đang theo dõi auth, dừng khi unsubscribe; test fake timers đỏ trước khi sửa và xanh sau khi sửa. Chưa chạy phiên thật dài hơn 1 giờ.
