# Nhật ký làm việc với AI — LAB-2

## Giờ thật (gộp theo tuần)
| Tuần | Việc | Giờ |
|---|---|---|
| 2026-11-09 → 11-15 | Chốt phạm vi, plan, P1 (khung + đăng nhập), P2 (DB, RLS, seed) | ~5h |

## Skill / công cụ đã dùng
- `tkm:takumi` chạy từng phase có điểm dừng; `tkm:search-docs` tra Next.js `proxy.ts` và `@supabase/ssr` trước khi code Phase 1.
- Agent `tester` (gọi API bằng curl), agent `reviewer` (review code), `npm run build`.
- P2: agent `tester` probe trực tiếp trên DB đang chạy (`supabase/checks/phase-02-checks.sql`, C1–C10, chạy trong một transaction rồi ROLLBACK), `supabase db query --remote`.

## Chỗ AI sinh sai
| # | Phase | AI sinh gì | Phát hiện bằng cách nào | Sửa thế nào | Commit |
|---|---|---|---|---|---|
| 1 | P1 | `create-next-app` mặc định bật `cacheComponents: true`, AI implementer giữ nguyên; các phase sau sẽ bị ép ràng buộc Suspense / dynamic | Review ở bước forge (orchestrator đọc `next.config.ts`) | Tắt `cacheComponents` | b5204db |
| 2 | P1 | Validate đăng nhập trả thông báo mặc định tiếng Anh của zod ("Invalid input: expected string, received undefined") | Tester gọi curl với body `{}` | Thông báo tiếng Việt theo từng ô; body không phải object thì trả thông báo chung | 0d76307 |
| 3 | P1 | Logout "fail open": Supabase lỗi mạng thì cookie phiên vẫn còn, người dùng tưởng đã đăng xuất | Reviewer | Vẫn xoá cookie `sb-*` khi `signOut` lỗi | 0d76307 |
| 4 | P1 | Một loạt lỗi nhỏ ở lớp API/bảo mật: login công khai không giới hạn độ dài input; `map-db-error` thiếu 40001/40P01...; redirect dựng từ `request.url`; thiếu security headers; lỗi cấu hình làm lộ tên backend | Reviewer chấm 8/10 (approve-with-fixes); sửa xong review lại 9/10 SEALED | Thêm giới hạn độ dài; bổ sung SQLSTATE; dựng redirect từ `nextUrl` đã clone; thêm security headers trong `next.config.ts`; thông báo cấu hình chung chung | 0d76307 |
| 6 | P2 | Policy SELECT đầu tiên của `profiles` dùng `(true)`: phiên mà mọi vai trò đều 停止 vẫn đọc được email của tất cả người dùng | Reviewer; probe trực tiếp trên DB chứng minh trước khi sửa (thấy 8 dòng) và sau khi sửa (0 dòng) | Migration 0009: bỏ policy cũ, policy mới yêu cầu `has_role()` với ít nhất một vai trò 付与 | c12d18a |
| 7 | P2 | Muốn thu hồi EXECUTE mặc định của hàm mới nên viết `alter default privileges … in schema public revoke execute …`: không có tác dụng, vì EXECUTE cho PUBLIC là mặc định toàn cục, default privileges theo schema chỉ cộng thêm được, không bớt được. Reviewer duyệt luôn lần đầu | Tester probe trực tiếp: hàm mới tạo vẫn gọi được bởi `anon` và `authenticated`; check C10 đỏ trước, xanh sau | Migration 0010: `alter default privileges for role postgres revoke execute on functions from public` (không có `in schema`) | c12d18a |
| 8 | P2 | Logic xoá cookie `sb-*` bị chép ở cả route login và logout | Reviewer | Tách thành `lib/supabase/clear-supabase-cookies.ts`, hai route dùng chung | c12d18a |
| 9 | P2 | Plan giả định lệnh Supabase CLI kiểu cũ: `db push` mặc định đẩy vào DB local (cần `--remote`), `db execute` không tồn tại ở v3.1 | Implementer chạy `--help` kiểm tra trước khi dùng; seed chạy bằng `db query --remote -f` | `db:push` = `npx supabase db push --remote`; seed dùng `db query --remote -f` | c12d18a |

Ghi chú P2: người dùng tự đăng nhập bằng trình duyệt cả 8 tài khoản demo (role001–005, 007–009, đều vào được), và thử tài khoản không có vai trò 付与 để xem phản hồi 403 `NO_ACTIVE_ROLE` (BR-001).

## Chỗ AI làm đúng điều plan đã cảnh báo
| # | Phase | Điều plan cảnh báo | AI làm gì | Kiểm chứng |
|---|---|---|---|---|
| 5 | P1 | Next 16 đổi `middleware.ts` thành `proxy.ts`; `getSession()` không an toàn ở server; `@supabase/auth-helpers-nextjs` đã cũ | Dùng `proxy.ts`, dùng `getUser()`, không cài auth-helpers | Đối chiếu tài liệu nextjs.org và kết quả `npm run build` |
