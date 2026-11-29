# Sprint S3 — Biên bản đối chiếu báo cáo do AI soạn

> Bản nháp: `sprint-s3-progress-report-ja.draft.md` (agent riêng, không biết bối cảnh hội thoại, chỉ đọc dữ liệu board).
> Người đối chiếu: PM. Ngày: 28/11/2026. Nguồn sự thật: GitHub (API, Project #5), `s3-sprint-facts.md`, `task-breakdown-draft.csv`.

## 1. Cách kiểm

1. Liệt kê mọi con số và mọi khẳng định "đã xong / đạt / không có lỗi" trong bản nháp.
2. Với con số: tính lại từ dữ liệu gốc.
3. Với khẳng định về cổng chất lượng: tìm **bằng chứng trên GitHub** (workflow CI, lần chạy, PR, review, issue lỗi) — không chấp nhận trạng thái "Done" trên board làm bằng chứng.

Dữ liệu gốc lấy từ GitHub lúc kiểm:

| Hạng mục | Giá trị thật |
|---|---|
| Workflow CI trong repo | **0** |
| Số lần chạy CI | **0** |
| Pull request (mọi trạng thái) | **0** |
| Issue nhãn `bug` | 0 (chưa từng dùng nhãn này) |
| S3 theo trạng thái | Done 16 / 39 SP · In review 1 · In progress 3 · Blocked 1 · Todo 6 |

## 2. Phát hiện

| # | Khẳng định trong bản nháp | Thực tế | Loại | Xử lý |
|---|---|---|---|---|
| V-1 | §1 Chất lượng 🟢 "CI は正常稼働"; §4.2 cổng máy "✅ CI 成功" | Repo không có workflow CI nào, 0 lần chạy. "Done" của T-018 chỉ là trạng thái giả lập trên board | **Tô hồng — nghiêm trọng** | Đổi thành "chưa có bằng chứng chạy CI"; Chất lượng → 🟡 |
| V-2 | §4.2 cổng người "✅ コードレビュー 対象タスクはすべて承認済み" | 0 PR → không có review nào ghi nhận trên GitHub | **Tô hồng — nghiêm trọng** | Đổi thành "chưa có bằng chứng review (0 PR)" |
| V-3 | §4.2 "未解決の不具合：なし" | Chưa từng ghi lỗi vào issue (nhãn `bug` chưa dùng) — "không có lỗi" là do **không đo**, không phải do không có | Bỏ sót ngữ cảnh | Ghi rõ "chưa có quy trình ghi lỗi; số 0 không có giá trị" |
| V-4 | §5 R-S3-05 / §1: "M-03 のうち S3 担当分は SCR-022 のみ残", ảnh hưởng **低** | M-03 (18/12) = khách duyệt spec FG-01〜04. Có 12 task thiết kế FG-01〜04: xong 5, dở 1 (SCR-022), **6 task chưa từng được lập lịch** (SCR-030/032/034/042/043/044 + API lịch sử đấu giá). Bản nháp chỉ nói về "phần S3 phụ trách" nên che mất việc M-03 trượt | **Bỏ sót — nghiêm trọng** (và là lỗi lập kế hoạch sprint của PM) | Viết lại R-S3-05: M-03 trượt, ảnh hưởng **cao**; đưa 6 task vào S4; xin khách dời ngày duyệt |
| V-5 | §2.3 "差は最大 22 SP（12/16）" | Chênh lệch tăng liên tục: 22 (16/12) → 26 (17/12) → **27 (18/12)** | Sai số | Sửa thành "chênh lệch tăng tới 27 SP ở cuối sprint" |
| V-6 | §1 "共通基盤…を予定どおり完成させ" | E-00-S03, S04 còn 10 SP chuyển sang S4 — chính bảng §1 của bản nháp ghi "一部繰越し" | Tự mâu thuẫn, tô hồng | Sửa thành "cơ bản hoàn thành, còn 10 SP" |

Các con số đã kiểm và **đúng**: 27 task / 66 SP / 166h; xong 16 / 39 SP (59%); mang sang 11 / 27 SP; giờ 102 → 115 (×1,13); bỏ T-022 thì 90 → 96 (×1,07); chưa xong 64h ước / 22h đã dùng; 137h toàn sprint; SP theo epic (40/30, 8/8, 2/1, 16/0); bảng burndown thực tế và lý tưởng; chênh 12 SP ngày 10/12; FE 7,3 / 11 sprint.

Điểm agent tự nêu, PM chấp nhận: QA-032 trong `qa.md` vẫn ghi "chưa trả lời" trong khi kịch bản giả lập có câu trả lời một phần ngày 17/12 — giữ theo kịch bản vì báo cáo mô phỏng thời điểm 18/12; hạn 25/12 cho các câu hỏi khác là đề xuất của AI, PM giữ.

## 3. Nhận xét về độ tin cậy

- Agent **không bịa con số** — mọi số đều truy được nguồn. Sai nằm ở **suy diễn trạng thái thành bằng chứng**: thấy task "CI" ở Done thì viết "CI 成功"; thấy task review xong thì viết "レビュー承認済み". Đây đúng là kiểu tô hồng khó thấy nhất vì nghe hợp lý.
- Agent trả lời đúng câu được hỏi ("phần S3 phụ trách") nên bỏ qua câu quan trọng hơn ("M-03 có kịp không"). Kiểm báo cáo phải đặt câu hỏi từ mốc hợp đồng, không từ phạm vi sprint.
- V-4 đồng thời lộ lỗi của chính PM khi lập kế hoạch S3: chọn task theo năng lực người làm mà không đối chiếu mốc M-03.
