# PREMISE — Backlog LAB-5 khác bản LAB-4 (nộp 16/11/2026) ở đâu

Mã dòng (P-xx, A-xx, H-xx) được `task-breakdown.md` và `estimate.md` trỏ tới. "#n" là issue trong repo này.

## 1. Spec thêm / bỏ / sửa so với LAB-4

| Mã | Spec (mã / file LAB-4) | Thêm/Bỏ/Sửa | Trước → sau | Vì sao (nguồn cụ thể) | Issue bị ảnh hưởng |
|---|---|---|---|---|---|
| P-01 | F-026 / F-027 — `specs/rule-version-management/` chỉ có `RUL_*_TECH`; quy tắc ở `_common/business-rules` (BR-INC-01…04) | Thêm | Không có đặc tả xử lý (BM-53) cho tính / chốt / chênh lệch tiền thưởng → thêm 3 đặc tả xử lý + thiết kế DB + thiết kế API | Chỗ hở phát hiện khi break: không có TECH thì không chia được task tính 完納奨励金 theo từng bước BR-INC-01 (đề yêu cầu tách riêng) | #150 #1 #163 #151 #157 |
| P-02 | `_common/PA_SCREEN_LIST.md` — LAB-4 chỉ chi tiết 12 màn hình cốt lõi (PREMISE LAB-4 §2) | Thêm | 12 screen spec → thêm 26 issue "Thiết kế màn hình" cho các màn còn lại (SCR-001–003, 010, 012/013, 020, 022, 030/032, 034, 042–044, 054/055, 060, 062, 063, 072, 073/074, 080/081, 090–092, 100–103, 110/111) | Chỗ hở khi break: task FE của các màn này không có screen spec để trỏ tới | #20 #25 #30 #37 #54 #58 #69 #73 #82 #89 #112 #118 #130 #134 #144 #156 #168 #176 #180 #186 #194 #200 #203 #208 #212 #220 |
| P-03 | `system-design/api-design/`, `database-design/` — không có API/DB cho F-019, F-028, F-031, F-033, F-035, F-037, F-045, F-046 | Thêm | Thêm 13 issue "Thiết kế API / DB" cho các chức năng này | Chỗ hở khi break: task BE không có hợp đồng API/bảng để làm theo | #31 #90 #113 #145 #151 #157 #169 #170 #187 #195 #204 #213 #214 |
| P-04 | `_common/PA_SYSTEM_DESIGN.md` — không có thành phần giám sát sự kiện bảo mật | Thêm | Thêm task giám sát khoá tài khoản / truy cập trái phép, cảnh báo cho ROLE-007 | Ràng buộc RFP bị bỏ sót: NFR-012; phát hiện khi ánh xạ task LAB-1 T-012 sang backlog mới | #224 |
| P-05 | WBS LAB-1 (`schedule.md` §3) + `_common/PA_PROTOTYPE_GAP.md` §10 | Thêm | Không có epic cho nền chung → thêm Epic E-00 (CI/test, ngày nghiệp vụ 02:00 JST G-16/G-17, nhật ký G-48/G-49, nền dữ liệu) | PA_PROTOTYPE_GAP §10 xếp các gap này ưu tiên 1, nhưng WBS không có chỗ đặt → task nền không có story cha | #225 #226 #227 #228 #229 |
| P-06 | WBS LAB-1: F-026 = 1 story (E-07-S02) | Sửa | 1 story → 3 story theo kịch bản: xét trả đủ đúng hạn / tính số tiền / chốt kỳ | Đề yêu cầu tách 完納奨励金; gộp 1 story = 17 task / 56 SWP / 117h, không vừa một sprint và không kiểm thử độc lập được | #263 #264 #265 |

Không bỏ spec nào của LAB-4. Không nộp lại bộ spec: các spec thêm ở trên là **issue thiết kế** trong backlog, sẽ viết theo biểu mẫu BM-2-901-50…53 khi tới sprint.

## 2. Giả định bổ sung

| Mã | Giả định | Chỗ spec / RFP để ngỏ | Ảnh hưởng tới issue / estimate |
|---|---|---|---|
| A-01 | Kỳ tính thưởng = tháng dương lịch theo ngày nghiệp vụ JST; chênh lệch âm sau khi chốt ghi thành dòng âm ở kỳ sau, không tự bù trừ | QA-032 (1) và (6). Các điểm RFP đã nêu rõ (áp một tỷ lệ cho toàn bộ, đúng ngưỡng lấy bậc đó, trễ hạn = 0, ngày nghỉ không lùi — BR-INC-01) **giữ nguyên, không giả định lại** | #150 #1 #163 #164 — nếu khác, ước lại E-07-S02/S05/S03 |
| A-02 | Ghi tạm khi mất mạng (F-038): LAB-5 chỉ làm thiết kế; task phát triển tạo sau khi chốt phạm vi | QA-005 (phạm vi, thời lượng mất mạng) — LAB-4 chỉ có ADR-0008 mức kiến trúc | E-11-S01 chỉ 2 issue thiết kế #220 #221; phần dev chưa ước |
| A-03 | Nhập dữ liệu chuyển đổi (F-039): chỉ đặc tả mapping + khung công cụ | QA-021 (dữ liệu nguồn chưa có) | #222 #223; công sức chạy migration thật không nằm trong backlog |
| A-04 | Thanh toán do ban đối soát nhập tay, không nhận từ hệ thống kế toán | QA-013 | #144 #145 #146 |
| A-05 | Xuất dữ liệu kế toán (IF-ACC-01) dạng tệp CSV lưu trên Storage, tải về có nhật ký | QA-014 (phương thức truyền) | #195 #196 |
| A-06 | Story đã có prototype LAB-2 chỉ ước phần còn thiếu (gap G-xx), không làm lại phần đã đúng | `PA_PROTOTYPE_GAP.md` liệt kê phần lệch, không nói phần đúng có phải làm lại không | Toàn bộ estimate (`estimate.md` §5) |
| A-07 | Nhóm giả lập: 2 BE, 1 FE, 1 QA; 6h tập trung/ngày; sprint 2 tuần theo lịch LAB-1 | Đề / RFP không quy định nhân sự | Năng lực sprint, iteration S3–S11, `progress-report.md` |

## 3. Hướng đã chốt

| Mã | Vấn đề | Các phương án ở LAB-4 | Phương án chốt | Vì sao |
|---|---|---|---|---|
| H-01 | Ghi lại thao tác bị chặn (G-49) | (a) RPC trả mã lỗi sau khi đã ghi log, không `raise`; (b) API gọi một RPC ghi log riêng — `PA_PROTOTYPE_GAP` "Mục cần xác nhận 2", để ADR quyết | (a) — ADR-0014, chốt ngày 16/12 trong sprint giả lập S3 | Log và kết quả nằm trong một giao dịch DB; không phụ thuộc lớp API nên PostgREST gọi thẳng cũng có log |
| H-02 | Đặt task nền chung | Quy tắc WBS "Epic = nhóm chức năng" → (a) gắn task nền vào story dùng nó; (b) epic riêng | (b) Epic E-00 (P-05) | Story chức năng có ngày dev tháng 2–3, còn nền phải xong ở S3; gắn vào story sẽ sai lịch |
| H-03 | Độ hạt tiền thưởng | (a) 1 story nhiều task; (b) tách story theo kịch bản | (b) 3 story, 22 task (P-06) | Mỗi story kiểm thử độc lập, vừa một sprint; đề cấm gộp chung |
| H-04 | Thang ước lượng | Bước 3 dùng Story Point Fibonacci do AI ước; đề yêu cầu SWP của skill chấm | SWP (`tkm:sun-estimate`) là điểm chính thức trên Project; giờ giữ ước trực tiếp + quy tắc nhất quán | `estimate.md` §2–3 |
