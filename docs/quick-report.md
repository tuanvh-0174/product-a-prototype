# Quick Report — LAB-2 Product A prototype

> Bản nháp, cập nhật đến **Phase 2/7** (2026-11-14). Mỗi phase sau bổ sung vào đây từ `docs/ai-log.md`.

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
| Kiểm tra | agent `tester`, agent `reviewer` | Gọi API bằng curl; chạy probe SQL trên DB thật trong transaction rồi ROLLBACK; review code chấm điểm |
| DB | Supabase CLI (`npx supabase`) | `db push --remote` cho migration, `db query --remote -f` cho seed và file kiểm tra C1–C10 |
| Ghi bài học | `tkm:capture-lessons` | Nhật ký kỹ thuật mỗi phase |

## 3. Chỗ AI sinh sai và cách phát hiện

| Phase | AI sinh sai | Phát hiện | Sửa |
|---|---|---|---|
| P1 | Giữ `cacheComponents: true` mặc định của `create-next-app` | Đọc `next.config.ts` khi review | Tắt |
| P1 | Lỗi validate trả câu tiếng Anh mặc định của zod | Tester gọi curl với body rỗng | Thông báo tiếng Việt từng ô |
| P1 | Logout "fail open": Supabase lỗi mạng thì cookie vẫn còn | Reviewer | Luôn xoá cookie `sb-*` |
| P1 | Thiếu giới hạn độ dài input, thiếu security headers, thiếu mã lỗi DB | Reviewer chấm 8/10 | Bổ sung, review lại 9/10 |
| P2 | Policy đọc `profiles` để `(true)`: user bị 停止 hết vai trò vẫn đọc được email mọi người | Reviewer; probe trên DB thật thấy 8 dòng trước khi sửa, 0 dòng sau khi sửa | Migration 0009 |
| P2 | Lệnh thu hồi quyền mặc định của hàm viết theo schema, **không có tác dụng**. Reviewer đã duyệt | Chỉ probe trên DB thật mới bắt được: hàm mới vẫn gọi được bằng `anon` | Migration 0010 (thu hồi toàn cục); thêm check C10 để chạy lại các phase sau |
| P2 | Logic xoá cookie bị chép ở login và logout | Reviewer | Tách helper dùng chung |
| P2 | Plan dùng lệnh Supabase CLI cũ (`db push` mặc định đẩy vào DB local, `db execute` không còn) | Implementer chạy `--help` trước | Thêm `--remote`, dùng `db query` |

AI làm đúng điều plan đã cảnh báo: dùng `proxy.ts` (không phải `middleware.ts`), `getUser()` ở server, không cài `auth-helpers` cũ.

## 4. Bài học

1. **Đừng tin AI review phần phân quyền DB chỉ bằng đọc code.** Lỗi nặng nhất ở P2 đã qua được review, chỉ chạy thử trên DB thật mới bắt được. Giờ mỗi phase có DB đều chạy lại `supabase/checks/phase-02-checks.sql`.
2. **"Đã đăng nhập" khác "có quyền".** Vai trò có thể bị 停止, nên policy nào cũng phải yêu cầu có vai trò 付与.
3. **Kiểm tra lệnh theo đúng phiên bản công cụ đang cài** trước khi viết vào plan.
4. **Tự thử trên trình duyệt vẫn cần.** Đã đăng nhập đủ 8 tài khoản demo và thử một tài khoản không có vai trò (bị 403 đúng như yêu cầu).

## 5. Số giờ thật (gộp theo tuần)

| Tuần | Việc | Giờ |
|---|---|---|
| 2026-11-09 → 11-15 | Chốt phạm vi, plan, P1 (khung + đăng nhập), P2 (DB, RLS, seed) | ~5h |
| | **Tổng** | **~5h** |
