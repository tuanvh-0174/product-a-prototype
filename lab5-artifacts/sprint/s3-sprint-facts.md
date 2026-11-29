# Sprint S3 — số liệu (sinh tự động)

> Từ `s3-simulation-events.csv` bằng `lab5/scripts/analyze-sprint-simulation.py`. **Dữ liệu giả lập.**

| Chỉ số | Giá trị |
|---|---|
| Cam kết | 27 task · 107 SWP · 179h ước lượng |
| Hoàn thành | 16 task · 67 SWP (62%) |
| Chuyển sprint sau | 11 task · 40 SWP |
| Giờ task đã xong | ước 105h → thực tế 115h (×1.10) |
| Giờ đã dùng toàn sprint | 137h |

## SWP còn lại theo ngày

| Ngày | KH | 07/12 | 08/12 | 09/12 | 10/12 | 11/12 | 14/12 | 15/12 | 16/12 | 17/12 | 18/12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Thực tế | 107 | 104 | 96 | 87 | 83 | 75 | 66 | 60 | 54 | 51 | 40 |
| Lý tưởng | 107 | 96 | 86 | 75 | 64 | 54 | 43 | 32 | 21 | 11 | 0 |

## Trạng thái cuối sprint

| Task | Người | SWP | Ước | Thực tế | Trạng thái | Ràng buộc | Ghi chú cuối |
|---|---|---|---|---|---|---|---|
| T-017 Hạ tầng · Nền phát triển: môi trường DEV/STG trên Supabase,  | Cường | 8 | 8 | 9 | Done |  | DEV/STG chạy được; vượt 1h do cấu hình secret Vercel |
| T-018 Hạ tầng · Nền phát triển: pipeline CI — kiểm kiểu, lint, kiể | Cường | 4 | 8 | 10 | Done |  | Sửa thứ tự seed; CI xanh. Vượt 2h |
| T-019 BE · Nền phát triển: khung test RPC (pgTAP) và nạp dữ liệu t | Bình | 4 | 8 | 7 | Done |  |  |
| T-020 FE · Nền phát triển: khung test E2E (Playwright) và fixture  | Dung | 5 | 8 | 10 | Done |  | Vượt 2h: fixture đăng nhập theo 8 vai trò phức tạp hơn dự kiến |
| T-021 IT · Nền phát triển: xác nhận mọi khung test chạy được trên  | Hà | 3 | 5 | 2 | Done |  |  |
| T-022 BE · Ngày nghiệp vụ dùng chung: viết lại current_business_da | Bình | 6 | 12 | 19 | Done | day-lock | Vượt 7h so với ước lượng 12h |
| T-023 BE · Ngày nghiệp vụ dùng chung: lock_business_day kiểm thứ t | Bình | 3 | 5 | 5 | Done | day-lock |  |
| T-024 IT · Ngày nghiệp vụ dùng chung: biên 01:59/02:00, từ chối kh | Hà | 5 | 5 | 6 | Done | day-lock |  |
| T-025 BE · Nhật ký dùng chung: thêm lý do, loại người thực hiện, n | Cường | 5 | 8 | 7 | Done |  |  |
| T-026 BE · Nhật ký dùng chung: bảng operation_logs và cách ghi tha | Cường | 6 | 12 | 8 | In progress |  | ADR-0014 chốt: RPC trả mã lỗi sau khi ghi log (không raise) — gỡ chặn |
| T-027 IT · Nhật ký dùng chung: thao tác bị chặn vẫn được ghi sau r | Hà | 3 | 4 | 0 | Todo |  |  |
| T-028 BE · Nền dữ liệu: quy ước đặt tên, áp dụng migration và mẫu  | Bình | 3 | 5 | 4 | Done |  | Quy ước migration và mẫu RLS đã duyệt |
| T-029 BE · Nền dữ liệu: seed tiếng Nhật và tài khoản demo theo vai | Bình | 3 | 4 | 3 | In review |  |  |
| T-030 IT · Nền dữ liệu: áp toàn bộ migration lên DB trắng, test RL | Hà | 8 | 13 | 0 | Todo |  |  |
| T-031 Thiết kế màn hình · Đăng nhập & gán vai trò: SCR-001–003 | Dung | 5 | 6 | 8 | Done |  | Review trả lại: thiếu trạng thái lỗi MFA và màn hình khoá tài khoản |
| T-036 Thiết kế màn hình · Quản lý tài khoản & quyền: SCR-010 danh  | Dung | 1 | 3 | 3 | Done |  |  |
| T-041 Thiết kế màn hình · Danh mục nền: SCR-012 lịch chợ, SCR-013  | Dung | 4 | 8 | 9 | Done |  |  |
| T-042 Thiết kế API · Danh mục nền | Bình | 4 | 5 | 5 | Done |  |  |
| T-048 Thiết kế màn hình · Hồ sơ người tham gia: SCR-020 danh sách | Dung | 2 | 3 | 3 | Done | eligibility |  |
| T-064 Thiết kế màn hình · Cảnh báo sắp hết hạn: SCR-022 | Dung | 1 | 3 | 2 | In progress |  |  |
| T-154 Thiết kế màn hình · Ghi nhận thanh toán: SCR-072 | Dung | 2 | 5 | 0 | Todo | incentive |  |
| T-160 Đặc tả xử lý · Xét trả đủ đúng hạn: tổng hợp số tiền phải tr | Bình | 4 | 8 | 6 | In progress | incentive | Khách trả lời một phần QA-032: kỳ = tháng dương lịch (chốt); bảng tỷ lệ, dữ liệu kiểm thử và cách xử lý chênh lệch âm hẹn gửi 21/12 |
| T-161 Thiết kế DB · Tiền thưởng trả đủ đúng hạn: bảng kỳ và bảng k | Bình | 3 | 5 | 0 | Todo | incentive |  |
| T-165 Đặc tả xử lý · Tính tiền thưởng: số tiền đủ điều kiện, tỷ lệ | Cường | 3 | 6 | 3 | Blocked | incentive | Chặn: chưa có incentive-rate-table.csv (các bậc và tỷ lệ thưởng) và dữ liệu kiểm thử DS-INC-EDGE-01 (QA-032) — không viết được ca biên. Cách áp tỷ lệ (một mức cho toàn bộ, không luỹ tiến) RFP đã nêu rõ ở BR-INC-01 ④ |
| T-170 Thiết kế màn hình · Chốt kỳ: SCR-073 tính và chốt, SCR-074 k | Dung | 3 | 8 | 0 | Todo | incentive |  |
| T-177 Đặc tả xử lý · Chênh lệch tiền thưởng: ghi chênh lệch và xử  | Cường | 4 | 6 | 0 | Todo | incentive |  |
| T-238 Hạ tầng · Nền phát triển: giám sát sự kiện bảo mật (khoá tài | Cường | 5 | 8 | 8 | Done |  |  |

## Tải theo người

| Người | Giờ cam kết | Giờ đã dùng | Năng lực | Mức dùng |
|---|---|---|---|---|
| Bình | 52 | 49 | 60 | 81% |
| Cường | 56 | 45 | 60 | 75% |
| Dung | 44 | 35 | 60 | 58% |
| Hà | 27 | 8 | 48 | 16% |

## Sự kiện chặn

- Ngày 4 (10/12) T-160: Chặn: QA-032 chưa có trả lời — (1) độ dài kỳ tính thưởng, (6) cách xử lý chênh lệch âm; khách chưa gửi incentive-rate-table.csv và dữ liệu kiểm thử DS-INC-EDGE-01. Đã gửi lại câu hỏi ngày 10/12
- Ngày 6 (14/12) T-026: Chặn: chưa chốt ADR cách ghi thao tác bị chặn (trả mã lỗi hay gọi RPC ghi log riêng — PA_PROTOTYPE_GAP mục cần xác nhận 2)
- Ngày 7 (15/12) T-165: Chặn: chưa có incentive-rate-table.csv (các bậc và tỷ lệ thưởng) và dữ liệu kiểm thử DS-INC-EDGE-01 (QA-032) — không viết được ca biên. Cách áp tỷ lệ (một mức cho toàn bộ, không luỹ tiến) RFP đã nêu rõ ở BR-INC-01 ④
