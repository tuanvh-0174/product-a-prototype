# Product A — Phạm vi prototype LAB-2 (bản chốt)

> Bản sao của `lab2/docs/scope.md`; mục 2.1 ghi các màn hình mock đã dựng ở Phase 6. Phase 7 cập nhật toàn bộ theo thực tế đã dựng.

Nguồn: danh sách màn hình, feature list, user stories của LAB-1 (`lab1/project/04_screen-design/screen-list.md`, `lab1/deliverables/feature-list.md`, `lab1/deliverables/user-stories.md`).

Phương án: **luồng chính trọn vẹn** — phủ cả chuỗi nghiệp vụ tại chợ: lô → thẩm định → giao dịch (相対取引 / せり) → giao hàng → đối soát → khoá ngày → báo cáo ngày.

Trạng thái:
- **Thật** — màn hình điều hướng được, đọc/ghi Supabase qua Next.js API route.
- **Mock** — có màn hình hoặc kết quả hiển thị nhưng dữ liệu/tính toán là mẫu; giao diện gắn nhãn "Mock".
- **Ngoài phạm vi** — không dựng trong LAB-2.

## 1. Màn hình làm thật

| SCR-ID | Màn hình | Feature | Vai trò chính | Ghi chú |
|---|---|---|---|---|
| SCR-001 | Đăng nhập | F-001 | Tất cả | Supabase Auth email/mật khẩu; chưa đăng nhập → chuyển về đây |
| SCR-003 | Trang chủ (menu theo vai trò) | F-001 | Tất cả | Menu chỉ hiện chức năng của vai trò |
| SCR-010 | Danh sách tài khoản | F-002 | ROLE-007, ROLE-009 (xem) | |
| SCR-011 | Chi tiết / tạo / sửa tài khoản, gán vai trò | F-002 | ROLE-007 | Cấp / đình chỉ / mở lại vai trò |
| SCR-020 | Danh sách người tham gia | F-003 | ROLE-003, 005 | Lọc theo loại, trạng thái |
| SCR-021 | Chi tiết / đăng ký hồ sơ người tham gia | F-003 | ROLE-005 | 4 loại, trạng thái 有効 / 一時停止 / 失効 |
| SCR-022 | Cảnh báo sắp hết hạn tư cách | F-005 | ROLE-003, 005, 008 | Mặc định 30 ngày |
| SCR-030 | Danh sách lô | F-007, F-009 | ROLE-001〜003 | Hiện số lượng khả dụng |
| SCR-031 | Tiếp nhận lô | F-007 | ROLE-001 | Thùng = số nguyên, kg = 1 chữ số thập phân |
| SCR-032 | Chi tiết lô | F-007, F-008, F-009 | ROLE-001〜003 | Trạng thái lô, kết quả thẩm định |
| SCR-033 | Ghi kết quả thẩm định | F-008 | ROLE-002 | Chọn từ danh mục 記録候補 |
| SCR-040 | Nhập / chốt 相対取引 | F-011, F-004, F-009 | ROLE-003 | Từ chối bên mua không 有効; không vượt số lượng khả dụng |
| SCR-041 | Ghi kết quả せり | F-013, F-004, F-009 | ROLE-003 | Màn hình đề nêu đích danh |
| SCR-042 | Danh sách giao dịch | F-011, F-013 | ROLE-003, 005 | |
| SCR-060 | Theo dõi giao hàng | F-020 | ROLE-004 | 待機中 / 引渡し中 / 完了 |
| SCR-061 | Chi tiết giao hàng, ghi từng lần giao, xác nhận hoàn tất | F-020, F-021, F-022 | ROLE-004 | Tổng đã giao không vượt số lượng giao dịch |
| SCR-050 | Bảng đối soát ngày | F-015 | ROLE-005 | Lập / lập lại bản 暫定 |
| SCR-051 | Khoá ngày nghiệp vụ | F-016 | ROLE-005 | Ngày đã khoá → chặn ghi/sửa giao dịch, giao hàng |
| SCR-090 | Báo cáo ngày | F-030 | ROLE-005, 008 | Xem bảng trên màn hình |
| — | Nhật ký kiểm toán (ghi) | F-034 | — | Trigger DB ghi trước/sau khi đổi dữ liệu; không có màn hình tra cứu |

Quy tắc nghiệp vụ làm thật:
- Chốt giao dịch từ chối người tham gia không ở trạng thái 有効 (F-004).
- Số lượng chốt không vượt số lượng khả dụng của lô (F-009).
- Ngày nghiệp vụ đã khoá không cho tạo/sửa giao dịch và lần giao (F-016).
- Mỗi API route kiểm tra session + vai trò; RLS bật trên mọi bảng.

## 2. Phần mock

| Hạng mục | Feature | Mock thế nào | Vì sao mock | Nếu làm thật cần gì |
|---|---|---|---|---|
| Yêu cầu điều chỉnh + phê duyệt | F-017, F-018 | SCR-052/053 hiển thị danh sách mẫu, nút gửi/duyệt không ghi DB | Luồng 2 bước có phân quyền phê duyệt, vượt 8 giờ | Bảng yêu cầu + trạng thái, quyền phê duyệt, áp giá trị mới vào giao dịch đã chốt, ghi nhật ký |
| Tính 完納奨励金 | F-026, F-027 | SCR-073/074 hiển thị kết quả mẫu theo kỳ | Tính toán sâu theo biểu phí có phiên bản | Bảng phiên bản quy định (F-025), dữ liệu thanh toán (F-045), job tính theo kỳ, sinh chênh lệch kỳ sau |
| Thông báo | F-028, F-029 | Badge số thông báo cố định trên trang chủ | Tích hợp bên thứ ba (email/push) | Dịch vụ gửi mail (Resend/SES), hàng đợi gửi lại, cấu hình theo sự kiện |
| Xuất CSV / dữ liệu kế toán | F-032, F-033 | Nút xuất tải file CSV mẫu cố định | Định dạng hệ thống kế toán chưa xác nhận | Đặc tả định dạng từ khách, API xuất theo bộ lọc |
| MFA, khoá sau 5 lần sai | F-001 | Không bật; ghi chú trên màn hình đăng nhập | Tích hợp/cấu hình bảo mật phức tạp, không cần cho demo | Supabase MFA (TOTP), đếm lần sai + khoá tạm |
| Upload ảnh thẩm định / bằng chứng | F-037 | Ô chọn ảnh hiển thị, không lưu | Lưu trữ file ngoài phạm vi demo | Supabase Storage + chính sách truy cập |

### 2.1 Màn hình mock đã dựng (Phase 6)

Chỉ ROLE-005 vào được (menu "Màn hình Mock" → `/mock`); vai trò khác gõ thẳng địa chỉ thì bị từ chối. Mọi trang mang badge "Mock", dữ liệu là hằng số duy nhất trong `lib/mock/sample-mock-screen-data.ts` (mã MB- / MT- / ADJ- để không lẫn với dữ liệu thật), mọi nút gửi / duyệt / tính chỉ hiện thông báo "Mock — không ghi dữ liệu", không có route ghi nào.

| Route | Màn hình (LAB-1) | Mock thế nào |
|---|---|---|
| `/mock` | Danh mục các trang mock | Liên kết tới 4 trang dưới |
| `/mock/adjustment-requests/new` | Tạo yêu cầu điều chỉnh (SCR-052) | Form trên giao dịch mẫu; kiểm tra số lượng / lý do chỉ ở giao diện |
| `/mock/adjustment-requests` | Danh sách / phê duyệt điều chỉnh (SCR-053) | 3 yêu cầu mẫu (chờ duyệt / đã duyệt / từ chối); Duyệt / Từ chối không đổi trạng thái |
| `/mock/incentive` | Kết quả 完納奨励金 theo kỳ (SCR-073) | 2 kỳ mẫu; Tính / Chốt chỉ báo Mock |
| `/mock/incentive/[buyer]` | Chi tiết theo bên mua (SCR-074) | Số liệu mẫu của một bên mua trong kỳ |
| `/mock/accounting-export` | Xuất CSV kế toán (F-032 / F-033) | Tải `accounting-export-sample.csv` cố định qua `GET /api/mock/accounting-export` (ROLE-005, không đọc DB) |

Trên màn hình báo cáo ngày (`/reports/daily`, thật) hai nút "Xuất CSV" và "In" mang nhãn "Mock": bấm chỉ hiện thông báo, không tải file, không mở hộp thoại in.

## 3. Ngoài phạm vi (so với LAB-1)

| Hạng mục | Feature / SCR | Lý do |
|---|---|---|
| Đổi mật khẩu / thiết lập MFA | SCR-002 | Không cần cho demo; Supabase Auth đã có reset |
| Danh mục nền, lịch chợ | F-046, SCR-012/013 | Dữ liệu đổ sẵn qua seed, không cần màn hình sửa |
| Điều chỉnh thuộc tính lô | F-010, SCR-034 | should; ưu tiên luồng chính |
| Huỷ giao dịch, lịch sử せり | F-012, F-014, SCR-043/044 | should |
| Ngoại lệ giao hàng, truy vết | F-023, F-024, SCR-062/063 | should |
| Tranh chấp | F-019, SCR-054/055 | should |
| Phiên bản quy định, ghi nhận thanh toán | F-025, F-045, SCR-070〜072 | Chỉ phục vụ tiền thưởng (đã mock) |
| Báo cáo tháng, tra cứu nhật ký | F-031, F-035, F-036 | should |
| Ghi tạm khi mất mạng | F-038 | Cần service worker + đồng bộ xung đột, vượt phạm vi prototype |
| Nhập dữ liệu chuyển đổi | F-039 | Cần dữ liệu thật từ hệ thống cũ |
| Cổng người tham gia bên ngoài, 買出人, AI, phân tích | F-006, F-040〜044 | Ngoài phạm vi từ LAB-1 |

## 4. Tài khoản demo (dự kiến)

Mỗi vai trò dùng trong phạm vi một tài khoản, mật khẩu cố định, giữ tới hết LAB-6: ROLE-001 受付, ROLE-002 評価, ROLE-003 取引, ROLE-004 引渡し, ROLE-005 照合事務局, ROLE-007 システム管理者, ROLE-008 市場管理者, ROLE-009 内部監査 (chỉ xem). ROLE-006 ルール管理者 không có màn hình thật (phần quy định đã mock) nên không tạo tài khoản.
