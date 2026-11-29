# AI-report — cách dùng AI ở LAB-5

"Người" = học viên đóng vai PM, giữ mọi quyết định. "AI" = Claude Code (agent chính) và các agent phụ nó tạo ra.
Nhật ký chi tiết từng bước: `lab5-artifacts/ai-log.md`.

## 1. Skill và cách viết prompt cho từng việc

| Việc | Skill / công cụ | Cách giao việc (prompt) |
|---|---|---|
| **Break task** | `tkm:pm-plan-schedule` (WBS epic / story), `tkm:pm-create-tasks` (task + GitHub issue) | Gọi skill với yêu cầu ngắn ("tạo Epic/Story"); skill tự đọc WBS LAB-1, hỏi người ở các điểm quyết định (phase, phạm vi, ngôn ngữ, duyệt trước khi tạo issue). AI soạn bảng task vào **một CSV** (WBS, lớp, căn cứ G-xx / BR / spec LAB-4, giả định QA) từ ma trận truy vết và `PA_PROTOTYPE_GAP` của LAB-4; mọi issue, sub-issue, trường Project sinh từ CSV bằng script chạy lại được. Người yêu cầu **tạo thử 1 story** trước khi tạo hàng loạt |
| **Chấm SWP** | `tkm:sun-estimate` (+ `tkm:confidence`) | Gọi skill với URL Project và cờ `--include-closed --reestimate-existing`. Skill đọc read-only (mọi lệnh `gh` qua cổng chính sách), chuẩn hoá 280 mục, chọn 222 task, chia 5 lô. Prompt cho worker = **file tiêu chí chấm** (bảng Scope / Complexity, ma trận, từ vựng đóng, quy tắc chống đếm trùng, ghi chú miền nghiệp vụ) + **file lô đã làm sạch**: bỏ mục "Ước lượng" cũ khỏi nội dung issue để worker không bị neo theo Story Point cũ. Sau đó skill chọn 5 issue mẫu, hỏi người từng issue 2 câu (mức khó → điểm) |
| **Ghi SWP lên Project** | Agent chính + script `write-reviewed-swp-to-github-project.py` | Skill chấm SWP chỉ đọc, nên ghi là một bước riêng: script đọc **payload đã kiểm** nhúng trong file HTML của skill (không gõ tay con số nào), đổi tên trường "Story Points" → "SWP", ghi điểm task và tổng story / epic theo lô 10 thao tác GraphQL, rồi **đọc lại board so với payload** (0 lệch) |
| **Quy giờ** | Script `reconcile-estimated-hours-with-swp.py` | AI tính tỉ lệ giờ/SWP, đưa 3 cách cho người chọn; người chọn "ước trực tiếp + rà task lệch". Quy tắc ghi trong docstring script và `estimate.md` §3, chạy trên cả 222 task |
| **Báo cáo tiến độ** | Agent phụ (general-purpose) + agent chính đối chiếu | Prompt cho agent phụ chỉ có **đường dẫn dữ liệu** và cấu trúc báo cáo, **không** có kết luận của agent chính, để bản nháp không bị neo. Agent chính đối chiếu từng con số / khẳng định với GitHub. Người quyết định release |

## 2. Review output của AI

### Người review ở đâu

1. Mọi điểm quyết định của skill PM (phạm vi, cấu trúc epic, tách story tiền thưởng, ngôn ngữ, duyệt trước khi tạo issue).
2. Tạo thử 5 issue rồi mới cho tạo 216 issue còn lại; mở GitHub xem và phản hồi ("vẫn toàn tiếng Nhật", "issue LAB-1 không đổi", "không lọc được sprint 3").
3. Review 5 issue mẫu của skill chấm SWP (giữ nguyên cả 5).
4. Chọn cách quy giờ.
5. Hai lần yêu cầu "kiểm tra lại yêu cầu đề bài" → AI lập bảng yêu cầu ↔ bằng chứng, lộ chỗ thiếu.
6. Quyết định release **No-go** sau khi xem bằng chứng.

### Vấn đề phát hiện trong output AI và cách xử lý

| Vấn đề | Ai phát hiện | Xử lý |
|---|---|---|
| Báo cáo nháp ghi "CI 成功", "レビュー承認済み" trong khi repo **0 workflow, 0 PR** — đọc trạng thái Done thành bằng chứng → khuyến nghị "Go có điều kiện" | AI chính, khi đối chiếu với GitHub | Sửa báo cáo; người quyết No-go (`lab5-artifacts/reports/sprint-s3-report-verification.md`) |
| Báo cáo nháp nói "phần S3 phụ trách chỉ còn SCR-022, ảnh hưởng thấp", che việc M-03 trượt | AI chính, khi kiểm từ mốc hợp đồng | Đổi thành rủi ro đã xảy ra (R-03); lộ luôn lỗi lập kế hoạch S3 của chính AI |
| Kịch bản sprint ghi QA-032 chặn vì "chưa rõ áp bậc tỷ lệ luỹ tiến hay không", trong khi **RFP đã nói rõ** (BR-INC-01 ④) | AI chính, khi viết PREMISE (quy định "giả định không ghi đè RFP") | Sửa nhật ký sprint, 3 comment issue, báo cáo: chặn vì độ dài kỳ, chênh lệch âm, bảng tỷ lệ và dữ liệu kiểm thử chưa có |
| 5 worker `sun-estimate-worker` báo BLOCKED (loại agent không có công cụ đọc file) | Worker tự báo, không bịa điểm | Dùng agent thường chỉ được Read 2 file + Write 1 file; ghi lệch chế độ cách ly vào caveat của báo cáo HTML |
| Ghi SWP lên Project dừng giữa chừng (845/889) vì GitHub lỗi liên tục | AI, khi đọc lại tổng trên board | Chạy lại với lô nhỏ hơn; đọc lại: 0 lệch |
| Thử lại khi mất phản hồi mạng tạo **2 issue trùng** (#38, #155) | AI, nhờ số issue nhảy cóc | Đóng bản trùng; script tra issue đã tồn tại trước khi tạo |
| Viết cột "Lý do" của issue mẫu như thể là nhận định của người review (người chỉ chọn giữ) | AI, khi đọc lại `estimate.md` | Viết lại: lý do của skill + "người review xác nhận" |
| Quy đổi năng lực sai (4–5 h/SP), so backlog với số capacity thay vì ước lượng LAB-1, nói sai số đếm (16/17, 27/30, 20/19 SWP, #12/#11) | AI tự phát hiện khi đếm lại | Sửa; quy ước mới: mọi con số trong tin nhắn lấy từ lệnh vừa chạy |
| Hiểu "chuyển sang tiếng Việt" chỉ là dịch câu chữ, giữ thuật ngữ Nhật trong tiêu đề | **Người** | Dịch cả thuật ngữ; giữ đối chiếu JP ở mục "Thuật ngữ" cuối issue |
| Quy tắc quy giờ áp hai chiều làm 3 task logic phức tạp giảm 12 → 5 giờ | AI, khi liệt kê kết quả | Ghi thành điểm cần xem lại SWP ở planning (`estimate.md` §3) |

## 3. Điểm đặc biệt

**Chỗ tin là hiệu quả:**

- **Một nguồn dữ liệu, mọi thứ sinh bằng script:** 282 issue, 268 liên kết sub-issue, ~2.400 giá trị trường Project đều từ CSV; sửa ước lượng một task = sửa CSV rồi chạy lại. Script nào cũng đọc lại GitHub sau khi ghi, không tin log.
- **Tách người viết và người kiểm báo cáo:** agent phụ không có bối cảnh hội thoại nên bản nháp không bị dẫn dắt, và chính vì vậy phép đối chiếu bắt được chỗ tô hồng thật.
- **Che ước lượng cũ khi chấm SWP** để điểm mới không bị neo; nhờ đó lộ ra task IT bị ước thấp (#24: 2 SP / 5h → 10 SWP).
- **Kịch bản sprint dựa trên điểm mở có thật** của dự án (QA-032, mục cần xác nhận của LAB-4) nên rủi ro trong báo cáo là rủi ro thật.

**Chỗ chưa tốt, cần cải thiện khi làm thật:**

| Điểm | Vì sao chưa làm | Làm thật thì |
|---|---|---|
| 43/46 story chỉ có tiêu chí chấp nhận chung | Giới hạn thời gian | Chép AC từ tài liệu chức năng LAB-1 vào story trước khi vào sprint |
| Review SWP chỉ 5 issue, người giữ nguyên cả 5 | Skill giới hạn 5 mẫu / lượt | Thêm một lượt review cho nhóm bị nghi chấm thấp (#42, #79, #142) và task chạm trần 16 giờ |
| Cổng chất lượng chỉ trên giấy | Repo prototype chưa có CI | Thêm workflow CI + branch protection trước sprint thật |
| Nhóm 4 người là giả lập, mọi issue gán cho PM | Không có tài khoản đồng đội | Gán assignee thật; trường *Người làm* chỉ còn để báo cáo |
| Ngôn ngữ issue sửa nhiều vòng | Chốt theo quy tắc skill, không hỏi "ai đọc board" | Hỏi người đọc ngay ở bước đầu |

**Chưa có ý tưởng tốt:** cách tạo dữ liệu sprint giả lập mà GitHub ghi nhận đúng ngày giả lập (GitHub không cho lùi ngày;
hiện ngày giả lập chỉ nằm trong comment), và cách tự động kiểm "báo cáo có tô hồng không" mà không cần người hoặc agent
khác đọc lại từng câu.
