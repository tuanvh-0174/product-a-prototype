# Sprint S3 (07–18/12/2026) — Báo cáo nội bộ

> ⚠️ **Bản lưu lịch sử, viết trước khi chấm SWP.** Số liệu tính theo Story Point và ghi task chưa xong "mang sang S4". Số liệu chính thức (SWP, task chưa xong giữ lại ở S3) xem [`progress-report.md`](progress-report.md).

> **Sprint giả lập** (bài LAB-5). Bản gửi khách: `sprint-s3-progress-report-ja.md`. Biên bản đối chiếu bản nháp AI:
> `lab5-artifacts/reports/sprint-s3-report-verification.md`. Board: https://github.com/users/tuanvh-0174/projects/5 (lọc Sprint = S3).

## 1. Tóm tắt

**Trạng thái chung: 🟡 vàng — lịch 🔴 đỏ (trượt M-03).**

- Xong **39/66 SP (59%)**, mang sang S4 **27 SP**. Nền chung cơ bản xong; thiết kế 完納奨励金 **0/16 SP** vì QA-032.
- **M-03 (18/12) trượt**: lúc lập kế hoạch S3 không đối chiếu mốc này, nên 6 task thiết kế FG-03/04 chưa từng vào sprint. Đã xin khách dời duyệt sang ~15/01.
- **Release STG: No-go** (PM quyết). Không có bằng chứng CI chạy, không có PR review — "Done" trên board chưa phải bằng chứng.

## 2. Số liệu

| | Giá trị |
|---|---|
| Cam kết | 27 task · 66 SP · 166h |
| Xong | 16 task · 39 SP |
| Mang sang | 11 task · 27 SP (tiền thưởng 16, nền 10, SCR-022 1) |
| Giờ task đã xong | 102h → 115h (×1,13; bỏ T-022 thì ×1,07) |
| Giờ đã dùng | 137h / năng lực 228h |

![Burndown](lab5-artifacts/sprint/s3-burndown-sp-before-swp.svg)

Đường thực tế nằm trên đường lý tưởng từ ngày đầu, cách xa dần (12 SP ngày 10/12 → 27 SP cuối sprint). Không có ngày nào đuổi kịp: hai đợt chặn (QA-032 từ 10/12, ADR ghi log từ 14/12) rơi vào lúc nhóm cần chuyển sang task kế tiếp.

## 3. Tải theo người (không đưa vào bản gửi khách)

| Người | Giờ cam kết | Đã dùng | Năng lực | Dùng |
|---|---|---|---|---|
| Bình (BE) | 52 | 49 | 60 | 81% |
| Cường (BE) | 56 | 45 | 60 | 75% |
| Dung (FE) | 44 | 35 | 60 | 58% — 3 task tiền thưởng bị chặn dây chuyền |
| Hà (QA) | 14 | 8 | 48 | **16%** — backlog thiếu task thiết kế test |

## 4. Quyết định release

| Cổng | Kết quả | Bằng chứng |
|---|---|---|
| Máy — CI | ❌ | 0 workflow, 0 lần chạy trong repo |
| Máy — test biên ngày nghiệp vụ | ⚠️ | chỉ có báo cáo của người làm |
| Máy — migration DB trắng + RLS (T-030) | ❌ | chưa chạy |
| Người — review PR | ❌ | 0 PR |
| Lỗi còn mở | — | chưa ghi lỗi thành issue, số 0 vô nghĩa |

**No-go.** Xét lại trước 25/12 với 3 điều kiện: CI chạy xanh có link; mỗi task release có PR được người khác duyệt; T-030 đạt.
Bản nháp AI đề xuất "Go có điều kiện" vì đọc trạng thái Done thành "CI xanh, đã review" — xem V-1, V-2 trong biên bản đối chiếu.

## 5. Rủi ro trễ

| ID | Rủi ro | Mức | Việc PM làm | Hạn |
|---|---|---|---|---|
| R-S3-01 | Thiết kế tiền thưởng không kịp M-04 (29/01) | Cao | Ưu tiên số 1 S4, mục tiêu nội bộ 15/01 | 15/01 |
| R-S3-02 | QA-032 trả lời muộn: chưa có bảng tỷ lệ, dữ liệu kiểm thử, cách xử lý chênh lệch âm | Cao | Hỏi lại 21/12; quá hạn thì làm theo giả định trong qa.md, khác thì xử lý thành thay đổi | 21/12 |
| R-S3-03 | FE (Dung) là nút thắt: 7,3 sprint (11 nếu ×1,5) / 9 sprint | Cao | Tách việc BE làm hộ được; xét thêm người cuối S5 | 29/01 |
| R-S3-04 | Hệ số ước lượng chưa ổn (×1,13 mới đo trên task nền) | Trung bình | Giữ ×1,5 khi lập kế hoạch; đo lại sau S4–S5 | 29/01 |
| R-S3-05 | M-03 trượt — 7 task thiết kế FG-02〜04 (9 SP) | **Đã xảy ra** | Đưa vào S4, nộp 08/01, xin dời duyệt ~15/01 | 08/01 |
| R-S3-06 | Không có cổng chất lượng thật (CI, PR) | Cao | Bật branch protection: bắt buộc CI xanh + 1 người duyệt trước khi merge | 25/12 |

## 6. Bài học cho PM

1. Lập sprint phải đối chiếu **mốc hợp đồng** (M-03) trước, rồi mới xếp theo năng lực người.
2. "Done" trên board không phải bằng chứng. Báo cáo release chỉ nhận link CI / PR / kết quả test.
3. Khi giao AI soạn báo cáo, câu hỏi phải xuất phát từ mốc và cam kết với khách, không từ phạm vi sprint — AI trả lời đúng câu được hỏi và bỏ qua câu quan trọng hơn.
4. Backlog cần task thiết kế test để QA vào việc từ sprint đầu.

## 7. S4 (21/12–15/01, 3 tuần có nghỉ Tết)

Đề xuất 76 SP — vượt năng lực sau khi trừ ngày nghỉ, cần cắt E-01-S03 (16 SP) sang S5. Thứ tự: tiền thưởng (16) → nền còn lại + cổng chất lượng (11) → thiết kế M-03 (8) → E-01-S01/S02 (25).
