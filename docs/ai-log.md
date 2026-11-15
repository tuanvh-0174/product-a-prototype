# Nhật ký làm việc với AI — LAB-2

## Giờ thật (gộp theo tuần)
| Tuần | Việc | Giờ |
|---|---|---|
| 2026-11-09 → 11-15 | Chốt phạm vi, plan, P1 (khung + đăng nhập), P2 (DB, RLS, seed) | ~5h |

## Skill / công cụ đã dùng
- `tkm:takumi` chạy từng phase có điểm dừng; `tkm:search-docs` tra Next.js `proxy.ts` và `@supabase/ssr` trước khi code Phase 1.
- Agent `tester` (gọi API bằng curl), agent `reviewer` (review code), `npm run build`.
- P2: agent `tester` probe trực tiếp trên DB đang chạy (`supabase/checks/phase-02-checks.sql`, C1–C10, chạy trong một transaction rồi ROLLBACK), `supabase db query --remote`.
- P3b: agent `planner` so sánh next-intl với bộ từ điển tự viết (chọn tự viết); tester bấm thử trên trình duyệt bằng thư viện Playwright (Chromium headless), chụp màn hình từng ngôn ngữ.
- P3: script Python gọi API theo từng vai trò (103 trường hợp: 401/403/2xx, 409, 422, tạm dừng vai trò); gọi thẳng PostgREST bằng JWT của từng tài khoản demo để thử đọc cột nhạy cảm; agent `debugger` sửa lỗi tester bắt được; agent `reviewer` review rồi xem lại riêng commit sửa.

## Chỗ AI sinh sai
| # | Phase | AI sinh gì | Phát hiện bằng cách nào | Sửa thế nào | Commit |
|---|---|---|---|---|---|
| 1 | P1 | `create-next-app` mặc định bật `cacheComponents: true`, AI implementer giữ nguyên; các phase sau sẽ bị ép ràng buộc Suspense / dynamic | Review ở bước forge (orchestrator đọc `next.config.ts`) | Tắt `cacheComponents` | b5204db |
| 2 | P1 | Validate đăng nhập trả thông báo mặc định tiếng Anh của zod ("Invalid input: expected string, received undefined") | Tester gọi curl với body `{}` | Thông báo tiếng Việt theo từng ô; body không phải object thì trả thông báo chung | 0d76307 |
| 3 | P1 | Logout "fail open": Supabase lỗi mạng thì cookie phiên vẫn còn, người dùng tưởng đã đăng xuất | Reviewer | Vẫn xoá cookie `sb-*` khi `signOut` lỗi | 0d76307 |
| 4 | P1 | Một loạt lỗi nhỏ ở lớp API/bảo mật: login công khai không giới hạn độ dài input; `map-db-error` thiếu 40001/40P01...; redirect dựng từ `request.url`; thiếu security headers; lỗi cấu hình làm lộ tên backend | Reviewer chấm 8/10 (approve-with-fixes); sửa xong review lại 9/10 SEALED | Thêm giới hạn độ dài; bổ sung SQLSTATE; dựng redirect từ `nextUrl` đã clone; thêm security headers trong `next.config.ts`; thông báo cấu hình chung chung | 0d76307 |
| 6 | P2 | Policy SELECT đầu tiên của `profiles` dùng `(true)`: phiên mà mọi vai trò đều 停止 vẫn đọc được email của tất cả người dùng | Reviewer; probe trực tiếp trên DB chứng minh trước khi sửa (thấy 8 dòng) và sau khi sửa (0 dòng) | Migration 0009: bỏ policy cũ, policy mới yêu cầu `has_role()` với ít nhất một vai trò 付与 | 847fc3e |
| 7 | P2 | Muốn thu hồi EXECUTE mặc định của hàm mới nên viết `alter default privileges … in schema public revoke execute …`: không có tác dụng, vì EXECUTE cho PUBLIC là mặc định toàn cục, default privileges theo schema chỉ cộng thêm được, không bớt được. Reviewer duyệt luôn lần đầu | Tester probe trực tiếp: hàm mới tạo vẫn gọi được bởi `anon` và `authenticated`; check C10 đỏ trước, xanh sau | Migration 0010: `alter default privileges for role postgres revoke execute on functions from public` (không có `in schema`) | 847fc3e |
| 8 | P2 | Logic xoá cookie `sb-*` bị chép ở cả route login và logout | Reviewer | Tách thành `lib/supabase/clear-supabase-cookies.ts`, hai route dùng chung | 847fc3e |
| 9 | P2 | Plan giả định lệnh Supabase CLI kiểu cũ: `db push` mặc định đẩy vào DB local (cần `--remote`), `db execute` không tồn tại ở v3.1 | Implementer chạy `--help` kiểm tra trước khi dùng; seed chạy bằng `db query --remote -f` | `db:push` = `npx supabase db push --remote`; seed dùng `db query --remote -f` | 847fc3e |
| 10 | P3 | Plan đặt tên migration `20261114000009_…` trong khi P2 đã dùng 0009 và 0010 | Orchestrator liệt kê `supabase/migrations/` trước khi giao việc | Đổi thành 0011 | f3fefcc |
| 11 | P2→P3 | RLS của P2 chỉ lọc theo dòng: ROLE-001/003/004 gọi thẳng PostgREST vẫn đọc được `participants.contact` (spec chỉ cho 005/009). API P3 giấu đúng, nhưng lớp DB thì lộ | Implementer P3 tự nêu nghi ngờ; probe `select=contact` bằng JWT từng vai trò: trước khi sửa 200, sau khi sửa 403 | Migration 0012: thu hồi SELECT cả bảng, cấp lại theo từng cột trừ `contact`; `contact` đọc qua hàm `participant_contact()` có kiểm tra vai trò | c078755 |
| 12 | P2→P3 | Cùng lỗi với `profiles.email`: 6 vai trò ngoài 007/009 gọi thẳng PostgREST đọc được email mọi người dùng. Lần sửa `contact` không tự rà sang bảng khác | Tester (check 20) probe `profiles?select=email` | Migration 0013 + hàm `account_emails()`; `/api/me` lấy email từ phiên đăng nhập | 91c0384 |
| 13 | P3 | `z.uuid()` nhận UUID viết hoa; so chuỗi với id phiên nên admin gửi id của mình bằng chữ hoa thì lọt bước chặn tự đổi vai trò (BR-004) ở API. RLS vẫn chặn nhưng trả sai mã (403/409 thay vì 422) | Reviewer | Chuẩn hoá id về chữ thường trong schema zod và khi so với id phiên | 8141151 |
| 14 | P3 | PATCH người tham gia thiếu trường `contact` thì ghi đè thành null; tạo thành công nhưng đọc lại lỗi thì trả 500; còn export không dùng | Reviewer | Thiếu trường thì giữ nguyên; trả 201 kèm id; xoá export thừa | 8141151 |
| 15 | P3 | `try/catch` trong Server Component nuốt mất tín hiệu render động của Next, build lỗi | `npm run build` | Gọi `unstable_rethrow` trong `catch` | f3fefcc |
| 16 | P1–P3 | Prompt giao việc mặc định thêm dòng `Co-Authored-By: Claude` vào commit, trong khi người dùng muốn commit chỉ đứng tên mình | Người dùng xem lịch sử commit | Xoá dòng đó khỏi mọi commit (`git filter-branch --msg-filter`), force push; từ đó không thêm nữa | (viết lại lịch sử) |
| 19 | P3b | Câu lỗi của form được dịch ngay lúc bấm gửi rồi lưu vào state: đổi ngôn ngữ thì câu lỗi cũ vẫn giữ ngôn ngữ trước (trang tiếng Việt nhưng lỗi tiếng Nhật). Lỗi ở 3 form chính và 5 chỗ khác | Tester bấm thử bằng Playwright: chọn ja, nhập sai mật khẩu, đổi sang vi | Lưu khoá dịch (`ErrorRef`), dịch lúc hiển thị (`useErrorText`) | 19ddbd9 |
| 20 | P3b | Kỳ vọng sai trong bài kiểm tra: đòi đổi ngôn ngữ được khi hộp thoại đang mở, trong khi hộp thoại modal phải khoá phần nền phía sau | Orchestrator đọc lại 2 trường hợp trượt (SD2, AD3) | Đổi thành kiểm tra nút ở header bị khoá khi hộp thoại mở; lần chạy lại 59/59 | (script kiểm thử) |
| 21 | P3b | Phase file ghi lỗi trùng mã hiện dạng toast, nhưng code hiện ngay dưới ô nhập | Tester đối chiếu spec với code | Người dùng chọn giữ hiện dưới ô nhập; sửa câu chữ trong phase file | — |
| 23 | P3c | Ngăn kéo menu trên điện thoại không giữ được focus: bấm Tab vài lần là focus thoát ra trang phía sau; Esc lần đầu không đóng ngăn kéo vì tooltip ẩn của sidebar nuốt mất phím | Tester bấm thử bằng Playwright ở 390px; debugger lần ra nguyên nhân (bẫy focus của base-ui chờ một khung hình mới chuyển focus, kịp để trình duyệt nhảy ra ngoài) | Bắt phím Tab ngay trong `sheet.tsx` và chuyển vòng đồng bộ; tắt tooltip khi sidebar không ở dạng thu gọn | 20d7cdf |
| 24 | P3c | Viền focus chỉ đạt 2.35:1 so với nền (WCAG yêu cầu tối thiểu 3:1) | Tester đo độ tương phản trên trình duyệt | Đổi token `--ring` cho cả giao diện sáng và tối; đo lại 3.43–6.46:1 | 20d7cdf |
| 25 | P3c | Avatar ghép 2 chữ cái đầu theo kiểu tên tiếng Anh nên tên tiếng Nhật thành "照デ"; nhãn "Mock" hiện trên trang chi tiết người tham gia dù danh sách này là dữ liệu thật | Tester đối chiếu ảnh chụp màn hình | Avatar lấy một ký tự; bỏ nhãn Mock ở trang chi tiết | 20d7cdf, 8593510 |
| 26 | P4 | Plan đặt tên migration `…0010_rpc_…` dù 0001–0013 đã dùng | Orchestrator liệt kê `supabase/migrations/` trước khi giao việc | Đổi thành 0014 | e446560 |
| 27 | P3→P4 | Form hiện câu lỗi khi rời ô nhập, chèn thêm dòng làm nút Lưu tụt xuống ~26px: cú bấm Lưu đầu tiên rơi vào khoảng trống, không gửi gì. Lỗi có từ form người tham gia P3, P4 lặp lại ở form nhập lô | Implementer P4 tự thấy ở form lô; tester bấm thử bằng Playwright tái hiện ở form người tham gia P3 | Ô nhập chung (`FormField`) giữ sẵn một dòng cao cố định, câu lỗi thay chỗ dòng gợi ý; nút Lưu lệch 1px, bấm lần đầu là ăn | 4442650, 1097429 |
| 28 | P4 | Mã thẩm định gửi lên sai định dạng thì báo câu "người khác vừa thẩm định" (mượn nhầm thông báo 409); chú thích code có ví dụ tiếng Việt lọt ra ngoài từ điển | Tester (đối chiếu câu lỗi; quét chữ tiếng Việt) | Dùng câu "dữ liệu không hợp lệ" chung; đổi ví dụ trung tính | 4442650 |
| 30 | P5 | Spec F004/F005 lệch nhau và lệch phase file: tên mã lỗi (`LOT_NOT_OPEN`), thứ tự kiểm tra số lượng/tư cách, chỗ kiểm tra khoá ngày khi bắt đầu giao (route hay RPC) | Implementer đối chiếu spec với phase file trước khi code; reviewer xác nhận | Theo phase file và quyết định C2: kiểm tra trong RPC, `LOT_NOT_TRADABLE`, tư cách trước số lượng; tài liệu sửa theo code | 47337a9 |
| 31 | P5 | Lỗi tạm thời của Supabase Auth (`AuthRetryableFetchError`) bị coi là chưa đăng nhập → 401, người dùng có thể bị đẩy ra trang đăng nhập khi Auth chập chờn (code từ P1) | Tester thấy 1/195 lần trượt ngẫu nhiên, đọc log server | Dời sang P7: trả 503 cho lỗi tạm thời | — |

Ghi chú P2: người dùng tự đăng nhập bằng trình duyệt cả 8 tài khoản demo (role001–005, 007–009, đều vào được), và thử tài khoản không có vai trò 付与 để xem phản hồi 403 `NO_ACTIVE_ROLE` (BR-001).

## Chỗ AI làm đúng điều plan đã cảnh báo
| # | Phase | Điều plan cảnh báo | AI làm gì | Kiểm chứng |
|---|---|---|---|---|
| 5 | P1 | Next 16 đổi `middleware.ts` thành `proxy.ts`; `getSession()` không an toàn ở server; `@supabase/auth-helpers-nextjs` đã cũ | Dùng `proxy.ts`, dùng `getUser()`, không cài auth-helpers | Đối chiếu tài liệu nextjs.org và kết quả `npm run build` |
| 17 | P3 | Plan cảnh báo: chỉ ẩn menu ở UI mà API không kiểm tra vai trò; lộ service role key | Mọi route gọi `requireRole` trước khi đọc body/DB; admin client chỉ dùng ở `app/api/accounts/route.ts`, có `server-only` | Rà tĩnh 15 handler; grep `admin-client`, `NEXT_PUBLIC_.*SERVICE`; gọi API sai vai trò → 403 |
| 18 | P3 | (Không có trong plan) Thu hồi cột `contact` sẽ làm hỏng view truyền cả dòng vào hàm | Implementer migration 0012 tự phát hiện, thêm phiên bản hàm nhận từng cột; quy tắc B13 vẫn ở một chỗ | Đối chiếu view với quy tắc B13: 19 dòng, 0 lệch |
| 22 | P3b | Plan cảnh báo: dịch luôn giá trị DB rồi dùng bản dịch để so sánh; đọc cookie không kiểm tra; nạp cả 3 từ điển vào trình duyệt | DB giữ nguyên giá trị, chỉ đổi nhãn hiển thị; cookie lọc theo danh sách `en/vi/ja`; trình duyệt chỉ nhận từ điển đang chọn | curl với cookie `xx`, `ja<script>` → tiếng Anh; kiểm tra bundle; thiếu/thừa khoá thì build lỗi |
| 29 | P4 | Plan cảnh báo: chỉ kiểm tra đơn vị ở giao diện; RPC thiếu kiểm tra vai trò; hai người thẩm định cùng lúc | Kiểm tra số lẻ theo `units.decimal_places` ở cả 3 lớp (form, zod, RPC); `has_role()` là lệnh đầu tiên của RPC; khoá dòng lô `FOR UPDATE` rồi so `based_on` | 1.5 thùng → 422; gọi thẳng RPC bằng JWT sai vai trò → 403; 4 request cùng lúc × 3 vòng → đúng 1 thành công, 3 bị 409 |
| 32 | P5 | Plan cảnh báo: kiểm tra số lượng/tư cách chỉ ở UI; trừ `available_qty` không nguyên tử; quên tạo `deliveries`; giao vượt số lượng | Mọi kiểm tra nằm trong RPC `close_trade` / `record_delivery_piece`: khoá ngày `FOR SHARE`, khoá lô/lệnh giao `FOR UPDATE`, trừ và tạo lệnh giao trong cùng transaction; tư cách chỉ qua `participant_effective_status` | Bắn song song nhiều giao dịch vào lô nhỏ: không bao giờ bán vượt; 8 lần giao song song → đúng phần còn lại; 195 kiểm tra HTTP + 73 gọi thẳng DB bằng JWT sai vai trò |

Ghi chú P3: người dùng tự đăng nhập bấm thử ROLE-003, 005, 007, 009 trên trình duyệt ở điểm dừng. Dữ liệu thử `P3TEST*` (4 tài khoản vai trò 停止, 4 hồ sơ 失効) để lại trên DB vì ứng dụng không có chức năng xoá.

Ghi chú P3b: bản dịch en/ja (và nhãn tiếng Việt cho giá trị DB) do AI soạn, 20 file từ điển còn dòng `// REVIEW` chờ người bản ngữ duyệt. Hook bảo vệ bí mật chặn tester đọc `.env.local`; người dùng cho phép đọc một lần để chạy kiểm tra sau đăng nhập.

Ghi chú P3c: chỉ đổi khung (sidebar, topbar, giao diện sáng/tối, trang đăng nhập), trang chủ giữ nguyên. Tester chạy 39 bài kiểm tra HTTP và 35 bài bấm thử trên trình duyệt bản build thật (thu gọn sidebar có nhớ, giao diện tối không nháy trắng, không gọi tới trang chưa làm, đi được bằng bàn phím). Reviewer 9.5/10.

Ghi chú P4: chưa thử được "chưa mở ngày làm việc → 409" qua HTTP vì phải khoá ngày làm việc trên DB production; tester chứng minh ở mức DB trong transaction rollback. Dữ liệu thử P4TEST (lô, thẩm định) để lại trên DB. Hai lần chạy lại kiểm tra P3 tạo tài khoản thử `p3test-fbd20a`, `p3test-ef04c3` còn vai trò ROLE-003; bước vô hiệu hoá bằng script bị chế độ tự động chặn, chờ người dùng quyết.

Ghi chú P5: khoá ngày chỉ thử trong transaction rollback (không khoá ngày thật). Dữ liệu thử P5TEST (lô, giao dịch, lệnh giao, bên mua) để lại trên ngày 2026-11-14.
