# Thư viện câu lạc bộ Đọc sách

App dòng lệnh quản lý mượn trả sách. Node thuần, CommonJS, dữ liệu JSON.
Hợp đồng các lệnh: `docs/contract.md`. Đọc tệp này trước khi sửa mã.

## Lệnh

- Chạy toàn bộ test hợp đồng: `npm test`
- Thử một lệnh trên bản sao dữ liệu, hôm nay là 18/12/2026: `node scripts/try.js books`
- Thử lệnh có tham số: `node scripts/try.js borrow S03 BD05`
- Thử nhiều lệnh nối nhau trên cùng một bản sao: `node scripts/try.js return PM003 + overdue`
- Tìm sách không dấu: `node scripts/try.js search mang`
- Xem thay đổi trước khi báo xong: `git status --short` và `git diff`

## Cấu trúc thư mục

- `src/app.js`: khối cách dùng `USAGE` và hàm `run(params)`, nơi nhận lệnh và trả kết quả
- `src/store.js`: `readData(name)`, `writeData(name, data)` đọc và ghi tệp JSON
- `src/dates.js`: `today`, `addDays`, `daysBetween`, `formatDate` và các hàm ngày khác
- `data/`: dữ liệu thật của thư viện, gồm `data/books.json`, `data/readers.json`, `data/loans.json`
- `scripts/try.js`: chạy app trên bản sao của dữ liệu
- `test/contract.test.js`: bộ test hợp đồng có sẵn
- `docs/`: hợp đồng; spec ở `docs/specs/<tên>.md`, plan ở `docs/plans/<tên>.md`

## Quy ước code

- Dùng `require` và `module.exports`; chỉ dùng module có sẵn của Node.
- Đọc, ghi dữ liệu chỉ qua `readData`, `writeData`; không gọi `fs` trực tiếp để đọc dữ liệu.
- Lấy hôm nay bằng `today()`, không dùng `new Date()` trong phần xử lý lệnh. Tính ngày bằng các hàm của `src/dates.js`.
- `run` trả `{ code, lines, errors }`, không tự in. Thành công: `code` 0 và `lines`. Lỗi: `code` 1 và `errors`, không có `lines`.
- Câu in ra và câu lỗi đúng từng chữ như hợp đồng; kiểm lỗi đúng thứ tự trong bảng, gặp lỗi đầu tiên thì dừng.
- Kiểm hết lỗi rồi mới gọi `writeData`; báo lỗi thì dữ liệu giữ nguyên.
- Mã gõ vào: bỏ khoảng trắng hai đầu, không phân biệt hoa thường. In ra mã viết hoa; riêng câu "Không có ..." in lại chữ người dùng gõ, đã bỏ khoảng trắng hai đầu.
- Ngày lưu `YYYY-MM-DD`, in cho người đọc bằng `formatDate`.
- Thêm lệnh mới thì thêm một dòng vào `USAGE` và vào mục Lệnh của tệp này.

## Không được làm

- Không sửa tay `data/`; không chạy lệnh ghi dữ liệu bằng `node src/app.js`, luôn thử qua `node scripts/try.js`.
- Không sửa `test/contract.test.js`, `docs/contract.md`, `scripts/try.js`, `package.json`.
- Không cài gói npm (`npm install`).
- Không tự chạy `git add`, `git commit`; làm xong thì dừng để người dùng đọc diff.
- Không làm ngoài task được giao; không báo xong khi chưa chạy lệnh kiểm.
