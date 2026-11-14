# Nhật ký làm việc với AI — LAB-2

## Giờ thật (gộp theo tuần)
| Tuần | Việc | Giờ |
|---|---|---|

## Skill / công cụ đã dùng
- `tkm:takumi` chạy từng phase có điểm dừng; `tkm:search-docs` tra Next.js `proxy.ts` và `@supabase/ssr` trước khi code Phase 1.
- Agent `tester` (gọi API bằng curl), agent `reviewer` (review code), `npm run build`.

## Chỗ AI sinh sai
| # | Phase | AI sinh gì | Phát hiện bằng cách nào | Sửa thế nào | Commit |
|---|---|---|---|---|---|
| 1 | P1 | `create-next-app` mặc định bật `cacheComponents: true`, AI implementer giữ nguyên; các phase sau sẽ bị ép ràng buộc Suspense / dynamic | Review ở bước forge (orchestrator đọc `next.config.ts`) | Tắt `cacheComponents` | b5204db |
| 2 | P1 | Validate đăng nhập trả thông báo mặc định tiếng Anh của zod ("Invalid input: expected string, received undefined") | Tester gọi curl với body `{}` | Thông báo tiếng Việt theo từng ô; body không phải object thì trả thông báo chung | 0d76307 |
| 3 | P1 | Logout "fail open": Supabase lỗi mạng thì cookie phiên vẫn còn, người dùng tưởng đã đăng xuất | Reviewer | Vẫn xoá cookie `sb-*` khi `signOut` lỗi | 0d76307 |
| 4 | P1 | Một loạt lỗi nhỏ ở lớp API/bảo mật: login công khai không giới hạn độ dài input; `map-db-error` thiếu 40001/40P01...; redirect dựng từ `request.url`; thiếu security headers; lỗi cấu hình làm lộ tên backend | Reviewer chấm 8/10 (approve-with-fixes); sửa xong review lại 9/10 SEALED | Thêm giới hạn độ dài; bổ sung SQLSTATE; dựng redirect từ `nextUrl` đã clone; thêm security headers trong `next.config.ts`; thông báo cấu hình chung chung | 0d76307 |

## Chỗ AI làm đúng điều plan đã cảnh báo
| # | Phase | Điều plan cảnh báo | AI làm gì | Kiểm chứng |
|---|---|---|---|---|
| 5 | P1 | Next 16 đổi `middleware.ts` thành `proxy.ts`; `getSession()` không an toàn ở server; `@supabase/auth-helpers-nextjs` đã cũ | Dùng `proxy.ts`, dùng `getUser()`, không cài auth-helpers | Đối chiếu tài liệu nextjs.org và kết quả `npm run build` |
