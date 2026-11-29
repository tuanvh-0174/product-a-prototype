# Task breakdown — từ bộ spec LAB-4 sang backlog trên GitHub Project

Nguồn dữ liệu: `lab5-artifacts/backlog/task-breakdown-draft.csv` (1 dòng = 1 task, có cột căn cứ trỏ về LAB-4). Mọi issue trên
Project được sinh từ file này bằng script trong `lab5-artifacts/scripts/`.

## 1. Nguyên tắc chia task

**Độ hạt — chia tới đâu thì dừng:**

- Một task = **một người làm, một lớp kỹ thuật**: migration/RPC (BE), một màn hình (FE), một tài liệu thiết kế, hoặc một lượt kiểm thử tích hợp (IT) của story.
- Dừng chia khi task (1) trỏ được tới một tập G-xx / BR / file spec cụ thể của LAB-4, (2) có tiêu chí xong kiểm được, (3) ước ≤ 16 giờ. Vượt 16 giờ thì bắt buộc tách; thực tế lớn nhất là 16 giờ (3 task chạm trần, xem `estimate.md` §3).
- Công thức nghiệp vụ nhiều biến (完納奨励金) tách **mỗi bước tính một task** để test biên riêng được.

**Khi nào tách sub-issue:** quan hệ cha–con giữa **epic → story → task** dùng sub-issue của GitHub. Bên trong task không tạo
sub-issue nữa: các bước nhỏ hơn (dưới nửa ngày, cùng người làm) là checklist "Tiêu chí chấp nhận" trong nội dung issue.

**Định nghĩa xong:**

| Cấp | Xong khi |
|---|---|
| Task BE / FE / hạ tầng | Qua **cổng máy** (CI xanh: typecheck, lint, test RPC/E2E; migration chạy trên DB trắng; test RLS) **và cổng người** (PR được người khác duyệt, đối chiếu spec). Task có nhãn `constraint:*`: người review tự chạy ca biên trong spec |
| Task thiết kế | Đặc tả theo biểu mẫu BM-2-901-50…53, ca biên ghi kèm đầu vào / kết quả mong đợi, người khác review |
| Task IT | Chạy hết ca IT phủ tiêu chí của story, ghi kết quả, lỗi tạo thành issue |
| Story | Mọi task con đóng (thanh "Sub-issues progress" đạt 100%) |
| Epic | Mọi story con xong |

**Cách dùng trên Project #5:**

- 12 issue `[Epic]` (nhãn `epic`) → 46 issue `[Story]` (nhãn `story`, sub-issue của epic) → 222 task (sub-issue của story).
- Trường: **Status** (Backlog → Todo → In progress → In review → Done, Blocked), **Sprint** (Iteration S3–S11), **SWP** (điểm đã review; story / epic = tổng task con), **Giờ ước lượng**, **Giờ thực tế**, **Người làm** (người phụ trách giả định), **Epic**, **Cấp**, **Phase**, **Ràng buộc**, **Ưu tiên**.
- View: *Backlog* (nhóm theo Epic), *Board Sprint* (cột theo Status), *Ràng buộc đặc thù*.

## 2. Spec → issue

| Spec LAB-4 | Epic | Issue / sub-issue (story) | Phần spec chưa thành issue và vì sao |
|---|---|---|---|
| `_common/PA_SYSTEM_DESIGN.md`, ADR-0001/0002, `DB_COMMON_DB`, gap G-16/G-17/G-48/G-49 | #225 — E-00 Nền chung | #226 #227 #228 #229 | Môi trường PROD (Terraform) — thuộc phase hạ tầng PROD trong lịch, không phải task theo story |
| `account-access/` (PA_ACCOUNT_DETAIL_SPEC, API-ACC-01…11, DB_ACC, ACC_RECORD_LOGIN_RESULT_TECH), G-12…G-15 | #230 — E-01 Xác thực, tài khoản, danh mục nền | #231 #232 | Đăng nhập email / mật khẩu: prototype đã đúng (A-06) |
| `DB_MASTER_DB`, F-046, G-19, G-54 | #230 | #233 | — |
| `participant-eligibility/` (PA_PARTICIPANT_PROFILE_SPEC, API-PAR, DB_PAR, PAR_*_TECH ×3, BR-ELIG), G-01…G-11 | #234 — E-02 Quản lý người tham gia | #235 #236 #237 | G-11 (seed tiếng Nhật) chuyển sang #229 (nền dữ liệu) |
| `lot-intake-appraisal/` (2 SPEC, API-LOT-01…10, DB_LOT, LOT_*_TECH ×3), G-21, G-24…G-28 | #238 — E-03 Quản lý lô | #239 #240 #241 #242 | Chứng từ nhận hàng (G-28) làm chung với tệp bằng chứng #279 |
| `trade-execution/` (AITAI / SERI SPEC, API-TRD-01…10, DB_TRD, TRD_*_TECH ×3), G-29…G-35 | #243 — E-04 Giao dịch | #244 #245 #246 #247 | — |
| `daily-closing/` (RECONCILIATION / LOCK SPEC, API-CLS-01…11, DB_CLS, CLS_*_TECH ×4), G-18, G-20, G-22, G-23 | #248 — E-05 Đối soát, khoá ngày, điều chỉnh | #249 #250 | G-16 / G-17 nằm ở #227 (dùng chung) |
| `post-confirmation-correction/` (2 SPEC, API-COR-01…09, DB_COR, COR_*_TECH ×2), G-34; F-019 (không có spec LAB-4) | #248 | #251 #252 #253 | F-019 cần thiết kế mới (PREMISE P-02, P-03) |
| `delivery-tracking/` (DELIVERY_DETAIL SPEC, API-DLV-01…08, DB_DLV, DLV_*_TECH ×2), G-36…G-41 | #254 — E-06 Giao hàng | #255 #256 #257 #258 #259 | — |
| `rule-version-management/` (2 SPEC, API-RUL-01…12, DB_RUL, RUL_*_TECH ×2), G-42 | #260 — E-07 Quy định, tiền thưởng | #261 | — |
| `_common/business-rules` BR-INC-01…04, F-026 / F-027 / F-045, G-43…G-45 | #260 | #262 #263 #264 #265 #266 | Toàn bộ thành issue; thiết kế còn thiếu thành issue thiết kế (PREMISE P-01) |
| BR-NOTIFY-01, F-028 / F-029, G-52 | #267 — E-08 Thông báo | #268 #269 | — |
| ADR-0009, ADR-0012, CLS_RUN_POST_LOCK_BATCH_TECH, F-030…F-033, G-23, G-46, G-47 | #270 — E-09 Báo cáo, xuất dữ liệu | #271 #272 #273 #274 | — |
| BR-AUD, F-034…F-037, G-48, G-50, G-51 | #275 — E-10 Kiểm toán, bằng chứng | #276 #277 #278 #279 | Phần nhật ký dùng chung ở #228 |
| ADR-0008, F-038, F-039, G-53 | #280 — E-11 Mất mạng, chuyển đổi dữ liệu | #281 #282 | Phát triển F-038 (chờ QA-005, PREMISE A-02); chạy migration dữ liệu thật (A-03) |
| Tiêu chí chấp nhận chi tiết (`function-N-*.md` của LAB-1, §6) | mọi epic | 3 story mang đủ AC: #231 #235 #239 | 43 story còn lại chỉ có tiêu chí chung theo loại task, trỏ về tài liệu chức năng; chưa chép AC vào issue vì giới hạn thời gian |

## 3. Hạng mục chịu ràng buộc đặc thù của đề (Product A)

| Ràng buộc | Issue | Vì sao tách riêng |
|---|---|---|
| **完納奨励金** (tiền thưởng trả đủ đúng hạn, BR-INC-01…04) — nhãn `constraint:incentive`, 28 task / 100 SWP | Xét trả đủ đúng hạn #150 #151 #152 #153 #154 · Tính số tiền #1 #2 #3 #4 #5 · Chốt kỳ #156 #157 #159 #160 #161 #162 (chọn phiên bản cho kỳ #158 mang nhãn phiên bản quy định) · Chênh lệch kỳ sau #163 #164 #165 #166 #167 · Thanh toán #144 #145 #146 #147 #148 #149 · Sự kiện tính lại từ điều chỉnh #109 | Công thức có 5 bước, mỗi bước một nhánh rẽ (trễ một phần → 0; đúng ngưỡng → lấy bậc đó; ×110/100 làm tròn xuống một lần); gộp thì không test biên riêng được. LAB-1 gộp vào 1 task 7 MD; tách ra lộ thêm đặc tả, chọn phiên bản theo kỳ, chốt kỳ (`estimate.md` §5) |
| Tư cách theo loại giấy phép (許可 / 承認 / 登録) — `constraint:eligibility`, 16 task | #37 #39 #40 #41 #42 #43 #46 #47 #50 #51 #52 #53 #59 #75 #76 #127 | Điều kiện giải trừ tạm đình chỉ khác nhau theo 4 loại; kiểm lại tư cách ở mọi điểm chốt (giao dịch, đăng ký lô, giao hàng) |
| Phiên bản quy định có ngày hiệu lực — `constraint:rule-version`, 13 task | #95 #138 #139 #140 #141 #142 #143 #158 #188 #197 #208 #209 #210 | Một hàm chọn phiên bản theo 4 mục đích khác nhau (BR-RULE-05); sai phiên bản là sai tiền |
| Ngày nghiệp vụ và khoá ngày — `constraint:day-lock`, 12 task | #11 #12 #13 #32 #63 #78 #94 #98 #99 #102 #120 #182 | Chuyển ngày lúc 02:00 JST theo lịch chợ, khoá theo thứ tự, mở khoá cần người khác duyệt |

Product B (giới hạn giờ lái xe tải 2024): không áp dụng.

## 4. Chỗ hở / mâu thuẫn của spec LAB-4 phát hiện khi break

| Spec | Chỗ hở / mâu thuẫn | Xử lý |
|---|---|---|
| F-026 / F-027 (`rule-version-management/`, BR-INC) | Có quy tắc nhưng không có đặc tả xử lý BM-53 | Đã sửa thiết kế — PREMISE P-01 |
| `PA_SCREEN_LIST` | 26 màn hình được liệt kê nhưng không có screen spec | Đã sửa thiết kế — PREMISE P-02 |
| `api-design/`, `database-design/` | Không có API / bảng cho F-019, F-028, F-031, F-033, F-035, F-037, F-045, F-046 | Đã sửa thiết kế — PREMISE P-03 |
| `PA_SYSTEM_DESIGN` vs NFR-012 | NFR yêu cầu giám sát sự kiện bảo mật, kiến trúc không có thành phần nào | Đã sửa thiết kế — PREMISE P-04 |
| WBS (Epic = nhóm chức năng) vs `PA_PROTOTYPE_GAP` §10 | Gap nền chung ưu tiên 1 nhưng không có epic để đặt task | Đã sửa thiết kế — PREMISE P-05, H-02 |
| `PA_PROTOTYPE_GAP` "Mục cần xác nhận 2" (G-49) | Hai cách ghi thao tác bị chặn, chưa chọn | Đã sửa thiết kế — PREMISE H-01 (ADR-0014) |
| BR-INC-01 / QA-032 | Độ dài kỳ và cách xử lý chênh lệch âm chưa được khách trả lời | Giả định — PREMISE A-01 |
| F-038 (`function-list`: must, DoD D-001) vs `PA_PROTOTYPE_GAP` G-53 (mức Low) + ADR-0008 (chỉ kiến trúc) | Mâu thuẫn mức ưu tiên: chức năng bắt buộc nhưng thiết kế chỉ dừng ở kiến trúc | Giả định — PREMISE A-02 |
| F-039 | Không có dữ liệu nguồn, không có mapping | Giả định — PREMISE A-03 |
| F-045 | Không rõ thanh toán nhập tay hay nhận từ kế toán | Giả định — PREMISE A-04 |
| F-033 / IF-ACC-01 | Không rõ phương thức truyền sang kế toán | Giả định — PREMISE A-05 |
| `PA_PROTOTYPE_GAP` "Mục cần xác nhận 1" (G-21) | Cho thẩm định sau khi khoá ngày, nhưng báo cáo chính thức đã chụp lúc khoá có phải phản ánh không | Để mở — cần khách xác nhận; task #63 làm theo phương án bản chụp của LAB-4, ghi giả định trong issue |
