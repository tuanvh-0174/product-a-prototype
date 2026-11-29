# Báo cáo tiến độ — Iteration **S3**

| | |
|---|---|
| Iteration trên Project | **S3** (trường *Sprint*, Project #5 — lọc `sprint:S3`) |
| Thời gian (giả lập) | **07/12/2026 – 18/12/2026**, 10 ngày làm việc |
| Ghi chú | Sprint **giả lập**: S3 chưa diễn ra. Trạng thái, giờ thực tế, sự kiện là kịch bản (`lab5-artifacts/sprint/s3-simulation-events.csv`) đẩy lên Project bằng script; GitHub lưu thời điểm thao tác thật, ngày giả lập ghi trong comment của issue |
| Mục tiêu sprint | (1) Nền chung E-00 cho các story từ S4; (2) screen spec / API còn thiếu của story chạy ở S4 (E-01, E-02); (3) bắt đầu thiết kế 完納奨励金 sớm vì phải duyệt ở M-04 |

## 1. Trạng thái

Cam kết: **27 issue · 107 SWP · 179 giờ ước**. Task chưa xong được **giữ lại ở Iteration S3** làm bằng chứng; kế hoạch xử lý tiếp ở S4.

| Trạng thái | Số issue | Tổng SWP | Ghi chú |
|---|---|---|---|
| Done | 16 | 67 | 62% SWP cam kết. Môi trường, CI, khung test, ngày nghiệp vụ 02:00, nhật ký (cột lý do), screen spec E-01/E-02. Giờ: ước 105h → thực tế 115h (×1,10) |
| In review | 1 | 3 | #18 seed tiếng Nhật + tài khoản demo |
| In progress | 3 | 11 | #15 operation_logs (gỡ chặn 16/12 sau ADR-0014), #150 đặc tả xét trả đủ đúng hạn (khách trả lời một phần QA-032), #54 screen spec SCR-022 |
| Blocked | 1 | 3 | #1 đặc tả tính tiền thưởng — chờ bảng tỷ lệ và dữ liệu kiểm thử (QA-032) |
| Todo | 6 | 23 | #16 #19 (IT nền, chờ task trước), #144 #151 #156 #163 (thiết kế tiền thưởng, chờ #150 / QA-032) |
| **Tổng** | **27** | **107** | Còn lại 40 SWP, trong đó **thiết kế tiền thưởng 6 issue / 19 SWP** |

Ngoài S3: 6 issue thiết kế thuộc phạm vi duyệt M-03 (#58 #69 #73 #82 #89 #90, 18 SWP) **chưa từng được lập lịch** khi lên kế hoạch S3 — nay đặt ở S4 (xem R-03).

## 2. Burndown

![Burndown S3 — SWP còn lại theo ngày](lab5-artifacts/sprint/s3-burndown.svg)

| Ngày | KH | 07/12 | 08/12 | 09/12 | 10/12 | 11/12 | 14/12 | 15/12 | 16/12 | 17/12 | 18/12 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SWP còn lại — thực tế | 107 | 104 | 96 | 87 | 83 | 75 | 66 | 60 | 54 | 51 | **40** |
| SWP còn lại — lý tưởng | 107 | 96 | 86 | 75 | 64 | 54 | 43 | 32 | 21 | 11 | 0 |

Thực tế lệch kế hoạch ở ba chỗ:

- **Từ ngày đầu đã nằm trên đường lý tưởng:** các task nền đều vượt giờ nhỏ (cấu hình secret, thứ tự seed khi kiểm migration trên DB trắng, fixture đăng nhập 8 vai trò) nên mỗi ngày đóng ít SWP hơn dự kiến.
- **10/12 và 15/12 — chặn vì QA-032:** đặc tả xét trả đủ đúng hạn (#150) và tính tiền thưởng (#1) dừng vì khách chưa trả lời độ dài kỳ, cách xử lý chênh lệch âm, và chưa gửi `incentive-rate-table.csv`, `DS-INC-EDGE-01`. Ba task thiết kế phía sau (#151 #156 #163) không bắt đầu được. Đây là phần chính của 40 SWP còn lại.
- **14/12 – 16/12 — chặn vì chưa chốt ADR + review trả lại:** #15 đứng 3 ngày chờ cách ghi thao tác bị chặn; #11 (ngày nghiệp vụ) bị trả lại vì thiếu ca ngày nghỉ chợ đúng lúc 02:00, vượt 7 giờ. Khoảng cách với đường lý tưởng tăng dần đến cuối sprint (40 SWP).

## 3. Rủi ro trễ

| Mã | Rủi ro | Issue | Ảnh hưởng tới mốc | Hành động | Ai làm, khi nào |
|---|---|---|---|---|---|
| R-01 | Thiết kế 完納奨励金 chưa xong (19 SWP còn lại + 2 issue thiết kế chưa vào sprint) | #150 #1 #151 #156 #163 #144 · #145 #157 | **M-04** duyệt thiết kế đợt 2 (29/01/2027) | Ưu tiên số 1 của S4, mục tiêu nội bộ xong 15/01; gửi khách review phần đã chắc trước | PM + BE (Bình, Cường), trước 15/01/2027 |
| R-02 | QA-032 trả lời muộn: bảng tỷ lệ, dữ liệu kiểm thử, cách xử lý chênh lệch âm | #1 #150 #163 | M-04 | Hỏi lại khách, hạn trả lời 21/12. Quá hạn thì thiết kế theo giả định PREMISE A-01, khác thì xử lý thành thay đổi | BrSE, 21/12/2026 |
| R-03 | M-03 trượt: 7 issue thiết kế FG-02〜04 chưa xong (6 chưa từng lập lịch — lỗi lập kế hoạch S3) | #58 #69 #73 #82 #89 #90 #54 | **M-03** duyệt thiết kế đợt 1 (18/12/2026) — đã trượt | Đưa vào S4, nộp khách trước 08/01; xin dời ngày duyệt sang ~15/01 (trước khi FG-03/04 vào dev ở S5) | PM, xin dời trước 21/12; nộp 08/01/2027 |
| R-04 | Ước lượng thấp: backlog = 0,49 lần LAB-1; S3 mới đo được ×1,10 trên task nền | E-08 #267, E-09 #270, E-10 #275 | **M-05** xong phát triển (23/04/2027) | Lập kế hoạch nhiều sprint nhân 1,5; đo lại hệ số sau S4–S5 với task chức năng | PM, sau S5 (29/01/2027) |
| R-05 | FE là nút thắt: Dung 428 giờ ≈ 7,1 sprint; nhân 1,5 ≈ 10,7 sprint > 9 sprint dev | các task FE (nhãn `fe`) | M-05 | Tách việc BE làm hộ được (nối API, test E2E); quyết định thêm người cuối S5 | PM, 29/01/2027 |
| R-06 | Cổng chất lượng chưa có thật: task CI #7 Done nhưng repo **0 workflow, 0 PR** → không release được | #7 #6 | Release STG cuối S3 (**No-go**), review S4 | Thêm workflow CI và branch protection (bắt buộc CI xanh + 1 người duyệt); xét lại release trước 25/12 | Cường (CI) + PM, 25/12/2026 |
| R-07 | QA dùng 16% năng lực ở S3 — backlog thiếu task thiết kế test | #16 #19 | **M-06** xong ST (11/06/2027) | Thêm task thiết kế test theo story từ S4 để QA vào việc sớm | PM, planning S4 (21/12/2026) |

### Quyết định release cuối sprint

**No-go** cho bản build lên STG — quyết định của PM. Lý do: cả cổng máy (CI) và cổng người (PR review) đều không có bằng chứng
trên GitHub; test migration trên DB trắng + RLS (#19) chưa chạy. Bản nháp báo cáo do AI soạn đề xuất "Go có điều kiện" vì đọc
trạng thái Done của task CI thành "CI xanh" — biên bản đối chiếu: `lab5-artifacts/reports/sprint-s3-report-verification.md`.
