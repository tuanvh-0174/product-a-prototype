# Product A — Hệ thống hỗ trợ nghiệp vụ chợ đầu mối thủy sản (株式会社 桜水産市場)

| | |
|---|---|
| Tên dự án | Product A — sàn đấu giá thủy sản (prototype LAB-2 → backlog LAB-5) |
| Mã học viên | tuanvh-0174 |
| Đề | **Product A** (LAB-5: break task, GitHub Project, báo cáo tiến độ) |

## Tổng quan

- **Backlog break từ bản LAB-4 nộp ngày 16/11/2026** (bộ spec `lab4/specs`: 12 screen spec, API / DB design, 22 đặc tả xử lý, ADR-0001…0013, `PA_PROTOTYPE_GAP`, ma trận truy vết).
- **PREMISE.md có thay đổi** so với LAB-4: 6 thay đổi spec (P-01…P-06), 7 giả định bổ sung (A-01…A-07), 4 hướng đã chốt (H-01…H-04).
- **12 epic** → 46 story → 222 task (sub-issue), tổng **889 SWP** đã review / **1.508 giờ**.
- **Sprint giả lập đã chạy: Iteration S3** (07/12 – 18/12/2026): cam kết 107 SWP, xong 67 SWP, quyết định release STG **No-go**. Số chính thức ở `progress-report.md`; kèm 2 báo cáo viết trước khi chấm SWP (bản gửi khách tiếng Nhật, bản nội bộ tiếng Việt) giữ làm bằng chứng.
- Product B (giới hạn giờ lái xe tải 2024): không áp dụng.

## Link

| | |
|---|---|
| Repo | https://github.com/tuanvh-0174/product-a-prototype |
| GitHub Project | https://github.com/users/tuanvh-0174/projects/5 — view *Backlog*, *Board Sprint*, *Ràng buộc đặc thù*; lọc sprint bằng `sprint:S3` |
| Báo cáo HTML của skill chấm SWP | [`swp-report/sun-estimate-github-project5-20261129.html`](swp-report/sun-estimate-github-project5-20261129.html) |
| Báo cáo tiến độ S3 (chính thức, theo SWP) | [`progress-report.md`](progress-report.md) |
| Báo cáo S3 gửi khách — tiếng Nhật (bản lưu lịch sử, trước khi chấm SWP) | [`sprint-s3-progress-report-ja.md`](sprint-s3-progress-report-ja.md) |
| Báo cáo S3 nội bộ — tiếng Việt (bản lưu lịch sử, trước khi chấm SWP) | [`sprint-s3-progress-report-vi.md`](sprint-s3-progress-report-vi.md) |
| Kiểm tra truy cập | <!-- ACCESS-CHECK --> |

## Cấu trúc repo

| File / thư mục | Nội dung |
|---|---|
| `README_LAB5.md` | Tệp này — tổng quan bài nộp LAB-5 |
| `README.md` | README của app prototype LAB-2 (chạy local, tài khoản demo, kiểm thử) |
| `PREMISE.md` | Backlog khác bản LAB-4 ở đâu: spec thêm / sửa, giả định, hướng đã chốt |
| `task-breakdown.md` | Nguyên tắc chia task, spec → issue, hạng mục ràng buộc đặc thù, chỗ hở của spec LAB-4 |
| `estimate.md` | SWP (issue mẫu skill chọn, người chốt), cách quy ra giờ, tổng theo epic, so với LAB-1 |
| `progress-report.md` | Báo cáo Iteration S3: trạng thái, burndown, rủi ro trễ, quyết định release |
| `AI-report.md` | Skill / prompt đã dùng, cách review output AI, điểm đặc biệt |
| `sprint-s3-progress-report-ja.md` | Báo cáo sprint S3 gửi khách (tiếng Nhật), bản PM đã duyệt — **bản lưu lịch sử** trước khi chấm SWP (Story Point, ghi "mang sang S4"); số chính thức ở `progress-report.md` |
| `sprint-s3-progress-report-vi.md` | Báo cáo sprint S3 nội bộ (tiếng Việt) — **bản lưu lịch sử** trước khi chấm SWP, như trên |
| `swp-report/` | Báo cáo HTML của `tkm:sun-estimate` (tự chứa, mở offline) |
| `lab5-artifacts/backlog/` | Nguồn dữ liệu backlog: `task-breakdown-draft.csv` (222 task: WBS, căn cứ LAB-4, SWP, giờ, giờ ban đầu), tên story, AC của 3 story chi tiết, ánh xạ task ↔ issue, ánh xạ task LAB-1 → LAB-5, quy tắc giờ |
| `lab5-artifacts/sprint/` | Nhật ký sprint S3 giả lập, trạng thái cuối, số liệu sinh tự động, burndown SVG (theo SWP; bản theo SP cũ `s3-burndown-sp-before-swp.svg` cho 2 báo cáo lưu lịch sử) |
| `lab5-artifacts/scripts/` | Script tạo issue / sub-issue / Project, ghi SWP, quy giờ, giả lập sprint, xuất HTML (chạy từ repo làm bài gốc, đường dẫn `lab5/...`) |
| `lab5-artifacts/reports/` | Bản nháp báo cáo do AI soạn và biên bản người đối chiếu (bằng chứng P2-11; số liệu theo Story Point, trước khi chấm SWP) |
| `lab5-artifacts/ai-log.md` | Nhật ký dùng AI theo từng bước |
| `app/` | Next.js App Router: các màn hình và API route của prototype LAB-2 |
| `components/`, `components.json` | Thành phần giao diện dùng chung (shadcn/ui) và cấu hình |
| `hooks/`, `lib/` | Hook React; thư viện dùng chung (Supabase client, quy tắc nghiệp vụ, dữ liệu mock) |
| `supabase/` | Migration Postgres (bảng, RPC, RLS) và seed |
| `scripts/` | Script vận hành prototype (tạo tài khoản demo…) |
| `tests/`, `vitest.config.mts` | Test và cấu hình Vitest |
| `docs/` | Tài liệu prototype LAB-2 (phạm vi, quick report) |
| `AGENTS.md` | Hướng dẫn cho agent khi làm việc trên mã nguồn |
| `package.json`, `package-lock.json` | Phụ thuộc Node.js |
| `next.config.ts`, `proxy.ts`, `tsconfig.json`, `eslint.config.mjs` | Cấu hình Next.js, proxy xác thực, TypeScript, ESLint |
| `.env.example`, `.gitignore` | Mẫu biến môi trường (không chứa giá trị), danh sách bỏ qua của git |

## Spec → epic

| Spec (mã / file LAB-4, hoặc dòng PREMISE) | Epic trên Project | Ghi chú |
|---|---|---|
| `_common/PA_SYSTEM_DESIGN.md`, ADR-0001/0002, `DB_COMMON_DB`, gap G-16 / G-17 / G-48 / G-49 · PREMISE P-04, P-05, H-01, H-02 | #225 — E-00 Nền chung | Ràng buộc **khoá ngày** (ngày nghiệp vụ 02:00 JST, khoá theo thứ tự) |
| `account-access/` (PA_ACCOUNT_DETAIL_SPEC, API-ACC, DB_ACC), `DB_MASTER_DB`, G-12…G-15, G-19, G-54 | #230 — E-01 Xác thực, tài khoản, danh mục nền | |
| `participant-eligibility/` (PA_PARTICIPANT_PROFILE_SPEC, API-PAR, DB_PAR, PAR_*_TECH), BR-ELIG, G-01…G-11 | #234 — E-02 Quản lý người tham gia | Ràng buộc **tư cách 許可 / 承認 / 登録** |
| `lot-intake-appraisal/` (LOT SPEC ×2, API-LOT, DB_LOT, LOT_*_TECH), G-21, G-24…G-28 | #238 — E-03 Quản lý lô | |
| `trade-execution/` (AITAI / SERI SPEC, API-TRD, DB_TRD, TRD_*_TECH), G-29…G-35 | #243 — E-04 Giao dịch (thoả thuận, đấu giá) | |
| `daily-closing/`, `post-confirmation-correction/` (SPEC ×4, API-CLS / COR, DB_CLS / COR, TECH ×6), G-18, G-20, G-22, G-23, G-34 · PREMISE P-02, P-03 (F-019) | #248 — E-05 Đối soát, khoá ngày, điều chỉnh | Ràng buộc khoá ngày; sự kiện tính lại tiền thưởng từ duyệt điều chỉnh (#109) |
| `delivery-tracking/` (DELIVERY_DETAIL SPEC, API-DLV, DB_DLV, DLV_*_TECH), G-36…G-41 | #254 — E-06 Giao hàng | |
| `rule-version-management/` (SPEC ×2, API-RUL, DB_RUL, RUL_*_TECH), BR-RULE, BR-INC-01…04, G-42…G-45 · PREMISE P-01, P-06, A-01, H-03 | #260 — E-07 Quy định và tiền thưởng trả đủ đúng hạn | Ràng buộc đặc thù của đề: **完納奨励金** tách 3 story / 22 task + thanh toán; **phiên bản quy định** |
| BR-NOTIFY-01, F-028 / F-029, G-52 · PREMISE P-02, P-03 | #267 — E-08 Thông báo | |
| ADR-0009, ADR-0012, CLS_RUN_POST_LOCK_BATCH_TECH, F-030…F-033, G-23, G-46, G-47 · PREMISE A-05 | #270 — E-09 Báo cáo và xuất dữ liệu | Thuế suất theo phiên bản quy định tại ngày nghiệp vụ |
| BR-AUD, F-034…F-037, G-48, G-50, G-51 · PREMISE P-02, P-03 | #275 — E-10 Kiểm toán và bằng chứng | |
| ADR-0008, F-038, F-039, G-53 · PREMISE A-02, A-03 | #280 — E-11 Ghi tạm khi mất mạng, chuyển đổi dữ liệu | Chỉ thiết kế + khung, chờ QA-005 / QA-021 |
