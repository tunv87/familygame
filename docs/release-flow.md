# Nhánh main và production

- `main`: làm việc hằng ngày. Mọi PR gộp vào đây. **Không** tự lên web.
- `production`: bản người chơi đang dùng (trochoigiadinh.com). Chỉ nhánh này deploy
  (`.github/workflows/deploy.yml`). Baseline soft launch: `38f89b7` (PR #45).

## Đưa thay đổi lên production

Chỉ lấy các commit đã chọn (cherry-pick), qua PR để CI chạy trước:

```bash
git fetch origin production main
git checkout -B release/<tên> origin/production
git cherry-pick -x <sha1> <sha2> ...     # sha trên main, theo thứ tự cũ → mới
git push -u origin release/<tên>
# PR: release/<tên> → production; gộp khi mọi check xanh → tự deploy + post-deploy QA
```

- Commit sửa `.github/workflows/*` hoặc `database.rules.json` cần xem kỹ: rules Firebase dùng chung
  cho cả hai bản, nên chỉ đổi rules khi production đã có code tương ứng.
- Sửa gấp (hotfix): sửa trên `main` trước, rồi cherry-pick như trên, để hai nhánh không lệch nhau.
- App mobile: chạy "Mobile release" với nhánh `production`, hoặc gắn tag `v*` lên commit của production.
- Quay lui: `git revert` trên nhánh release rồi PR vào production (không force-push production).
