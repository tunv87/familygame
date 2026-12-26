## Thay đổi gì

## Kiểm tra giao diện (nếu đụng màn hình)

- [ ] Bố cục nằm trong class CSS, không dùng `style={{ display / flex / grid / position }}`
      (ESLint sẽ báo lỗi) — để `src/styles/desktop.css` ghi đè được.
- [ ] Sửa một chế độ thì đã kiểm tra các chế độ còn lại của cùng game: một mình, hai người
      một máy, phòng online (kể cả phòng chờ và người xem).
- [ ] Đã xem ảnh ở 3 khổ: điện thoại (D2), máy tính bảng (D6/D11), máy tính (D8/D9).
- [ ] Màn hình mới → thêm vào danh sách trong `e2e/qa/layout.spec.ts` ([UI-16], [UI-17]).
- [ ] Đổi `database.rules.json` → nhắc chủ dán vào Firebase Console.
