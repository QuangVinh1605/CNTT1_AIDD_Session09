# Spec: Quản lý thư viện câu lạc bộ Đọc sách — V1

Người duyệt: Vinh Nguyen · Trạng thái: đã duyệt

## User story

Là chị Ngọc (người phụ trách thư viện câu lạc bộ Đọc sách), mình muốn dùng một chương trình dòng lệnh để quản lý sách, mượn trả, theo dõi phiếu quá hạn và tra cứu nhanh sách theo từ khóa không dấu, để thay thế sổ tay và trả lời ngay khi các bạn hỏi sách còn hay hết.

## Các cách đã cân nhắc

- **Phương án 1 (được chọn) — Lệnh `search <từ khóa>` tìm trên tên sách và tác giả, bỏ dấu tiếng Việt, hiện trạng thái `còn`/`hết`:** Gõ một lệnh duy nhất (`node scripts/try.js search mang` hoặc `node scripts/try.js search hung`), hỗ trợ nhiều từ khóa ghép lại, hiển thị `<mã> | <tên> | <tác giả> | còn <còn>/<tổng>` (hoặc `hết (0/<tổng>)` khi hết bản). Đáp ứng đúng yêu cầu gọn, dễ gõ của chị Ngọc.
- **Phương án 2 — Tách hai lệnh `search-title` và `search-author`:** Rõ ý định nhưng chị Ngọc phải nhớ hai lệnh thay vì gõ một chữ là ra cả sách theo chủ đề lẫn theo tác giả.
- **Phương án 3 — Chỉ in `còn` hoặc `hết` mà không kèm số lượng `<còn>/<tổng>`:** Gọn hơn nhưng mất thông tin tổng số bản đang có như lệnh `books`.

## Tiêu chí chấp nhận

### Lệnh chung và hợp đồng 4 lệnh có sẵn

1. Lệnh không tồn tại: chạy `node scripts/try.js delete-all` → có dòng `Cách dùng:` và mã thoát 1.
2. Liệt kê đủ 8 đầu sách theo thứ tự dữ liệu kèm số bản còn: chạy `node scripts/try.js books` → có `S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2`, `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2` và mã thoát 0.
3. Mượn hợp lệ tạo phiếu mới có mã tăng thêm 1 và hạn trả sau 14 ngày (kể cả khi bạn đọc có phiếu hạn đúng hôm nay như BD05 có PM008 hạn 18/12/2026): chạy `node scripts/try.js borrow S03 BD05` → kết quả là `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và mã thoát 0.
4. Mượn thành công ghi lại phiếu vào dữ liệu khiến số bản còn của sách giảm 1: chạy `node scripts/try.js borrow S03 BD05 + books` → kết quả có `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` và mã thoát 0.
5. Mượn sách chuẩn hóa mã chữ thường và khoảng trắng hai đầu, in mã viết hoa: chạy `node scripts/try.js borrow " s03 " " bd05 "` → kết quả là `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và mã thoát 0.
6. Mượn sách thiếu tham số: chạy `node scripts/try.js borrow S01` → kết quả là `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và mã thoát 1.
7. Mượn sách khi không có sách (ưu tiên kiểm tra sách trước bạn đọc; câu lỗi giữ nguyên chữ đã bỏ khoảng trắng hai đầu): chạy `node scripts/try.js borrow " s99 " bd09` → kết quả là `Không có sách s99` và mã thoát 1.
8. Mượn sách khi không có bạn đọc: chạy `node scripts/try.js borrow S01 bd09` → kết quả là `Không có bạn đọc bd09` và mã thoát 1.
9. Mượn sách khi bạn đọc có phiếu quá hạn (ưu tiên kiểm tra quá hạn trước sách hết bản): chạy `node scripts/try.js borrow S02 BD04` → kết quả là `BD04 có sách quá hạn, cần trả trước khi mượn` và mã thoát 1.
10. Mượn sách khi bạn đọc đang giữ 3 cuốn chưa trả (ưu tiên kiểm tra giới hạn 3 cuốn trước sách hết bản): chạy `node scripts/try.js borrow S02 BD03` → kết quả là `BD03 đang mượn 3 cuốn, không mượn thêm được` và mã thoát 1.
11. Mượn sách khi sách đã hết bản: chạy `node scripts/try.js borrow S02 BD05` → kết quả là `Sách S02 đã hết bản` và mã thoát 1.
12. Báo lỗi không làm thay đổi dữ liệu: chạy `node scripts/try.js borrow S02 BD05 + books` → kết quả vẫn có `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1` và mã thoát 0.
13. Trả sách đúng hạn (hỗ trợ mã chữ thường): chạy `node scripts/try.js return pm004` → kết quả là `Đã trả phiếu PM004: S03 của BD03` và mã thoát 0.
14. Trả sách đúng ngày hết hạn (PM008 hạn 18/12/2026) không tính là trả trễ: chạy `node scripts/try.js return PM008` → kết quả là `Đã trả phiếu PM008: S01 của BD05` và mã thoát 0.
15. Trả sách trễ hạn in kèm số ngày trễ: chạy `node scripts/try.js return PM003` → kết quả là `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` và mã thoát 0.
16. Trả xong phiếu quá hạn thì bạn đọc được mượn sách trở lại: chạy `node scripts/try.js return PM003 + borrow S05 BD04` → kết quả có `Đã tạo phiếu PM010: S05 cho BD04, hạn trả 01/01/2027` và mã thoát 0.
17. Trả sách thiếu mã phiếu: chạy `node scripts/try.js return` → kết quả là `Cách dùng: node src/app.js return <mã phiếu>` và mã thoát 1.
18. Trả sách khi không có phiếu (in lại đúng chữ đã bỏ khoảng trắng hai đầu): chạy `node scripts/try.js return " pm999 "` → kết quả là `Không có phiếu pm999` và mã thoát 1.
19. Trả sách khi phiếu đã trả trước đó: chạy `node scripts/try.js return PM001` → kết quả là `Phiếu PM001 đã trả ngày 02/12/2026` và mã thoát 1.
20. Liệt kê phiếu quá hạn theo hạn sớm trước (phiếu hạn đúng hôm nay không tính quá hạn): chạy `node scripts/try.js overdue` → kết quả là `PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày` và `PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày` và mã thoát 0.
21. Xem quá hạn khi không còn phiếu quá hạn: chạy `node scripts/try.js return PM003 + return PM009 + overdue` → kết quả là `Không có phiếu quá hạn` và mã thoát 0.

### Lệnh mới `search` (phần mở)

22. Tìm theo chủ đề trong tên sách không dấu, chữ thường (sách còn bản): chạy `node scripts/try.js search mang` → kết quả là `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` và mã thoát 0.
23. Tìm theo tên tác giả không dấu, chữ hoa (hỗ trợ chữ đ/Đ): chạy `node scripts/try.js search DUC` → kết quả là `S06 | Git cho người mới | Vũ Đức Anh | còn 1/2` và mã thoát 0.
24. Tìm sách đã hết bản hiển thị rõ trạng thái hết: chạy `node scripts/try.js search web` → kết quả là `S07 | Thiết kế giao diện web | Hoàng Mai Phương | hết (0/1)` và mã thoát 0.
25. Tìm cụm nhiều từ không dấu khớp nhiều đầu sách, giữ đúng thứ tự trong dữ liệu: chạy `node scripts/try.js search du lieu` → kết quả có `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | hết (0/1)` và `S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2` và mã thoát 0.
26. Tìm kiếm không có sách nào khớp: chạy `node scripts/try.js search python` → kết quả là `Không tìm thấy sách phù hợp` và mã thoát 0.
27. Tìm kiếm khi thiếu từ khóa: chạy `node scripts/try.js search` → kết quả là `Cách dùng: node src/app.js search <từ khóa>` và mã thoát 1.

## Quy ước kỹ thuật và ranh giới

- **Môi trường & cấu trúc:** Node.js (>= 18), CommonJS (`require` / `module.exports`), chỉ dùng module có sẵn của Node; không cài thêm gói npm.
- **Đọc ghi dữ liệu & ngày:** Đọc, ghi JSON chỉ qua `readData`/`writeData` của `src/store.js` (hỗ trợ `APP_DATA`). Lấy ngày hôm nay qua `today()` và tính ngày qua `src/dates.js` (hỗ trợ `TODAY`), không dùng `new Date()` trực tiếp trong xử lý lệnh.
- **Ranh giới luôn giữ:** Kiểm tra toàn bộ lỗi trước khi gọi `writeData`; không sửa `data/`, `test/contract.test.js`, `docs/contract.md`, `scripts/try.js`, `package.json`, `.gitignore`; không tự `git commit`.

## Ngoài phạm vi

- Chưa hỗ trợ lệnh thêm, sửa, xóa sách hoặc bạn đọc (chị Ngọc tự cập nhật tệp JSON khi có thay đổi).
- Chưa làm phân trang, sắp xếp theo độ liên quan hay lọc riêng sách còn/hết bản.
- Lệnh `search` chỉ tìm theo tên sách và tên tác giả, chưa tìm theo mã sách.
- Chưa hỗ trợ gia hạn phiếu mượn, tính tiền phạt quá hạn, đặt trước sách hay giao diện web.
