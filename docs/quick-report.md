# Quick Report — LAB-2 Product A prototype

> **Khung (skeleton), Phase 7.** Nguồn duy nhất là [`docs/ai-log.md`](ai-log.md) — nhật ký ghi ngay khi gặp lỗi ở từng phase. Bản cuối (~1 trang) gom từ đó bằng `/tkm:capture-lessons` sau khi deploy xong; các ô `TODO` dưới đây chờ bước đó.

## 1. Cách làm việc với AI

- Chạy plan **từng phase một**, mỗi phase một phiên mới (`/clear` → `/tkm:takumi plan.md phase N`). Không chạy song song, không `--auto`, để lỗi bắt được đúng ở phase sinh ra nó.
- Mỗi phase dừng ở một điểm kiểm tra: build xanh → tự đăng nhập bằng tài khoản demo → đọc diff phần nhạy cảm (SQL, RLS, route) → review → ghi `ai-log.md` → commit.
- AI viết phần lớn code. Người làm quyết định phạm vi, cách áp DB, và tự kiểm tra trên trình duyệt.

## 2. Skill / công cụ đã dùng

| Bước | Skill / công cụ | Dùng vào việc gì |
|---|---|---|
| Chốt cách làm | `tkm:brainstorm` | So sánh chạy từng phase / song song / `--auto`, chọn từng phase có điểm dừng |
| Lập kế hoạch | agent `planner` | Plan 7 phase, file thuộc phase nào, rủi ro từng phase |
| Viết code | `tkm:takumi` | Vòng implement → test → review → ghi tài liệu → commit cho mỗi phase |
| Tra tài liệu | `tkm:search-docs` | Next.js 16 `proxy.ts`, `@supabase/ssr` trước khi code P1 |
| Kiểm tra | agent `tester`, agent `reviewer`, Playwright | Gọi API theo vai trò, probe SQL trong transaction rồi ROLLBACK, bấm thử trên trình duyệt, review chấm điểm |
| Test tự động (P7) | Vitest + `fetch` | `npm run test:api`: 15 ca API chạy với app thật, không mock; tạm làm hỏng một quy tắc → test đỏ |
| DB | Supabase CLI (`npx supabase`) | `db push --remote` cho migration, `db query --remote` cho seed và kiểm tra |
| Ghi bài học | `tkm:capture-lessons` | Gom `ai-log.md` thành báo cáo này |

TODO (`capture-lessons`): bổ sung công cụ của P3–P7 từ mục "Skill / công cụ đã dùng" trong `ai-log.md`.

## 3. Chỗ AI sinh sai và cách phát hiện

Chọn 5–7 lỗi tiêu biểu nhất từ bảng "Chỗ AI sinh sai" của `ai-log.md` (đầy đủ ở đó). Gợi ý đã có:

| Phase | AI sinh sai | Phát hiện | Sửa |
|---|---|---|---|
| P2 | Lệnh thu hồi quyền mặc định của hàm **không có tác dụng**, reviewer vẫn duyệt | Chỉ probe trên DB thật mới bắt được: `anon` vẫn gọi được hàm mới | Migration 0010; check C10 chạy lại các phase sau |
| P2→P3 | RLS chỉ lọc theo dòng: vai trò khác đọc được `contact`, `email` qua PostgREST | Gọi thẳng PostgREST bằng JWT từng vai trò | Thu hồi theo cột (0012, 0013) |
| P5→P7 | Supabase Auth chập chờn bị coi là chưa đăng nhập → 401, người dùng bị đẩy ra trang đăng nhập | Tester thấy 1/195 lần trượt ngẫu nhiên | P7: trả 503, giữ phiên |
| P6 | Thẩm định vẫn ghi được vào ngày đã khoá | Tester độc lập thử trong transaction rollback | Migration 0019 |
| TODO | Lỗi của P7 (từ `ai-log.md`) | | |

## 4. Bài học

TODO (`capture-lessons`). Ứng viên đã thấy rõ:
1. Đừng tin review phần phân quyền DB chỉ bằng đọc code — phải probe trên DB thật.
2. "Đã đăng nhập" khác "có quyền": vai trò có thể bị 停止.
3. Kiểm tra lệnh theo đúng phiên bản công cụ đang cài trước khi viết vào plan.
4. Test chỉ đáng tin khi đã thấy nó đỏ: P7 tạm đổi một quy tắc và chỉ đúng ca đó đỏ.

## 5. Số giờ thật (gộp theo tuần)

| Tuần | Việc | Giờ |
|---|---|---|
| 2026-11-09 → 11-15 | Chốt phạm vi, plan, P1–P7 | TODO (lấy từ `ai-log.md` mục "Giờ thật") |
| | **Tổng** | TODO |
