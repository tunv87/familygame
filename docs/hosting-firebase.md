# Chuyển web sang Firebase Hosting và để repo ở chế độ Private

GitHub Pages miễn phí chỉ chạy với repo công khai. Firebase Hosting (gói Spark miễn phí: 10 GB lưu
trữ, 360 MB truyền tải/ngày) chạy được với repo private, nằm ngay trong project `vb1-familygame`
cùng database. Tên miền `trochoigiadinh.com` vẫn quản lý DNS ở Cloudflare.

Workflow **Deploy** (`.github/workflows/deploy.yml`) build một lần rồi đăng lên:

- Firebase Hosting, project `vb1-familygame`, khi biến repo `HOSTING` = `firebase`
  (chỉ đăng web, không đụng tới luật database);
- GitHub Pages như trước, khi chưa đặt biến này.

Header (cache, nosniff) khai báo ở mục `hosting` của `firebase.json`.

## 1. Tạo service account để GitHub được phép deploy (chủ dự án)

1. Google Cloud Console, chọn project **vb1-familygame** → **IAM & Admin** → **Service Accounts**
   → **Create service account**. Tên: `github-deploy`.
2. Cấp 2 vai trò: **Firebase Hosting Admin** và **API Keys Viewer** → **Done**.
3. Mở service account vừa tạo → tab **Keys** → **Add key** → **Create new key** → **JSON**.
   Tệp JSON tải về máy; không gửi vào chat.

## 2. Thêm vào GitHub (Settings → Secrets and variables → Actions)

- Tab **Secrets** → New repository secret: `FIREBASE_SERVICE_ACCOUNT` = toàn bộ nội dung tệp JSON.
- Tab **Variables** → New repository variable: `HOSTING` = `firebase`.

Sau đó có thể xoá tệp JSON khỏi máy.

## 3. Deploy lần đầu

Gộp một PR vào `main` (hoặc Actions → **Deploy** → Run workflow). Web chạy ở
`https://vb1-familygame.web.app`.

## 4. Gắn tên miền

1. Firebase Console → **Hosting** → **Add custom domain** → `trochoigiadinh.com`
   (đánh dấu chuyển hướng `www.trochoigiadinh.com` về tên miền chính nếu được hỏi, hoặc thêm `www` sau).
2. Firebase hiện các bản ghi DNS (TXT và A). Vào Cloudflare → **DNS** → **Records**, thêm đúng các
   bản ghi đó, **Proxy status = DNS only (mây xám)**. Xoá các bản ghi A/CNAME cũ trùng tên nếu có.
3. Chờ Firebase xác minh và cấp HTTPS (vài phút tới vài giờ).

## 5. Firebase API key và đăng nhập

- Google Cloud Console → Credentials → Browser key → Websites: thêm `https://trochoigiadinh.com/*`,
  `https://www.trochoigiadinh.com/*` và `https://vb1-familygame.web.app/*`.
- Firebase → Authentication → Settings → Authorized domains: thêm `trochoigiadinh.com`
  (`vb1-familygame.web.app` có sẵn).

## 6. Chuyển repo sang Private

Khi `https://trochoigiadinh.com` đã chạy và Post-deploy QA báo 15/15: GitHub → repo → **Settings** →
**General** → Danger Zone → **Change repository visibility** → **Private**.

- Trang cũ `tunv87.github.io/familygame` sẽ ngừng hoạt động. Người chơi cũ cần dùng link mới.
- GitHub Actions với repo private có 2.000 phút/tháng miễn phí; máy macOS (build iOS) tính gấp 10.

## Khi đông người chơi

Gói Spark giới hạn 360 MB truyền tải/ngày (khoảng vài nghìn lượt mở web mới mỗi ngày, vì service
worker giữ bản đã tải) và database 100 kết nối đồng thời. Khi gần chạm ngưỡng (Firebase Console →
Usage), nâng lên Blaze (trả theo dùng, có đặt cảnh báo ngân sách) hoặc chuyển web sang Cloudflare Pages.
