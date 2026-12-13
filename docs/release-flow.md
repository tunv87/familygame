# Nhánh main và production

| Nhánh        | Là gì                                  | Lên đâu                                                                                  |
| ------------ | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| `main`       | Làm việc hằng ngày, mọi PR gộp vào đây | **Bản thử** (Firebase Hosting, kênh `staging`; link ở trang tóm tắt của lần chạy Deploy) |
| `production` | Bản người chơi đang dùng               | **Web thật** trochoigiadinh.com, rồi Post-deploy QA                                      |

## Phát hành thường (mặc định)

1. Thử trên bản thử.
2. Actions → **Lên production** → Run workflow (nhánh `main`). Workflow mở PR `release/<ngày>` → `production`
   có file giống hệt `main` và chạy CI cho nó.
3. Gộp PR khi mọi check xanh → Deploy lên web thật.

Tính năng chưa xong: ẩn bằng `config/games` (docs/admin-bat-tat-game.md) để `main` lúc nào cũng lên được.

## Sửa gấp một lỗi (hotfix)

Sửa trên `main` trước, rồi chỉ chép commit đó:

```bash
git fetch origin production main
git checkout -B release/hotfix-<tên> origin/production
git cherry-pick -x <sha trên main>
git push -u origin release/hotfix-<tên>
# PR release/hotfix-<tên> → production; gộp khi check xanh
```

## Lưu ý

- Database: bản thử dùng database trong biến repo `STAGING_DATABASE_URL` (nếu có), không thì dùng
  chung database thật (khi đó lượt chơi trên bản thử cũng được đếm). Rules phải dán vào **cả hai**
  database. Rules chung cho web thật và app cũ trên điện thoại: chỉ thêm, không làm hỏng bản cũ.
- App mobile: chạy "Mobile release" với nhánh `production`, hoặc gắn tag `v*` lên commit của production.
- Quay lui: `git revert` qua PR vào production. Không force-push production.
