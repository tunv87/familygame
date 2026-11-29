# Chuyển web sang Cloudflare Pages và để repo ở chế độ Private

GitHub Pages miễn phí chỉ chạy với repo công khai. Cloudflare Pages miễn phí với repo private,
và tên miền `trochoigiadinh.com` đã nằm ở Cloudflare.

Workflow **Deploy** (`.github/workflows/deploy.yml`) build một lần rồi đăng lên:

- Cloudflare Pages, project `trochoigiadinh`, khi biến repo `HOSTING` = `cloudflare`;
- GitHub Pages như trước, khi chưa đặt biến này.

## 1. Tạo API token ở Cloudflare (chủ dự án)

1. Cloudflare → avatar góc phải → **My Profile** → **API Tokens** → **Create Token** → **Create Custom Token**.
2. Tên: `familygame-deploy`. Permissions: **Account** → **Cloudflare Pages** → **Edit**.
   Account Resources: tài khoản của bạn. Bấm **Continue to summary** → **Create Token**, rồi copy token (chỉ hiện một lần).
3. Lấy **Account ID**: trang **Account home**, mục bên phải (hoặc **Workers & Pages** → cột phải).

## 2. Thêm vào GitHub (Settings → Secrets and variables → Actions)

- Tab **Secrets** → New repository secret:
  - `CLOUDFLARE_API_TOKEN` = token ở bước 1
  - `CLOUDFLARE_ACCOUNT_ID` = Account ID
- Tab **Variables** → New repository variable: `HOSTING` = `cloudflare`

## 3. Deploy lần đầu

Gộp một PR vào `main` (hoặc Actions → **Deploy** → Run workflow). Project `trochoigiadinh` được tạo
tự động; web chạy ở `https://trochoigiadinh.pages.dev`.

## 4. Gắn tên miền

Cloudflare → **Workers & Pages** → `trochoigiadinh` → **Custom domains** → **Set up a custom domain**:
thêm `trochoigiadinh.com`, rồi thêm `www.trochoigiadinh.com`. Cloudflare tự tạo bản ghi DNS và
chứng chỉ HTTPS (vài phút). Không cần các bản ghi A trỏ về GitHub.

## 5. Firebase

- Google Cloud Console → Credentials → Browser key → Websites: thêm `https://trochoigiadinh.com/*`
  và `https://www.trochoigiadinh.com/*`.
- Firebase → Authentication → Settings → Authorized domains: thêm `trochoigiadinh.com`.

## 6. Chuyển repo sang Private

Khi `https://trochoigiadinh.com` đã chạy và Post-deploy QA báo 15/15: GitHub → repo → **Settings** →
**General** → Danger Zone → **Change repository visibility** → **Private**.

- Trang cũ `tunv87.github.io/familygame` sẽ ngừng hoạt động (GitHub Pages không chạy với repo
  private ở gói miễn phí). Người chơi cũ cần dùng link mới.
- GitHub Actions với repo private có 2.000 phút/tháng miễn phí; máy macOS (build iOS) tính gấp 10.
  Xem mức dùng ở Settings → Billing.
