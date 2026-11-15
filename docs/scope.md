# Product A — Phạm vi prototype LAB-2 (bản chốt theo thực tế đã dựng)

> Cập nhật ở Phase 7 (2026-11-15) theo code đã dựng; bản gốc trước khi code là `lab2/docs/scope.md`. Đây là mục nộp số 4 (danh sách màn hình / tính năng + phần mock).

Nguồn: danh sách màn hình, feature list, user stories của LAB-1 (`lab1/project/04_screen-design/screen-list.md`, `lab1/deliverables/feature-list.md`, `lab1/deliverables/user-stories.md`).

Phương án: **luồng chính trọn vẹn** — phủ cả chuỗi nghiệp vụ tại chợ: lô → thẩm định → giao dịch (相対取引 / せり) → giao hàng → đối soát → khoá ngày → báo cáo ngày.

Trạng thái:
- **Thật** — màn hình điều hướng được, đọc/ghi Supabase qua Next.js API route (`app/api/**`), dữ liệu nằm trong DB (không hard-code).
- **Mock** — có màn hình hoặc nút nhưng dữ liệu/tính toán là mẫu; giao diện gắn nhãn "Mock".
- **Ngoài phạm vi** — không dựng trong LAB-2.

## 1. Màn hình làm thật

Vai trò lấy đúng theo code (`requireRole` của từng API, menu `ROLE_MENU`). R = chỉ xem, W = ghi.

| SCR-ID | Màn hình | Trang | API | Vai trò | Ghi chú |
|---|---|---|---|---|---|
| SCR-001 | Đăng nhập | `/login` | `POST /api/auth/login`, `POST /api/auth/logout` | Tất cả | Supabase Auth email/mật khẩu; chưa đăng nhập → về `/login`, gọi API → 401 |
| SCR-003 | Trang chủ (menu theo vai trò) | `/` | `GET /api/me` | Tất cả | Menu chỉ hiện chức năng của vai trò; tài khoản không còn vai trò hiệu lực → 403 và đăng xuất |
| SCR-010 | Danh sách tài khoản, tạo tài khoản | `/accounts` (hộp thoại tạo) | `GET·POST /api/accounts` | 007 W, 009 R | Tạo tài khoản qua Auth admin API (service-role, chỉ ở route này) |
| SCR-011 | Chi tiết / sửa tài khoản, gán vai trò | `/accounts/[id]` | `GET·PATCH /api/accounts/[id]`, `POST /api/accounts/[id]/roles`, `PATCH /api/accounts/[id]/roles/[roleCode]` | 007 W, 009 R | Cấp / đình chỉ / mở lại vai trò; không tự đổi vai trò của mình |
| SCR-020 | Danh sách người tham gia | `/participants` | `GET /api/participants` | 003, 004, 009 R; 005 W | Lọc theo loại, trạng thái hiệu lực |
| SCR-021 | Chi tiết / đăng ký hồ sơ người tham gia | `/participants/[id]`, `/participants/new` | `POST /api/participants`, `GET·PATCH /api/participants/[id]`, `POST /api/participants/[id]/status` | 005 W; 003, 004, 009 R | 4 loại, trạng thái 有効 / 一時停止 / 失効; `contact` chỉ 005 và 009 thấy |
| SCR-022 | Cảnh báo sắp hết hạn tư cách | `/participants/expiring` | `GET /api/participants/expiring` | 003, 005, 009 R | Mặc định 30 ngày |
| SCR-030 | Danh sách lô | `/lots` | `GET /api/lots` | 001–005, 009 R | 100 lô mới nhất, hiện số lượng khả dụng |
| SCR-031 | Tiếp nhận lô | `/lots/new` | `POST /api/lots`, `GET /api/lot-masters` | 001 W | Thùng = số nguyên, kg = 1 chữ số thập phân |
| SCR-032 | Chi tiết lô | `/lots/[id]` | `GET /api/lots/[id]` | 001–005, 009 R | Trạng thái lô, lịch sử thẩm định |
| SCR-033 | Ghi kết quả thẩm định | `/lots/[id]/appraisal` | `POST /api/lots/[id]/appraisals` | 002 W | Chọn từ danh mục 記録候補; ngày đã khoá → 409 |
| SCR-040 | Nhập / chốt 相対取引 | `/trades/aitai` | `GET /api/trades/options`, `POST /api/trades/aitai` | 003 W | Từ chối bên mua không 有効; không vượt số lượng khả dụng |
| SCR-041 | Ghi kết quả せり | `/trades/seri` | `POST /api/trades/seri` | 003 W | Màn hình đề nêu đích danh |
| SCR-042 | Danh sách giao dịch | `/trades` | `GET /api/trades` | 003, 005, 009 R | 50 dòng / trang, lọc theo lô, bên mua, loại |
| SCR-060 | Theo dõi giao hàng | `/deliveries` | `GET /api/deliveries` | 003, 005, 009 R; 004 W | 待機中 / 引渡し中 / 完了 |
| SCR-061 | Chi tiết giao hàng, ghi từng lần giao, xác nhận hoàn tất | `/deliveries/[id]` | `GET /api/deliveries/[id]`, `POST …/start`, `POST …/records`, `POST …/complete` | 004 W; 003, 005, 009 R | Tổng đã giao không vượt số lượng giao dịch |
| SCR-050 | Bảng đối soát ngày | `/reconciliation` | `GET·POST /api/reconciliations`, `POST /api/reconciliations/[id]/confirm` | 005 W; 008, 009 R | Lập / lập lại bản 暫定, xác nhận |
| SCR-051 | Khoá ngày nghiệp vụ | `/business-days` | `GET /api/business-days`, `POST /api/business-days/[date]/lock` | 005 W; 008, 009 R | Khoá một chiều; ngày đã khoá chặn ghi giao dịch, thẩm định, giao hàng |
| SCR-090 | Báo cáo ngày | `/reports/daily` | `GET /api/reports/daily` | 005, 008, 009 R | Xem bảng trên màn hình |
| — | Nhật ký kiểm toán (ghi) | — | — | — | Trigger DB ghi trước/sau mỗi lần đổi dữ liệu nghiệp vụ; không có màn hình tra cứu |

### 1.1 Quy tắc nghiệp vụ làm thật

Mọi quy tắc nằm trong hàm SQL `SECURITY DEFINER` (một transaction, khoá dòng), API chỉ chuyển lỗi thành mã HTTP. Có test API tự động (`npm run test:api`, xem README):

| Quy tắc | Ở đâu | Test |
|---|---|---|
| Chưa đăng nhập → 401 cho mọi `/api/*` | `proxy.ts` | T1 |
| Sai vai trò → 403 | `requireRole` ở mọi route + `has_role()` trong RPC | T2 |
| Chốt giao dịch từ chối bên mua không 有効 (失効, 一時停止) — F-004 | `close_trade` | T3 |
| Số lượng chốt không vượt số lượng khả dụng của lô — F-009 | `close_trade` | T4 |
| Ngày đã khoá: không tạo giao dịch (相対, せり), không ghi lần giao, không thẩm định — F-016 | `close_trade`, `record_delivery_piece`, `record_appraisal` | T5, T6 |
| Tổng đã giao không vượt số lượng giao dịch | `record_delivery_piece` | T7 |
| Thông báo lỗi theo ngôn ngữ đang chọn, mã lỗi không đổi | `lib/api/json-response.ts` | 2 ca ngôn ngữ |
| Supabase Auth tạm thời không phản hồi → 503, không đăng xuất người dùng | `proxy.ts`, `requireRole` | ca 503 (chạy khi bật) |

### 1.2 Bảo mật đã kiểm (Phase 7)

- Mọi API trừ `auth/login` và `auth/logout` gọi `requireRole` (28/30 route). Ngoại lệ chấp nhận có chủ đích: `auth/logout` không có `requireRole`, vì người dùng chưa có vai trò đang hoạt động vẫn phải đăng xuất được; `proxy.ts` vẫn đòi phiên hợp lệ. RLS bật trên cả 15 bảng; 16/16 hàm `SECURITY DEFINER` đặt `search_path`; `audit_logs` không đọc được từ client; không hàm nào gọi được bằng `anon`.
- Service-role key chỉ ở `lib/supabase/admin-client.ts` (dùng cho tạo tài khoản) và script seed; ESLint chặn mọi file khác nạp admin client, kể cả import tĩnh, re-export (`export ... from`), `import()` động và `require()`. Bundle phía trình duyệt không chứa key này; biến `NEXT_PUBLIC_` chỉ có URL và anon key; lịch sử git không có bí mật.

## 2. Phần mock

| Hạng mục | Feature | Mock thế nào | Vì sao mock | Nếu làm thật cần gì |
|---|---|---|---|---|
| Yêu cầu điều chỉnh + phê duyệt | F-017, F-018 | Trang `/mock/adjustment-requests` và `/new`: danh sách mẫu, nút gửi / duyệt không ghi DB | Luồng 2 bước có phân quyền phê duyệt, vượt 8 giờ | Bảng yêu cầu + trạng thái, quyền phê duyệt, áp giá trị mới vào giao dịch đã chốt, ghi nhật ký |
| Tính 完納奨励金 | F-026, F-027 | Trang `/mock/incentive` và `/mock/incentive/[buyer]`: kết quả mẫu theo kỳ | Tính toán sâu theo biểu phí có phiên bản | Bảng phiên bản quy định (F-025), dữ liệu thanh toán (F-045), job tính theo kỳ, sinh chênh lệch kỳ sau |
| Thông báo | F-028, F-029 | Badge số thông báo cố định trên thanh trên cùng, nhãn "Mock" | Tích hợp bên thứ ba (email/push) | Dịch vụ gửi mail (Resend/SES), hàng đợi gửi lại, cấu hình theo sự kiện |
| Xuất CSV / dữ liệu kế toán | F-032, F-033 | `/mock/accounting-export` tải file CSV mẫu cố định; nút "Xuất CSV" và "In" ở báo cáo ngày chỉ hiện thông báo | Định dạng hệ thống kế toán chưa xác nhận | Đặc tả định dạng từ khách, API xuất theo bộ lọc |
| MFA, khoá sau 5 lần sai | F-001 | Không bật; ghi chú trên màn hình đăng nhập | Cấu hình bảo mật phức tạp, không cần cho demo | Supabase MFA (TOTP), đếm lần sai + khoá tạm |
| Upload ảnh thẩm định / bằng chứng | F-037 | Ô chọn ảnh trên màn hình thẩm định, file không được lưu | Lưu trữ file ngoài phạm vi demo | Supabase Storage + chính sách truy cập |

### 2.1 Màn hình mock đã dựng

Chỉ ROLE-005 vào được (menu "Màn hình Mock" → `/mock`); vai trò khác gõ thẳng địa chỉ thì bị từ chối. Mọi trang mang badge "Mock", dữ liệu là hằng số duy nhất trong `lib/mock/sample-mock-screen-data.ts` (mã MB- / MT- / ADJ- để không lẫn với dữ liệu thật), mọi nút gửi / duyệt / tính chỉ hiện thông báo "Mock — không ghi dữ liệu", không có route ghi nào.

| Route | Màn hình (LAB-1) | Mock thế nào |
|---|---|---|
| `/mock` | Danh mục các trang mock | Liên kết tới 4 trang dưới |
| `/mock/adjustment-requests/new` | Tạo yêu cầu điều chỉnh (SCR-052) | Form trên giao dịch mẫu; kiểm tra số lượng / lý do chỉ ở giao diện |
| `/mock/adjustment-requests` | Danh sách / phê duyệt điều chỉnh (SCR-053) | 3 yêu cầu mẫu (chờ duyệt / đã duyệt / từ chối); Duyệt / Từ chối không đổi trạng thái |
| `/mock/incentive` | Kết quả 完納奨励金 theo kỳ (SCR-073) | 2 kỳ mẫu; Tính / Chốt chỉ báo Mock |
| `/mock/incentive/[buyer]` | Chi tiết theo bên mua (SCR-074) | Số liệu mẫu của một bên mua trong kỳ |
| `/mock/accounting-export` | Xuất CSV kế toán (F-032 / F-033) | Tải `accounting-export-sample.csv` cố định qua `GET /api/mock/accounting-export` (ROLE-005, không đọc DB) |

## 3. Ngoài phạm vi (so với LAB-1)

| Hạng mục | Feature / SCR | Lý do |
|---|---|---|
| Đổi mật khẩu / thiết lập MFA | SCR-002 | Không cần cho demo; Supabase Auth đã có reset |
| Danh mục nền, lịch chợ, mở ngày nghiệp vụ mới | F-046, SCR-012/013 | Dữ liệu đổ sẵn qua seed, không cần màn hình sửa |
| Điều chỉnh thuộc tính lô | F-010, SCR-034 | should; ưu tiên luồng chính |
| Huỷ giao dịch, lịch sử せり | F-012, F-014, SCR-043/044 | should |
| Ngoại lệ giao hàng, truy vết | F-023, F-024, SCR-062/063 | should |
| Tranh chấp | F-019, SCR-054/055 | should |
| Phiên bản quy định, ghi nhận thanh toán | F-025, F-045, SCR-070〜072 | Chỉ phục vụ tiền thưởng (đã mock) |
| Báo cáo tháng, tra cứu nhật ký | F-031, F-035, F-036 | should |
| Ghi tạm khi mất mạng | F-038 | Cần service worker + đồng bộ xung đột, vượt phạm vi prototype |
| Nhập dữ liệu chuyển đổi | F-039 | Cần dữ liệu thật từ hệ thống cũ |
| Cổng người tham gia bên ngoài, 買出人, AI, phân tích | F-006, F-040〜044 | Ngoài phạm vi từ LAB-1 |

## 4. Tài khoản demo

8 tài khoản, mỗi vai trò một tài khoản (ROLE-001〜005, 007〜009), mật khẩu cố định, giữ tới hết LAB-6: bảng email + menu ở `README.md`. ROLE-006 ルール管理者 không có tài khoản vì phần quy định đã mock.

## 5. Chỗ lệch so với spec (có lý do)

| Điểm | Spec | Đã dựng | Lý do |
|---|---|---|---|
| Quyền đọc bảng `business_days` (RLS) | Spec F006 §4.4 / A0: chỉ ROLE-005 / 008 / 009 đọc | ROLE-001〜005, 008, 009 đọc được | Ngày nghiệp vụ hiện tại (ngày 未締め mới nhất, B1) và cờ khoá ngày được đọc trực tiếp bằng phiên của người dùng ở các luồng của 001〜004: form tiếp nhận lô (ROLE-001, `current_business_date()` và view `participants_effective`), form giao dịch và danh sách giao dịch (ROLE-003, đọc `business_days.status`), danh sách / chi tiết giao hàng (ROLE-003/004, khoá ngày quyết định nút ghi), danh sách người tham gia (003/004, trạng thái hiệu lực tính theo ngày hiện tại). Siết về 005/008/009 sẽ làm hỏng các màn hình này. Bảng chỉ có ngày, trạng thái, người khoá — không có dữ liệu nhạy cảm; ghi vẫn chỉ qua RPC của ROLE-005. ROLE-007 không đọc được. |
| `record_appraisal` khi lô không có dòng ngày nghiệp vụ | Có thể trả `NOT_FOUND` | Trả `DAY_LOCKED` (409) | Không xảy ra được: khoá ngoại `lots.business_date → business_days` bảo đảm ngày luôn tồn tại; không đáng một migration riêng |
| Danh sách có giới hạn | — | Lô 100, giao hàng 500 / ngày, giao dịch 50 / trang, lọc giao dịch 200 lô / 200 bên mua, ngày nghiệp vụ 90 ngày gần nhất | Giữ truy vấn có chặn trên; dữ liệu demo nằm dưới các mức này |
