# Estimate — SWP và giờ cho backlog LAB-5

**Báo cáo HTML của skill chấm SWP (`tkm:sun-estimate`):**
[`swp-report/sun-estimate-github-project5-20261129.html`](swp-report/sun-estimate-github-project5-20261129.html)

Phạm vi chấm: 280 mục trên Project #5 → 222 task chấm trực tiếp (Scope × Complexity → SWP), 58 story / epic lấy tổng task con.
Tổng **889 SWP**, hiệu chỉnh: *chấp nhận* (0 dòng đổi điểm), 22 task độ tin cậy thấp, 0 đề nghị tách.

## 1. Issue mẫu skill chọn để kiểm

Skill chọn 5 issue bằng bộ chọn cố định (thấp nhất / trung vị / cao nhất / lệch xa nhất / độ tin cậy thấp nhất). Người review
từng issue qua 2 câu: chọn mức khó (rất dễ 1–2 · dễ 3–5 · vừa 6–12 · khó 13–25 · rất khó 26+), rồi chọn điểm trong mức.

| Issue | Skill chấm (Scope × Complexity → SWP) | Bạn chốt | Lý do |
|---|---|---|---|
| #25 Thiết kế màn hình SCR-010 danh sách tài khoản | 1 × 1 → **1** (rất dễ) | 1 | Giữ. Skill: một màn danh sách theo mẫu chuẩn, ít quyết định. Người review xác nhận mức rất dễ, điểm 1 |
| #8 BE khung test RPC (pgTAP) + nạp dữ liệu test | 3 × 1 → **4** (dễ) | 4 | Giữ. Skill: dựng khung theo mẫu đã biết, phần đáng kể là dữ liệu test theo vai trò. Người review xác nhận mức dễ, điểm 4 |
| #215 BE tệp bằng chứng: lưu trữ, phân quyền, tải lên, băm, quét mã độc | 5 × 3 → **10** (vừa) | 10 | Giữ. Skill: DB, storage và dịch vụ quét mã độc là các hệ thống phải nối; khó ở xử lý lỗi, cách ly tệp. Người review xác nhận mức vừa, điểm 10 |
| #24 IT đăng nhập & gán vai trò | 5 × 3 → **10** (vừa) | 10 | Giữ. Skill: kiểm 18 tiêu chí (phiên song song, timeout, khoá theo thời gian, thu hồi vai trò giữa phiên). Người review xác nhận mức vừa, điểm 10 — dù ước cũ trên board chỉ 2 SP / 5h, được nêu trong câu hỏi; giờ được ước lại theo §3 |
| #15 BE operation_logs, ghi thao tác bị chặn | 3 × 3 → **6** (vừa) | 6 | Giữ. Skill: log phải còn sau rollback; độ tin cậy thấp vì cách làm còn chờ ADR lúc chấm. Người review xác nhận mức vừa, điểm 6 |

Không sửa issue nào: ở cả 5 issue người review chọn đúng mức và điểm skill đề xuất, kể cả #24 — issue mà ước lượng cũ
(Story Point) lệch nhiều nhất, và câu hỏi đã nêu rõ con số cũ. Người review không bổ sung lý do riêng. Vì không có hiệu
chỉnh nên không có quy tắc lan sang issue tương tự.

## 2. Thang điểm trên Project

Trường **SWP** trên Project chứa điểm đã review ở trên (đổi tên từ trường "Story Points" cũ). Story / epic = tổng SWP task con.
Story Point Fibonacci ước ở bước tách task không còn dùng; giá trị cũ lưu làm đối chiếu trong báo cáo HTML (bảng chênh lệch).

## 3. Cách quy ra giờ

**Cách đã chọn: ước giờ trực tiếp từ từng issue, kèm một quy tắc nhất quán với SWP.**

- **Vì sao không đổi thẳng SWP ra giờ:** giờ ước trực tiếp mang thông tin riêng của issue (số bảng, RPC, màn hình, ca biên trong spec) mà SWP gộp mất. Nhưng giờ được ước *trước* khi có SWP, nên cần một quy tắc để chặn chỗ lệch.
- **Quy tắc:**
  1. Tính tỉ lệ giờ/SWP cho mọi task từ giờ ước trực tiếp. Trung vị = **1,67 giờ/SWP** (tính một lần, lưu ở `lab5-artifacts/backlog/hours-rule.json`).
  2. Task có tỉ lệ nằm **ngoài 0,5×–2×** trung vị → ước lại: **giờ = SWP × 1,67, làm tròn, tối đa 16 giờ** (trần task).
  3. Task trong khoảng → giữ giờ ước trực tiếp.
  4. Giờ cũ giữ ở cột `hours_initial`; nội dung issue ghi "ước lại theo quy tắc nhất quán; ban đầu Xh".
- **Áp dụng:** script `lab5-artifacts/scripts/reconcile-estimated-hours-with-swp.py` chạy trên toàn bộ 222 task, ghi CSV và trường *Giờ ước lượng* trên Project. Chạy lại cho cùng kết quả.
- **Kết quả: 20 task ước lại** (tổng 1.442 → 1.508 giờ).

| Chiều | Issue (SWP: giờ cũ → mới) |
|---|---|
| Tăng — chủ yếu task IT bị ước thấp | #10 (3: 2→5), #19 (8: 3→13), #24 (10: 5→**16**), #39 (6: 5→10), #50 (10: 8→**16**), #60 (5: 4→8), #62 (8: 6→13), #65 (4: 3→7), #90 (3: 2→5), #98 (5: 4→8), #137 (4: 3→7), #201 (10: 5→**16**), #202 (5: 3→8), #208 (3: 2→5), #209 (5: 4→8), #211 (3: 2→5) |
| Giảm | #42 (3: 12→5), #55 (1: 4→2), #79 (3: 12→5), #142 (3: 12→5) |

Điểm cần người xem lại ở buổi planning: #24, #50, #201 chạm trần 16 giờ → cân nhắc tách. #42, #79, #142 giảm từ 12 xuống 5 giờ
là do quy tắc áp hai chiều, trong khi các task này có nhiều nhánh logic (giải trừ theo 4 loại, thao tác 2 bước, nhập bậc tỷ lệ) —
nhiều khả năng SWP bị chấm thấp hơn thực tế, nên xem lại SWP trước khi tin con số 5 giờ.

## 4. Tổng theo epic

| Epic | Số issue (task) | Tổng SWP | Tổng giờ | Ghi chú |
|---|---|---|---|---|
| #225 E-00 Nền chung | 15 | 71 | 113 | Gồm giám sát NFR-012 (#224, PREMISE P-04) |
| #230 E-01 Xác thực, tài khoản, danh mục nền | 17 | 72 | 134 | |
| #234 E-02 Quản lý người tham gia | 20 | 77 | 133 | 16 task ràng buộc tư cách 許可/承認 |
| #238 E-03 Quản lý lô | 15 | 64 | 108 | |
| #243 E-04 Giao dịch | 21 | 81 | 118 | |
| #248 E-05 Đối soát, khoá ngày, điều chỉnh | 24 | 108 | 193 | Lớn nhất ngoài E-07 |
| #254 E-06 Giao hàng | 20 | 69 | 113 | |
| #260 E-07 Quy định, tiền thưởng | 34 | 124 | 240 | 完納奨励金 F-026/F-027: 22 task / 75 SWP / 150h |
| #267 E-08 Thông báo | 12 | 39 | 73 | |
| #270 E-09 Báo cáo, xuất dữ liệu | 20 | 77 | 124 | |
| #275 E-10 Kiểm toán, bằng chứng | 20 | 89 | 125 | |
| #280 E-11 Mất mạng, chuyển đổi dữ liệu | 4 | 18 | 34 | Chỉ thiết kế + khung (PREMISE A-02, A-03) |
| **Tổng** | **222** | **889** | **1.508** | ≈ 189 MD (8h/MD) |

## 5. So với estimate LAB-1

LAB-1: `product-a-estimate-251108-0900` — 616 MD, trong đó phần dev theo chức năng (FE + BE + QA) 382 MD. LAB-5 quy 8 giờ = 1 MD.

| Phần (chức năng / epic) | LAB-1 (MD) | LAB-5 (MD) | Chênh | Vì sao |
|---|---|---|---|---|
| Nền tảng, kiến trúc / E-00 | 42 | 14,1 | −66% | Khung Next.js + Supabase đã có từ prototype LAB-2 (PREMISE A-06); PROD/Terraform không nằm trong backlog |
| FG-01 / E-01 | 30 | 16,8 | −44% | Đăng nhập, tài khoản đã có ở prototype (PREMISE A-06); còn MFA, khoá, quyền duyệt |
| FG-02 / E-02 | 16 | 16,6 | +4% | Prototype lệch thiết kế nhiều (G-01…G-11) nên gần như làm lại (PREMISE A-06: chỉ ước phần lệch, ở đây phần lệch gần như toàn bộ) |
| FG-03 / E-03 | 32 | 13,5 | −58% | Tiếp nhận, thẩm định đã chạy ở prototype (PREMISE A-06); còn công bố, sổ biến động |
| FG-04 / E-04 | 29 | 14,8 | −49% | Giao dịch đã có ở prototype (PREMISE A-06); còn máy trạng thái 2 bước, làm tròn |
| FG-05 / E-05 | 51 | 24,1 | −53% | Đối soát, khoá ngày đã có ở prototype (PREMISE A-06); điều chỉnh là mock → làm thật (PREMISE P-03, F-019) |
| FG-06 / E-06 | 31 | 14,1 | −55% | Giao hàng đã có ở prototype (PREMISE A-06) |
| **FG-07 / E-07** | **32** | **30,0** | **−6%** | Gần như làm mới (prototype chỉ mock). Riêng F-026 + F-027: LAB-1 **15 MD** (task 8.4 gộp 7 MD + màn hình + chênh lệch) → LAB-5 **18,8 MD (+25%)** do tách theo bước công thức lộ thêm đặc tả, chọn phiên bản theo kỳ, chốt kỳ (PREMISE P-01, P-06) |
| FG-08 / E-08 | 20 | 9,1 | −55% | Chủ yếu làm mới, prototype không giải thích được mức giảm → nghi ước từng mảnh lạc quan (rủi ro R-04) |
| FG-09 / E-09 | 32 | 15,5 | −52% | Chủ yếu làm mới, prototype không giải thích được mức giảm → nghi ước từng mảnh lạc quan (rủi ro R-04) |
| FG-10 / E-10 | 25 | 15,6 | −38% | Chủ yếu làm mới, prototype không giải thích được mức giảm → nghi ước từng mảnh lạc quan (rủi ro R-04) |
| FG-11 / E-11 | 42 | 4,3 | −90% | Chỉ thiết kế + khung; phát triển F-038 và chạy migration chưa ước (PREMISE A-02, A-03) |
| **Tổng phần dev** | **382** | **188,5** | **−51%** | |
| Ngoài backlog (UI/UX 35, hạ tầng PROD 34, ST 38, tài liệu / đào tạo 24, PM / BrSE 103) | 234 | — | — | Thuộc các phase trong lịch, không phải task theo story |

Chênh ở các epic chủ yếu làm mới (E-08, E-09, E-10 ≈ −50%) không giải thích được bằng prototype → rủi ro ước lượng từng
mảnh bị lạc quan. Sprint S3 đo được giờ thực tế = 1,10 × ước (task nền); kế hoạch nhiều sprint tạm nhân **1,5** tới khi có
số đo của task chức năng (`progress-report.md`, rủi ro R-04).
