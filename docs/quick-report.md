# Quick Report — LAB-2 Product A prototype

Bản deploy: https://product-a-prototype-ivory.vercel.app/ · Nhật ký đầy đủ: [`docs/ai-log.md`](ai-log.md) (39 mục) · Phạm vi: [`docs/scope.md`](scope.md)

## 1. Cách làm việc với AI

- Plan 7 phase (P1 khung + đăng nhập → P2 DB/RLS/seed → P3 tài khoản, người tham gia, đa ngôn ngữ, khung giao diện → P4 lô → P5 giao dịch, giao hàng → P6 đối soát, khoá ngày, báo cáo → P7 test, bảo mật, deploy).
- Mỗi phase chạy đủ vòng `tkm:takumi`: implementer viết code → **tester độc lập** kiểm thử trên code cuối → **reviewer** chấm điểm → evidence gate → cập nhật plan/docs → ghi `ai-log.md` → commit, push.
- AI viết phần lớn code. Người làm chốt phạm vi, duyệt các bước không đảo ngược được (khoá ngày, deploy), tự đăng nhập bấm thử ở điểm dừng.

## 2. Skill / công cụ đã dùng

| Việc | Skill / công cụ |
|---|---|
| Chốt cách làm, giao diện | `tkm:brainstorm` |
| Kế hoạch | `tkm:create-plan`, agent `planner`; `tkm:search-docs` (Next.js 16 `proxy.ts`, `@supabase/ssr`) |
| Viết code theo phase | `tkm:takumi` (implementer, `debugger` khi có lỗi) |
| Kiểm thử | agent `tester`: script Python gọi API theo từng vai trò, gọi thẳng PostgREST bằng JWT, probe SQL trong transaction rồi ROLLBACK, Playwright (Chromium headless) bấm thử và chụp màn hình; P7: Vitest + `fetch` vào app thật, không mock |
| Review | agent `reviewer` (chấm điểm, ghi `inspection-verdict.json`) |
| DB | Supabase CLI: `db push` cho migration, `db query --read-only` để kiểm tra |
| Tài liệu | agent `doc-writer`, `delivery-tracker`; `tkm:capture-lessons` cho báo cáo này |

## 3. Chỗ AI sinh sai tiêu biểu (đầy đủ trong `ai-log.md`)

| Phase | AI sinh sai | Phát hiện | Sửa |
|---|---|---|---|
| P2 | Lệnh thu hồi quyền mặc định của hàm không có tác dụng, reviewer vẫn duyệt | Probe trên DB thật: `anon` vẫn gọi được hàm | Migration 0010, check chạy lại ở các phase sau |
| P2→P3 | RLS chỉ lọc theo dòng: vai trò khác đọc được `contact`, `email` qua PostgREST | Gọi thẳng PostgREST bằng JWT từng vai trò | Thu hồi quyền theo cột (0012, 0013) |
| P4 | Lỗi hiện khi rời ô làm form dài ra, nút Lưu bị đẩy xuống → mất cú bấm | Tester bấm thử trên trình duyệt | Dòng thông báo cố định chiều cao trong `FormField` |
| P6 | Thẩm định vẫn ghi được vào lô của ngày đã khoá, làm sai báo cáo ngày đó | Tester độc lập thử trong transaction rollback | Migration 0019: khoá ngày `FOR SHARE`, trả `DAY_LOCKED` |
| P5→P7 | Auth chập chờn bị coi là chưa đăng nhập → 401, người dùng bị đẩy ra | 1/195 lần trượt ngẫu nhiên | Trả 503, giữ phiên |
| P7 | Test "sai vai trò → 403" vẫn xanh khi xoá kiểm tra quyền ở route, vì hàm DB cũng trả 403 | Tester cố ý xoá `requireRole` rồi chạy lại test | Thêm ca body rỗng: thiếu route guard → 422 → test đỏ |
| P7 | Rule ESLint chặn import admin client bỏ lọt `import()` động và `require()` | Tester viết file thử từng kiểu import | Thêm `no-restricted-syntax` |

## 4. Bài học

1. Không tin review phần phân quyền DB chỉ bằng đọc code: phải probe trên DB thật, bằng JWT của từng vai trò.
2. Test chỉ đáng tin khi đã thấy nó đỏ: cố ý làm hỏng đúng quy tắc, đúng test đó phải đỏ (P7 bắt được một test xanh giả theo cách này).
3. Tester phải độc lập với implementer: lỗi P6 (thẩm định ngày đã khoá) và hai lỗi P7 đều do tester thứ hai tìm ra.
4. Với DB dùng chung tới LAB-6: chỉ thử thao tác không đảo ngược (khoá ngày) trong transaction rồi ROLLBACK; bộ test chỉ gửi request bị từ chối trước khi ghi.
5. AI cũng gây sự cố vận hành: một lệnh `pkill` khớp quá rộng đã tắt server dev của người làm. Từ đó chỉ tắt tiến trình theo đúng PID.

## 5. Số giờ thật (gộp theo tuần)

| Tuần | Việc | Giờ |
|---|---|---|
| 2026-11-09 → 11-15 | Chốt phạm vi, plan, P1–P7, deploy | ~17h (ước lượng theo lịch sử commit, gồm cả thời gian AI tự chạy; người làm xác nhận lại trước khi nộp) |
| | **Tổng** | **~17h** |
