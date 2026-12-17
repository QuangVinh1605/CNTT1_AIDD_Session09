# Library CLI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng chương trình dòng lệnh quản lý thư viện đáp ứng đủ 4 lệnh hợp đồng (`books`, `borrow`, `return`, `overdue`) và lệnh tìm sách mới `search`.

**Architecture:** Tách xử lý sách/tìm kiếm vào `src/library.js`, nghiệp vụ mượn/trả/quá hạn vào `src/loans.js`, còn `src/app.js` giữ `USAGE` và điều phối lệnh từ `run(params)`. Mọi thao tác dữ liệu đi qua `readData`/`writeData` (`src/store.js`) và mọi phép tính ngày đi qua `src/dates.js`.

**Tech Stack:** Node.js (>= 18), CommonJS (`require` / `module.exports`), chỉ dùng module chuẩn có sẵn của Node.

**Spec:** `docs/specs/library.md`

## Global Constraints

- Không cài gói npm; chỉ dùng CommonJS và module có sẵn của Node.js.
- Đọc, ghi dữ liệu chỉ qua `readData`, `writeData` của `src/store.js`; không gọi `fs` trực tiếp cho dữ liệu.
- Lấy ngày hôm nay qua `today()` và tính ngày qua `src/dates.js`; không dùng `new Date()` trong xử lý lệnh.
- Hàm `run(params)` trả `{ code, lines }` khi thành công (`code: 0`) hoặc `{ code, errors }` khi lỗi (`code: 1`), không tự gọi `console.log`/`console.error`.
- Kiểm hết lỗi trước khi gọi `writeData`; báo lỗi thì dữ liệu giữ nguyên.
- Câu in ra và câu lỗi khớp từng chữ theo `docs/contract.md` và `docs/specs/library.md`.
- Không sửa `data/`, `test/contract.test.js`, `docs/contract.md`, `scripts/try.js`, `package.json`, `.gitignore`, `docs/specs/library.md`; không tự chạy `git add`/`git commit`.

## Review Focus

- `borrow` nhận đối số toàn khoảng trắng (ví dụ `"  "`): coi như thiếu tham số, trả `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` với mã thoát 1 (ghim ở Task 2).
- `nextLoanCode` khi `loans.json` có mã không liên tục hoặc mảng rỗng: lấy số lớn nhất hiện có cộng 1 (rỗng thì `PM001`), không lấy `loans.length + 1` (ghim ở Task 3).
- `overdue` khi có nhiều phiếu cùng `due_date`: sắp xếp theo `due_date` tăng dần, cùng hạn thì theo mã phiếu tăng dần (ghim ở Task 5).
- `overdue` khi biến môi trường `TODAY` khác `2026-12-18` (ví dụ `2026-12-23`): tính số ngày trễ theo `today()`, không gán cứng ngày mẫu (ghim ở Task 5).
- `search` nhận từ khóa chỉ gồm khoảng trắng hoặc có nhiều khoảng trắng giữa các từ: toàn khoảng trắng trả `Cách dùng: node src/app.js search <từ khóa>` (mã thoát 1); nhiều khoảng trắng giữa từ được gom thành 1 dấu cách (ghim ở Task 6).

---

### Task 1: Chuẩn hóa dữ liệu và cài đặt lệnh `books`

**Files:**
- Create: `src/library.js`
- Modify: `src/app.js:3-16`

**Interfaces:**
- Consumes: `readData` (`src/store.js`), `USAGE` (`src/app.js`)
- Produces: `normalizeCode(value)`, `countActiveLoansByBook(loans)`, `formatBookLine(book, availableCount, showExhaustedLabel)`, `listBooks()`, `run(params)`

- [ ] **Step 1: Tạo `src/library.js` với các hàm chuẩn hóa mã, đếm phiếu đang mượn và `listBooks()`**

Cài đặt trong `src/library.js`:
- `normalizeCode(value)`: trả `{ raw: String(value ?? '').trim(), upper: String(value ?? '').trim().toUpperCase() }`.
- `countActiveLoansByBook(loans)`: đếm số phiếu có `return_date === null` theo mã sách viết hoa (`Map` hoặc object).
- `formatBookLine(book, availableCount, showExhaustedLabel)`: ghép `<code> | <name> | <author> | <trạng thái>`, trong đó nếu `showExhaustedLabel && availableCount <= 0` thì `<trạng thái>` là `hết (0/${book.copies})`, ngược lại là `còn ${availableCount}/${book.copies}`.
- `listBooks()`: gọi `readData('books')` và `readData('loans')`, giữ nguyên thứ tự trong `books.json`, tính `available = book.copies - (counts.get(book.code.toUpperCase()) || 0)`, trả `{ code: 0, lines }`.

- [ ] **Step 2: Nối lệnh `books` và nhánh mặc định vào `run(params)` trong `src/app.js`**

Import `listBooks` từ `./library`. Trong `run(params)`: đọc `const [cmd, ...rest] = params || []`; nếu `cmd === 'books'` trả `listBooks()`, mọi trường hợp khác trả `{ code: 1, errors: USAGE }`.

- [ ] **Step 3: Chạy lệnh kiểm tra lệnh lạ và lệnh `books`**

Run: `node scripts/try.js delete-all`
Expected: dòng đầu là `Cách dùng:` và cuối là `mã thoát 1`

Run: `node scripts/try.js books`
Expected:
```text
S01 | Lập trình JavaScript cơ bản | Nguyễn Văn Hùng | còn 1/2
S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1
S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3
S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2
S05 | Kỹ năng thuyết trình | Đỗ Hoàng Yến | còn 1/1
S06 | Git cho người mới | Vũ Đức Anh | còn 1/2
S07 | Thiết kế giao diện web | Hoàng Mai Phương | còn 0/1
S08 | Toán rời rạc | Bùi Thanh Tâm | còn 1/2
mã thoát 0
```

- [ ] **Step 4: Dừng để người dùng xem `git status --short` và `git diff`**

---

### Task 2: Kiểm tra hợp lệ và thứ tự lỗi cho lệnh `borrow`

**Files:**
- Create: `src/loans.js`
- Modify: `src/app.js:11-25`

**Interfaces:**
- Consumes: Task 1 (`normalizeCode(value)`, `countActiveLoansByBook(loans)`), `readData` (`src/store.js`), `today()` (`src/dates.js`)
- Produces: `validateBorrow(rawBookCode, rawReaderCode, currentDate)`, `borrowBook(params)`

- [ ] **Step 1: Tạo `src/loans.js` với `validateBorrow` và phần kiểm lỗi của `borrowBook`**

Cài đặt trong `src/loans.js`:
- `validateBorrow(rawBookCode, rawReaderCode, currentDate)`: chuẩn hóa hai mã bằng `normalizeCode`, kiểm đúng thứ tự 6 lỗi của `docs/contract.md`:
  1. `!bookInput.raw || !readerInput.raw` → `'Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>'`
  2. Không tìm thấy sách theo `bookInput.upper` → `` `Không có sách ${bookInput.raw}` ``
  3. Không tìm thấy bạn đọc theo `readerInput.upper` → `` `Không có bạn đọc ${readerInput.raw}` ``
  4. Bạn đọc có phiếu `return_date === null && loan.due_date < currentDate` → `` `${reader.code} có sách quá hạn, cần trả trước khi mượn` ``
  5. Bạn đọc có từ 3 phiếu `return_date === null` trở lên → `` `${reader.code} đang mượn 3 cuốn, không mượn thêm được` ``
  6. Số bản còn của sách `<= 0` → `` `Sách ${book.code} đã hết bản` ``
  Hợp lệ trả `{ book, reader, loans }`; lỗi trả `{ error }`.
- `borrowBook(params)`: lấy `params[0]`, `params[1]` truyền vào `validateBorrow(..., today())`; nếu có `error` trả `{ code: 1, errors: [error] }`.

- [ ] **Step 2: Nối lệnh `borrow` vào `run(params)` trong `src/app.js`**

Import `borrowBook` từ `./loans` và thêm nhánh `if (cmd === 'borrow') return borrowBook(rest);` trong `run(params)`.

- [ ] **Step 3: Chạy kiểm tra 6 trường hợp lỗi, thứ tự ưu tiên và tính bất biến dữ liệu**

Run: `node scripts/try.js borrow S01`
Expected: `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và `mã thoát 1`

Run: `node scripts/try.js borrow "  " BD01`
Expected: `Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>` và `mã thoát 1`

Run: `node scripts/try.js borrow " s99 " bd09`
Expected: `Không có sách s99` và `mã thoát 1`

Run: `node scripts/try.js borrow S01 bd09`
Expected: `Không có bạn đọc bd09` và `mã thoát 1`

Run: `node scripts/try.js borrow S02 BD04`
Expected: `BD04 có sách quá hạn, cần trả trước khi mượn` và `mã thoát 1`

Run: `node scripts/try.js borrow S02 BD03`
Expected: `BD03 đang mượn 3 cuốn, không mượn thêm được` và `mã thoát 1`

Run: `node scripts/try.js borrow S02 BD05`
Expected: `Sách S02 đã hết bản` và `mã thoát 1`

Run: `node scripts/try.js borrow S02 BD05 + books`
Expected: có `Sách S02 đã hết bản`, `mã thoát 1` ở lệnh đầu và `S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | còn 0/1`, `mã thoát 0` ở lệnh `books`

- [ ] **Step 4: Dừng để người dùng xem `git status --short` và `git diff`**

---

### Task 3: Tạo và lưu phiếu mượn mới trong lệnh `borrow`

**Files:**
- Modify: `src/loans.js`

**Interfaces:**
- Consumes: Task 2 (`validateBorrow(rawBookCode, rawReaderCode, currentDate)`, `borrowBook(params)`), `writeData` (`src/store.js`), `today()` (`src/dates.js`), `addDays(s, n)` (`src/dates.js`), `formatDate(s)` (`src/dates.js`)
- Produces: `nextLoanCode(loans)`, `createLoan(book, reader, loans, currentDate)`

- [ ] **Step 1: Thêm `nextLoanCode(loans)` và `createLoan(book, reader, loans, currentDate)` vào `src/loans.js`**

- `nextLoanCode(loans)`: duyệt toàn bộ `loans`, lấy phần số sau `PM` lớn nhất (nếu mảng rỗng lấy `0`), cộng `1`, đệm đủ 3 chữ số với `padStart(3, '0')` → `'PM' + ...`.
- `createLoan(book, reader, loans, currentDate)`: tính `dueDate = addDays(currentDate, 14)`, tạo phiếu `{ code, book: book.code, reader: reader.code, borrow_date: currentDate, due_date: dueDate, return_date: null }`, ghi mảng mới qua `writeData('loans', [...loans, newLoan])`, trả `{ code: 0, lines: [\`Đã tạo phiếu ${newLoan.code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}\`] }`.
- Cập nhật `borrowBook(params)` để khi `validateBorrow` hợp lệ thì gọi `createLoan(v.book, v.reader, v.loans, currentDate)`.

- [ ] **Step 2: Chạy kiểm tra tạo phiếu, giảm số bản còn và chuẩn hóa mã**

Run: `node scripts/try.js borrow S03 BD05`
Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`

Run: `node scripts/try.js borrow S03 BD05 + books`
Expected: có `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 1/3` và `mã thoát 0`

Run: `node scripts/try.js borrow " s03 " " bd05 "`
Expected: `Đã tạo phiếu PM010: S03 cho BD05, hạn trả 01/01/2027` và `mã thoát 0`

Run: `node -e "const { nextLoanCode } = require('./src/loans'); console.log(nextLoanCode([]), nextLoanCode([{ code: 'PM009' }, { code: 'PM012' }]))"`
Expected: `PM001 PM013`

- [ ] **Step 3: Dừng để người dùng xem `git status --short` và `git diff`**

---

### Task 4: Cài đặt lệnh `return` (trả sách và tính ngày trễ)

**Files:**
- Modify: `src/loans.js`
- Modify: `src/app.js`

**Interfaces:**
- Consumes: Task 1 (`normalizeCode(value)`), `readData` (`src/store.js`), `writeData` (`src/store.js`), `today()` (`src/dates.js`), `daysBetween(fromDate, toDate)` (`src/dates.js`), `formatDate(s)` (`src/dates.js`)
- Produces: `returnBook(params)`

- [ ] **Step 1: Cài đặt `returnBook(params)` trong `src/loans.js`**

Kiểm lỗi đúng thứ tự:
1. Thiếu tham số sau `normalizeCode(params[0])`: trả `{ code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] }`.
2. Đọc `loans` qua `readData('loans')`; không tìm thấy phiếu theo `upper` → `` { code: 1, errors: [`Không có phiếu ${input.raw}`] } ``.
3. Phiếu có `loan.return_date !== null` → `` { code: 1, errors: [`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}`] } ``.
Hợp lệ: lấy `currentDate = today()`, cập nhật `loan.return_date = currentDate` trên bản sao rồi gọi `writeData('loans', updatedLoans)`. Tính `lateDays = daysBetween(loan.due_date, currentDate)`; nếu `lateDays > 0` thêm hậu tố `` ` (trễ ${lateDays} ngày)` ``, trả `{ code: 0, lines: [\`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}${suffix}\`] }`.

- [ ] **Step 2: Xuất `returnBook` từ `src/loans.js` và nối vào `run(params)` trong `src/app.js`**

- [ ] **Step 3: Chạy kiểm tra mọi trường hợp của `return` và chuỗi trả rồi mượn lại**

Run: `node scripts/try.js return pm004`
Expected: `Đã trả phiếu PM004: S03 của BD03` và `mã thoát 0`

Run: `node scripts/try.js return PM008`
Expected: `Đã trả phiếu PM008: S01 của BD05` và `mã thoát 0`

Run: `node scripts/try.js return PM003`
Expected: `Đã trả phiếu PM003: S04 của BD04 (trễ 8 ngày)` và `mã thoát 0`

Run: `node scripts/try.js return PM003 + borrow S05 BD04`
Expected: có `Đã tạo phiếu PM010: S05 cho BD04, hạn trả 01/01/2027` và `mã thoát 0`

Run: `node scripts/try.js return`
Expected: `Cách dùng: node src/app.js return <mã phiếu>` và `mã thoát 1`

Run: `node scripts/try.js return " pm999 "`
Expected: `Không có phiếu pm999` và `mã thoát 1`

Run: `node scripts/try.js return PM001`
Expected: `Phiếu PM001 đã trả ngày 02/12/2026` và `mã thoát 1`

- [ ] **Step 4: Dừng để người dùng xem `git status --short` và `git diff`**

---

### Task 5: Cài đặt lệnh `overdue` (liệt kê và sắp xếp phiếu quá hạn)

**Files:**
- Modify: `src/loans.js`
- Modify: `src/app.js`

**Interfaces:**
- Consumes: `readData` (`src/store.js`), `today()` (`src/dates.js`), `daysBetween(fromDate, toDate)` (`src/dates.js`), `formatDate(s)` (`src/dates.js`)
- Produces: `sortOverdueLoans(loans)`, `listOverdue()`

- [ ] **Step 1: Cài đặt `sortOverdueLoans(loans)` và `listOverdue()` trong `src/loans.js`, nối vào `src/app.js`**

- `sortOverdueLoans(loans)`: trả mảng bản sao sắp xếp theo `a.due_date.localeCompare(b.due_date) || a.code.localeCompare(b.code)`.
- `listOverdue()`: lấy `currentDate = today()`, lọc các phiếu có `loan.return_date === null && loan.due_date < currentDate`, sắp xếp bằng `sortOverdueLoans`.
- Nếu rỗng trả `{ code: 0, lines: ['Không có phiếu quá hạn'] }`; ngược lại mỗi dòng là `` `${loan.code} | ${loan.book} | ${loan.reader} | hạn ${formatDate(loan.due_date)} | trễ ${daysBetween(loan.due_date, currentDate)} ngày` ``.
- Xuất `sortOverdueLoans`, `listOverdue` và nối nhánh `cmd === 'overdue'` trong `src/app.js`.

- [ ] **Step 2: Chạy kiểm tra `overdue` và toàn bộ test hợp đồng `npm test`**

Run: `node scripts/try.js overdue`
Expected:
```text
PM003 | S04 | BD04 | hạn 10/12/2026 | trễ 8 ngày
PM009 | S07 | BD02 | hạn 15/12/2026 | trễ 3 ngày
mã thoát 0
```

Run: `node scripts/try.js return PM003 + return PM009 + overdue`
Expected: `Không có phiếu quá hạn` và `mã thoát 0`

Run: `TODAY=2026-12-23 node scripts/try.js overdue`
Expected: xuất hiện cả `PM008 | S01 | BD05 | hạn 18/12/2026 | trễ 5 ngày` và `mã thoát 0`

Run: `node -e "const { sortOverdueLoans } = require('./src/loans'); console.log(sortOverdueLoans([{ code: 'PM010', due_date: '2026-12-10' }, { code: 'PM002', due_date: '2026-12-10' }]).map(x => x.code).join(','))"`
Expected: `PM002,PM010`

Run: `npm test`
Expected: 18/18 tests PASS

- [ ] **Step 3: Dừng để người dùng xem `git status --short` và `git diff`**

---

### Task 6: Cài đặt lệnh `search` tìm sách không dấu và cập nhật `AGENTS.md`

**Files:**
- Modify: `src/library.js`
- Modify: `src/app.js:3-18`
- Modify: `AGENTS.md:8-13`

**Interfaces:**
- Consumes: Task 1 (`countActiveLoansByBook(loans)`, `formatBookLine(book, availableCount, showExhaustedLabel)`), `readData` (`src/store.js`), `USAGE` (`src/app.js`)
- Produces: `normalizeTextForSearch(text)`, `searchBooks(params)`

- [ ] **Step 1: Cài đặt `normalizeTextForSearch(text)` và `searchBooks(params)` trong `src/library.js`**

- `normalizeTextForSearch(text)`: chuẩn hóa NFD, bỏ dấu thanh `[\u0300-\u036f]`, đổi `đ`/`Đ` thành `d`, chuyển chữ thường (`toLowerCase()`), gộp chuỗi khoảng trắng liên tiếp thành một dấu cách và `.trim()`.
- `searchBooks(params)`: ghép `(params || []).join(' ')`, chuẩn hóa bằng `normalizeTextForSearch`; nếu chuỗi rỗng trả `{ code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] }`.
- Đọc `books` và `loans`, giữ thứ tự gốc trong `books.json`, lọc sách có `normalizeTextForSearch(book.name).includes(query) || normalizeTextForSearch(book.author).includes(query)`.
- Nếu không khớp sách nào trả `{ code: 0, lines: ['Không tìm thấy sách phù hợp'] }`; ngược lại định dạng từng dòng bằng `formatBookLine(book, available, true)` (`hết (0/<tổng>)` khi `available <= 0`).

- [ ] **Step 2: Cập nhật `USAGE`, nối lệnh `search` trong `src/app.js` và thêm lệnh mẫu vào `AGENTS.md`**

- Thêm một dòng mô tả `node src/app.js search <từ khóa>` vào `USAGE` trong `src/app.js` và nối nhánh `cmd === 'search'` gọi `searchBooks(rest)`.
- Thêm một dòng `- Tìm sách không dấu: \`node scripts/try.js search mang\`` vào mục `## Lệnh` của `AGENTS.md`.

- [ ] **Step 3: Chạy kiểm tra đầy đủ các tiêu chí `search` và `npm test`**

Run: `node scripts/try.js search mang`
Expected: `S03 | Mạng máy tính nhập môn | Trần Quốc Bảo | còn 2/3` và `mã thoát 0`

Run: `node scripts/try.js search DUC`
Expected: `S06 | Git cho người mới | Vũ Đức Anh | còn 1/2` và `mã thoát 0`

Run: `node scripts/try.js search web`
Expected: `S07 | Thiết kế giao diện web | Hoàng Mai Phương | hết (0/1)` và `mã thoát 0`

Run: `node scripts/try.js search du lieu`
Expected:
```text
S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | hết (0/1)
S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2
mã thoát 0
```

Run: `node scripts/try.js search "  du   lieu  "`
Expected:
```text
S02 | Cấu trúc dữ liệu và giải thuật | Lê Minh Châu | hết (0/1)
S04 | Cơ sở dữ liệu | Phạm Thị Lan | còn 1/2
mã thoát 0
```

Run: `node scripts/try.js search python`
Expected: `Không tìm thấy sách phù hợp` và `mã thoát 0`

Run: `node scripts/try.js search`
Expected: `Cách dùng: node src/app.js search <từ khóa>` và `mã thoát 1`

Run: `node scripts/try.js search "   "`
Expected: `Cách dùng: node src/app.js search <từ khóa>` và `mã thoát 1`

Run: `npm test`
Expected: 18/18 tests PASS

- [ ] **Step 4: Dừng để người dùng xem `git status --short` và `git diff`**
