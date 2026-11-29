# Product A — Prototype sàn đấu giá thủy sản (LAB-2)

> **Bài nộp LAB-5** (break task, GitHub Project, báo cáo tiến độ): xem [`README_LAB5.md`](README_LAB5.md).
>
> | | |
> |---|---|
> | Mã học viên | tuanvh-0174 |
> | Đề | Product A |
> | Repo | https://github.com/tuanvh-0174/product-a-prototype |
> | GitHub Project | https://github.com/users/tuanvh-0174/projects/5 |

Prototype chạy thật cho luồng nghiệp vụ tại chợ: tiếp nhận lô → thẩm định → giao dịch (相対取引 / せり) → giao hàng → đối soát → khoá ngày → báo cáo ngày. Next.js (App Router) gọi Supabase qua API route; phải đăng nhập mới vào được app.

| Mục | Link |
|---|---|
| Bản deploy (Vercel) | https://product-a-prototype-ivory.vercel.app/ |
| Mã nguồn | https://github.com/tuanvh-0174/product-a-prototype |
| Project Supabase | https://supabase.com/dashboard/project/bhlscquygxeyhmwelhbg |
| Phạm vi đã dựng, phần mock | [`docs/scope.md`](docs/scope.md) |
| Quick Report | [`docs/quick-report.md`](docs/quick-report.md) |

> **Supabase free tier tự tạm dừng khi lâu không dùng — nếu lỗi kết nối DB, vào dashboard Supabase bấm Resume project.**

## Tài khoản demo

Một tài khoản cho mỗi vai trò, dùng được tới hết LAB-6. Mật khẩu chung, công khai có chủ đích (yêu cầu của đề) — đừng đổi.

Mật khẩu: `Demo-mw9c8xIpPu4LBFfCjOby`

| Vai trò | Email | Menu thấy được |
|---|---|---|
| ROLE-009 内部監査 (chỉ xem) | `role009@demo.local` | Mọi màn hình nghiệp vụ và Tài khoản, chỉ đọc |
| ROLE-001 受付 (tiếp nhận) | `role001@demo.local` | Lô hàng (tiếp nhận lô) |
| ROLE-002 評価 (thẩm định) | `role002@demo.local` | Lô hàng (ghi thẩm định) |
| ROLE-003 取引 (giao dịch) | `role003@demo.local` | Người tham gia, Sắp hết hạn, Lô hàng, Giao dịch (相対 / せり), Giao hàng (xem) |
| ROLE-004 引渡し (giao hàng) | `role004@demo.local` | Người tham gia, Lô hàng, Giao hàng (ghi từng lần giao) |
| ROLE-005 照合事務局 (đối soát) | `role005@demo.local` | Người tham gia (sửa), Sắp hết hạn, Lô, Giao dịch, Giao hàng, Đối soát, Khoá ngày, Báo cáo ngày, Màn hình Mock |
| ROLE-007 システム管理者 | `role007@demo.local` | Tài khoản (tạo, gán / đình chỉ vai trò) |
| ROLE-008 市場管理者 | `role008@demo.local` | Đối soát, Khoá ngày (xem), Báo cáo ngày |


ROLE-006 (ルール管理者) không có tài khoản: phần quy định / tiền thưởng là mock.

Lưu ý khi thử:
- **Khoá ngày là một chiều**, không mở lại được. Ngày 2026-11-12 đã khoá sẵn. Muốn thử khoá thì dùng 2026-11-13; đừng khoá 2026-11-14 (ngày nghiệp vụ hiện tại), khoá rồi các màn hình ghi sẽ không còn ngày mở.
- Các bản ghi mã `LOT-FIX-*`, `TRD-FIX-*`, `PFIX*` là dữ liệu cho test tự động, đừng dùng khi demo bằng tay.

## Chạy local

Cần Node 22.18 trở lên (script seed chạy thẳng file `.ts`; đã chạy với Node 25).

```bash
npm install
cp .env.example .env.local   # điền giá trị từ Supabase → Project Settings → API (xem chú thích trong file)
npm run dev                  # http://localhost:3000 → trang đăng nhập
```

`.env.local` không bao giờ commit. `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng phía server (tạo tài khoản, script seed), không có tiền tố `NEXT_PUBLIC_`.

## Dựng database (project mới)

Project hiện tại đã có đủ dữ liệu, chỉ làm các bước này khi dựng lại từ đầu.

```bash
npx supabase link --project-ref <project-ref>          # một lần
npm run db:push -- --dry-run && npm run db:push        # migration: bảng, RLS, hàm RPC
npm run seed:users                                     # 8 tài khoản demo (cần SERVICE_ROLE_KEY, DEMO_PASSWORD)
npx supabase db query --remote -f supabase/seed.sql    # dữ liệu mẫu, chạy một lần trên bảng rỗng
```

Không chạy `supabase db reset` trên project đã link. Ghi chú rollback cho migration 0014–0020: [`supabase/ROLLBACK.md`](supabase/ROLLBACK.md).

## Kiểm thử

```bash
npm run build && npx next start -p 3300                # app thật đang chạy (hoặc npm run dev)
TEST_BASE_URL=http://localhost:3300 npm run test:api   # 15 ca API: 401, 403, các quy tắc nghiệp vụ, ngôn ngữ
npm run test:unit                                      # hàm thuần (phân loại lỗi Supabase Auth)
npm run lint
```

- `test:api` gọi API bằng `fetch` tới app đang chạy (không mock Supabase hay cookie), đăng nhập bằng tài khoản demo (`DEMO_PASSWORD` trong `.env.local`). Mọi request đều bị từ chối trước khi ghi, nên chạy lại bao nhiêu lần cũng không đổi dữ liệu. Đặt `TEST_BASE_URL` là URL Vercel để test bản deploy.
- Ca 503 (Supabase Auth không phản hồi) chỉ chạy khi có `TEST_AUTH_DOWN_URL`: một server thứ hai cùng bản build, bị cắt mạng ra ngoài (chi tiết ở đầu file `tests/api/auth-unavailable-returns-503.test.ts`). Chạy:

  ```bash
  NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:9 npx next start -p 3301   # terminal 2: server cắt mạng
  TEST_BASE_URL=http://localhost:3300 TEST_AUTH_DOWN_URL=http://localhost:3301 npx vitest run tests/api/auth-unavailable-returns-503.test.ts
  ```

## Giới hạn đã biết

- Phần mock (gắn nhãn "Mock" trên giao diện): yêu cầu điều chỉnh / phê duyệt, tính 完納奨励金, xuất CSV kế toán, nút In và Xuất CSV ở báo cáo ngày, badge thông báo. Không có MFA, không khoá tài khoản sau 5 lần sai. Chi tiết và "nếu làm thật cần gì": `docs/scope.md`.
- Ngày nghiệp vụ được đổ sẵn (2026-11-12 đã khoá, 2026-11-13 và 2026-11-14 đang mở), không có màn hình mở ngày mới. Kết quả せり phải có giờ nằm trong ngày nghiệp vụ (giờ Nhật).
- Danh sách có giới hạn: lô 100 dòng mới nhất, giao hàng 500 dòng / ngày, giao dịch 50 dòng / trang, ngày nghiệp vụ 90 ngày gần nhất.
- Bản dịch tiếng Anh và tiếng Nhật do AI soạn, các file từ điển còn dòng `// REVIEW` chờ người bản ngữ duyệt. Ngôn ngữ mặc định là tiếng Nhật.
- Khi Supabase Auth tạm thời không phản hồi, API trả 503 (không đẩy người dùng ra trang đăng nhập); tải lại trang sau ít phút.
