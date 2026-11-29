# LAB-5 — Nhật ký dùng AI

> Gom vào `AI-report.md` ở bước 8. Mỗi mục: bước · việc AI làm · context nạp · người quyết định gì · AI sai chỗ nào · cách sửa · thời gian.

## 2026-11-27 · Bước 0 — Hướng dẫn

- AI đọc đề, LAB-4 specs (ma trận truy vết, PREMISE, PA_PROTOTYPE_GAP), LAB-1 schedule/task-list → viết `lab5-guide.md` 8 bước.
- Phát hiện AI nêu: F-026/027 chưa có TECH (BM-53) và SCR-073/074 chưa có screen spec → backlog phải có task thiết kế trước task làm; token `gh` thiếu scope `project`; GitHub không lùi ngày được → sprint giả lập cần nhật ký riêng.
- Người chọn: chạy **từng bước**, không tự động.

## 2026-11-27 · Bước 1 — Phạm vi và quy ước

- Người chốt 4 quyết định (đều theo khuyên dùng): Project gắn repo `product-a-prototype`; 5 vai tên giả, assignee thật là PM; sprint 2 tuần, báo cáo khách tiếng Nhật + bản Việt; Fibonacci 1–8, trần 8 SP / 16h.
- AI đối chiếu 40 F với `lab2/docs/scope.md` (Thật / Mock / Ngoài phạm vi) và gap G-01…G-55 → bảng phạm vi theo Epic E-01…E-11 của LAB-1, thêm E-00 nền chung.
- AI tự đề xuất (người cần duyệt): năng lực 228h/sprint, cam kết ~40 SP; DoD mức task hai cổng (máy + người); sprint giả lập = S3 (12-07〜12-18).
- Kết quả: `lab5/backlog/00-scope-and-conventions.md`.

## 2026-11-28 · Bước 2 — Epic / Story (`/pm-plan-schedule`)

- Skill nhận ra LAB-1 đã ở Case A đầy đủ (11 Epic / 40 Story / 11 milestone) → chạy ở chế độ sửa, không phỏng vấn lại Block A/B/C.
- Người chốt 4 điểm (đều theo khuyên dùng): chép `lab1/project/{01_management,02_requirements}` → `lab5/project` (giữ nguyên bài nộp LAB-1); thêm Epic E-00 共通基盤 dù lệch quy tắc "Epic = FG"; tách F-026 thành 3 story theo kịch bản; giữ milestone / sprint / capacity LAB-1.
- Chỗ AI phải tự cân: quy tắc skill (Epic = FG, việc xuyên suốt nằm ở §1) mâu thuẫn với nhu cầu gắn task nền vào sprint S3 → nêu cả hai phương án cho người chọn, ghi lý do lệch quy tắc ngay trong schedule.md. F-026 tách theo kịch bản (判定 / 金額計算 / 期の確定), không theo CRUD; E-07 kéo dài tới 04-09, kiểm lại vẫn trước M-05 (04-23).
- Kết quả: `lab5/project/01_management/schedule.md` §3 (12 Epic / 46 Story), `lab5/project/02_requirements/function-list.md` (cột WBS của F-026).

## 2026-11-28 · Bước 3 — Tách task (`/pm-create-tasks`), bản nháp

- Người chốt: phạm vi toàn bộ 46 story (基本設計 phần LAB-4 còn thiếu + 開発 + テスト); 17 task LAB-1 đánh dấu 置換済み, không đụng repo `LAB`; issue tiếng Nhật (theo skill — sửa quy ước "board tiếng Việt" ở bước 1).
- AI soạn `backlog/task-breakdown-draft.csv` (221 task, mỗi task: WBS, phase, lớp, SP, giờ, owner giả lập, nhãn ràng buộc, căn cứ G-xx/BR/TECH/SPEC, giả định QA) từ ma trận truy vết + PA_PROTOTYPE_GAP + danh sách file spec LAB-4. Không theo đúng quy tắc thô của skill (1 story → BE + FE) vì sẽ vượt trần 16h; tách theo gap/RPC/màn hình.
- Kiểm bằng script: 46/46 story có task, 0 task vượt 8 SP/16h, 0 trùng.
- **AI tự phát hiện lỗi của chính nó:** quy đổi năng lực ở bước 1 (4–5h/SP → cam kết 40 SP) mâu thuẫn với bảng SP do chính AI viết; số thực tế 2,5h/SP → sửa thành ~90 SP / cam kết ~70 SP.
- **Lệch lớn cần người quyết:** tổng backlog 1434h ≈ 239 người-ngày (6h/ngày), trong khi ước lượng LAB-1 cho BE+FE+QA là 747 người-ngày. Một phần do backlog không gồm ST/UAT, hạ tầng PROD, chạy migration, PM/BrSE/BA, sửa lỗi; phần còn lại nghi ước lượng task chi tiết bị thấp (thiên lệch lạc quan khi AI ước từng mảnh).
- Lỗi kỹ thuật nhỏ: tiêu đề chứa "¥1,233" làm vỡ CSV → bỏ dấu phẩy.
- Chạy thử (người chọn tạo 1 story trước): dry-run phát hiện 2 lỗi trong mẫu issue do AI viết — (1) task thiết kế nhận tiêu chí "người duyệt tự chạy ca biên" (chỉ đúng cho task code) → tách tiêu chí riêng cho design; (2) issue ghi "đã gồm 20% dự phòng" nhưng giờ ước lượng **chưa** cộng dự phòng (quy ước bước 1 nói cộng 20% nhưng AI không áp) → sửa câu chữ, đưa quyết định áp/bỏ dự phòng cho người.
- Phát hiện số task LAB-1 là 16 (T-001…T-016), không phải 17 như AI nói trước đó → đánh số lại từ T-017.
- Tạo thật 5 issue E-07-S05 (#1–#5, T-165…T-169) ở `tuanvh-0174/product-a-prototype`, nhãn phase/lớp/`constraint:incentive`, assignee PM; ghi `backlog/issue-map.csv` + 5 dòng task-list.md.
- Người đổi quyết định ngôn ngữ: issue chuyển sang **tiếng Việt** (giữ thuật ngữ nghiệp vụ Nhật), lệch quy tắc "issue tiếng Nhật" của skill `pm-create-tasks`. AI dịch tiêu đề 221 task (giữ bản JP ở cột `title_ja` + chân issue), viết lại mẫu issue, thêm chế độ `--update`, sửa 5 issue #1–#5 và 5 dòng task-list.md. Kiểm: tiền tố loại task (BE/FE/IT/Thiết kế/…) khớp cột layer ở cả 221 dòng.
- Lỗi script lần đầu: tách ô bảng Markdown bằng `" | "` hỏng ở ô rỗng → issue đã sửa nhưng task-list chưa; sửa cách tách, chạy lại (idempotent).
- Người phản hồi "trên git vẫn toàn tiếng Nhật": lần dịch đầu AI giữ thuật ngữ nghiệp vụ Nhật trong tiêu đề, tên story JP, dòng tên task JP ở cuối issue, phase "(開発)" → người đọc vẫn thấy dày chữ Nhật. AI hiểu "tiếng Việt" quá hẹp (chỉ dịch câu chữ, giữ thuật ngữ). Sửa: thay 29 thuật ngữ trong tiêu đề bằng tiếng Việt (giữ đối chiếu JP ở mục "Thuật ngữ" cuối issue, cột `terms_ja`), thêm `backlog/story-names-vi.csv` cho 46 story, bỏ dòng JP cuối issue và chữ JP ở phase. Kiểm: 0 dòng chữ Nhật ngoài mục Thuật ngữ ở #1–#5.
- Người hỏi vì sao issue LAB-1 (repo `LAB`) không đổi → AI giải thích đó là quyết định "không động repo LAB"; người chọn đóng kèm comment tiếng Việt + mang AC chi tiết (53 AC của 3 story có tài liệu) sang issue mới. AI dịch 53 AC, gắn AC vào task phải đáp ứng (task IT nhận toàn bộ), đổi tên loại người tham gia sang tiếng Việt.
- Tạo 216 issue (#6–#223). **Sự cố:** 2 lần mạng lỗi; script thử lại nhưng lần gọi đầu đã tạo issue trên GitHub → 2 issue trùng (#38, #155). Phát hiện nhờ số issue nhảy cóc; đối chiếu tiêu đề + issue-map, đóng 2 bản trùng. AI ghi nhầm T-ID trong comment đóng #155 (T-171 thay vì T-170) → thêm comment đính chính. Bài học: thao tác tạo không idempotent phía server — trước khi thử lại phải tra xem issue đã tồn tại chưa.
- Đóng 16 issue LAB #1–#16 (not planned) kèm comment link task thay thế (`backlog/lab1-task-replacement-map.csv`); task-list T-001〜T-016 → 置換済み.
- **Phát hiện khi ánh xạ:** LAB-1 T-012 có giám sát sự kiện bảo mật (NFR-012) — backlog LAB-5 không có task thay thế → chờ người quyết bổ sung.

## 2026-11-28 · Bước 4 — Cơ sở ước lượng

- Người kiểm yêu cầu đề → AI lập bảng đối chiếu: đạt phần tách task / tách 完納奨励金; chưa có Project, báo cáo sprint; thiếu cấp epic→story trên GitHub; AC chung chung ở 43 story; hướng dẫn thiếu bước quyết định release (P2-12). Người duyệt thứ tự làm tiếp.
- Hai việc treo xử lý theo đề xuất của AI (người "ok"): thêm T-238 giám sát sự kiện bảo mật (NFR-012, issue #224, cập nhật comment LAB#12); bỏ dự phòng 20% mức task, chuyển sang mức sprint.
- **AI tự sửa số sai của chính nó:** trước đó so backlog với "747 người-ngày LAB-1" — số này là capacity phân bổ trong stakeholders.md, không phải ước lượng. Ước lượng thật LAB-1 là 616 MD (dev 382 MD). So lại: backlog 180 MD = 0,47 lần.
- Phát hiện có giá trị cho bài: LAB-1 gộp tính 完納奨励金 vào 1 task (8.4, 7 MD) — đúng cái đề cấm; tách nhỏ ra cao hơn 25%.
- Kết quả: `lab5/backlog/estimation.md`.

## 2026-11-28 · Bước 5 — GitHub Project

- Quyền `project`: AI chạy `gh auth refresh` nền → kẹt (không có TTY / Keychain) → dừng, hướng dẫn người tự chạy trong terminal VS Code → được cấp.
- Script `create-epic-story-issues-and-link-sub-issues.py`: 12 issue epic + 46 issue story (nhãn epic/story + must/should, nội dung tiếng Việt), 268 liên kết sub-issue (story→epic, task→story). Lỗi lần đầu: regex không đọc dòng Epic (cột F-ID rỗng) → sửa trước khi chạy thật.
- Script `setup-github-project-board.py`: Project #5 "Product A — Backlog LAB-5", liên kết repo; Status 6 trạng thái; trường SP, giờ ước lượng, giờ thực tế, Cấp, Epic, Phase, Người làm, Ràng buộc, Ưu tiên, Sprint (S3–S11, S4 = 3 tuần). Thêm 280 mục, ghi 2.077 giá trị (gộp 25 thao tác / lần gọi). GitHub trả nhiều lỗi 502/504 → cơ chế thử lại xử lý hết.
- Kiểm sau khi chạy (đọc lại từ Project, không tin log): 280 mục (12/46/222), tổng 575 SP / 1.442h khớp CSV, phân bố ràng buộc / người làm / phase khớp.
- Giới hạn: API GitHub không cho tạo view → người tạo Board/Table view bằng tay.

## 2026-11-28 · Bước 6 — Sprint giả lập S3

- AI chọn 27 task / 66 SP theo năng lực từng người (E-00 nền, screen spec / API cho S4, thiết kế tiền thưởng). Phát hiện: QA chỉ có 14h việc / 48h năng lực → backlog thiếu task thiết kế test.
- AI dựng kịch bản 10 ngày dựa trên điểm mở **có thật** (QA-032 chưa trả lời, mục cần xác nhận 2 của PA_PROTOTYPE_GAP, cổng review trong DoD) thay vì sự cố bịa. Ghi rõ "giả lập" ở kế hoạch, comment, báo cáo.
- Script `analyze-sprint-simulation.py` (burndown SVG — không có matplotlib nên vẽ tay; facts; trạng thái cuối) và `apply-sprint-simulation-to-github.py` (Sprint, Status, giờ thực tế, 14 comment sự kiện, đóng 16 issue Done).
- AI nói nhầm "30 task" khi lập kế hoạch, thực tế 27 → sửa ghi chú.
- Kiểm lại từ GitHub sau khi gặp 502: 27 mục S3, 66 SP, 137h thực tế, trạng thái khớp từng task, không comment trùng.
- Kết quả: hoàn thành 39/66 SP (59%), mang sang 27 SP; task xong vượt giờ ×1,13; 16 SP thiết kế tiền thưởng chưa xong.

## 2026-11-28 · Bước 7 — Báo cáo tiến độ + quyết định release

- Quy trình (P2-11/P2-13): một agent riêng (không có bối cảnh hội thoại) soạn bản nháp tiếng Nhật gửi khách từ dữ liệu board → PM đối chiếu từng con số và từng khẳng định với GitHub → PM ra quyết định release.
- Kết quả đối chiếu (`reports/sprint-s3-report-verification.md`): agent không bịa số, nhưng **6 chỗ sai / tô hồng**: (V-1) "CI 正常稼働 / CI 成功" trong khi repo có 0 workflow, 0 lần chạy; (V-2) "レビュー承認済み" trong khi 0 PR; (V-3) "không có lỗi" trong khi chưa từng ghi lỗi; (V-4) chỉ nói "phần S3 phụ trách còn SCR-022", che việc M-03 trượt (6 task FG-03/04 chưa từng lập lịch), đánh ảnh hưởng "thấp"; (V-5) "chênh tối đa 22 SP" — thực tế 27; (V-6) "nền chung xong đúng hạn" mâu thuẫn bảng của chính nó.
- V-4 cũng lộ lỗi của PM (AI) ở bước 6: chọn task S3 theo năng lực người, không đối chiếu mốc M-03.
- Quyết định release: AI đề xuất No-go kèm lý do; **người chọn No-go**. Bản cuối ghi người quyết, lý do, 3 điều kiện xét lại, biện pháp chống tái diễn (branch protection).
- Tự kiểm bản cuối: phát hiện câu "7 screen spec FG-03/04" sai (thực tế 6 screen spec FG-02〜04 + 1 API) → sửa.
- Kết quả: `reports/sprint-s3-progress-report-ja.md` (gửi khách), `reports/sprint-s3-progress-report-vi.md` (nội bộ), giữ bản nháp `.draft.md` làm bằng chứng.

## 2026-11-29 · Kiểm yêu cầu lần 2 + Bước 8

- Người hỏi cách lọc S3 → nguyên nhân: lọc ở trang Issues của repo hoặc dùng `@current` (S3 nằm trong tương lai). Phát hiện view "Ràng buộc đặc thù" lọc bằng chữ thay vì trường.
- Kiểm yêu cầu lần 2 lộ 2 chỗ lệch dữ liệu: task-list.md ghi "Not started" cho 16 task Done trên GitHub; 11 task chưa xong vẫn ở S3 trong khi báo cáo nói đã chuyển S4. Script `close-sprint-s3-and-sync-task-list.py`: chuyển 11 task + 6 task M-03 sang S4 (17 task / 35 SP), comment lý do, đồng bộ task-list (trạng thái, ngày, giờ thực tế).
- Bước 8: viết `README.md` (link, ánh xạ yêu cầu → nơi đáp ứng, cấu trúc kế thừa / mới, Product B không áp dụng, ghi chú giả lập, cách tái tạo) và `AI-report.md` (từ nhật ký này).
- Người yêu cầu **giữ 11 task chậm ở Sprint S3** (không chuyển S4) để người review thấy bằng chứng trễ trên board. AI đề xuất và giữ 6 task M-03 ở S4 (chúng không thuộc cam kết S3 — đưa vào S3 sẽ làm cam kết trên board lệch báo cáo). Sửa script để chạy lại ra đúng kết quả này, **sửa tại chỗ** 11 comment "chuyển sang S4" đã đăng (không đăng thêm), đổi ghi chú task-list thành "S3 (chưa xong, xử lý tiếp ở S4)". Kiểm: S3 = 27 task / 66 SP (16 Done, 11 chưa xong), S4 = 6 task / 8 SP, mỗi issue đúng 1 comment đóng sprint, task-list không còn "S3 → S4".

## 2026-11-29 · Yêu cầu nộp bắt buộc (6 file ở gốc repo, SWP, public)

- Người chốt: dùng luôn repo `product-a-prototype` (ban đầu dời README app sang `docs/`; sau đó người chốt giữ README app ở gốc, bài nộp LAB-5 đặt tên `README_LAB5.md`); chấm SWP cho cả 222 task; bản LAB-4 gốc nộp 16/11/2026; mã học viên = `tuanvh-0174`.
- `tkm:sun-estimate`: đọc read-only qua cổng chính sách, 280 mục → 222 task + 58 mục cha, 5 lô. **5 worker `sun-estimate-worker` báo BLOCKED** (không có công cụ đọc file) → dùng agent thường chỉ Read 2 file + Write 1 file; bỏ mục "Ước lượng" cũ khỏi nội dung issue để không neo điểm. Kiểm: 222/222, số học khớp ma trận, validate exit 0. Người review 5 issue mẫu (2 câu / issue), giữ nguyên cả 5 → accepted. Tổng 889 SWP; 22 độ tin cậy thấp; 0 đề nghị tách. Kiểm sau render: payload, tổng mục cha, không nhúng nội dung issue, không lời gọi mạng.
- Ghi SWP lên Project (script đọc payload trong HTML, đổi tên "Story Points" → "SWP"): lần 1 dừng giữa chừng (845/889) do GitHub lỗi liên tục → chạy lại lô 10 → 0 lệch khi đọc lại.
- Quy giờ: người chọn "ước trực tiếp + rà task lệch" (ngoài 0,5×–2× trung vị 1,67 h/SWP → SWP × 1,67, trần 16h). 20 task ước lại (1.442 → 1.508h); 3 chạm trần; 3 bị giảm 12 → 5h — ghi thành điểm cần xem lại SWP. Cập nhật nội dung 222 issue (SWP + giờ mới).
- **AI tự phát hiện:** kịch bản sprint ghi QA-032 chặn vì "cách áp bậc luỹ tiến hay không" — RFP đã nêu rõ (BR-INC-01 ④); sửa nhật ký sprint, 3 comment issue, báo cáo. Viết cột "Lý do" của issue mẫu như nhận định của người review → viết lại. Sai số "20 SWP" (đúng 19) và "#12" (đúng #11) trong progress-report → sửa.
- Viết 6 file ở gốc repo + `swp-report/` + `lab5-artifacts/`. Không đưa vào repo các file lỗi thời còn số liệu SP (quy ước bước 1, estimation.md cũ, báo cáo khách cũ).
