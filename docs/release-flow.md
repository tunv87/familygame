# Nhánh main và production

- `main`: làm việc hằng ngày, mọi PR gộp vào đây. **Không** lên web.
- `production`: bản người chơi đang dùng. Mỗi lần nhánh này đổi → Deploy lên trochoigiadinh.com,
  rồi Post-deploy QA.

## Phát hành thường (mặc định)

1. Actions → **Lên production** → Run workflow (nhánh `main`). Workflow mở PR `release/<ngày>` → `production`
   có file giống hệt `main` và chạy CI cho nó.
2. Gộp PR khi mọi check xanh → Deploy lên web thật.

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

- Rules database dùng chung cho web thật và app cũ trên điện thoại: chỉ thêm, không làm hỏng bản
  cũ. Dán rules mới vào Firebase Console khi bản cần nó lên production.
- App mobile: chạy "Mobile release" với nhánh `production`, hoặc gắn tag `v*` lên commit của production.
- Quay lui: `git revert` qua PR vào production. Không force-push production.
