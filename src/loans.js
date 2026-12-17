const { readData, writeData } = require('./store');
const { today, addDays, daysBetween, formatDate } = require('./dates');
const { normalizeCode, countActiveLoansByBook } = require('./library');

// Kiểm tra điều kiện mượn sách theo đúng thứ tự lỗi của hợp đồng.
function validateBorrow(rawBookCode, rawReaderCode, currentDate) {
  const bookInput = normalizeCode(rawBookCode);
  const readerInput = normalizeCode(rawReaderCode);
  if (!bookInput.raw || !readerInput.raw) {
    return { error: 'Cách dùng: node src/app.js borrow <mã sách> <mã bạn đọc>' };
  }

  const books = readData('books');
  const book = books.find(b => b.code.toUpperCase() === bookInput.upper);
  if (!book) return { error: `Không có sách ${bookInput.raw}` };

  const readers = readData('readers');
  const reader = readers.find(r => r.code.toUpperCase() === readerInput.upper);
  if (!reader) return { error: `Không có bạn đọc ${readerInput.raw}` };

  const loans = readData('loans');
  const readerActive = loans.filter(
    l => l.return_date === null && l.reader.toUpperCase() === reader.code.toUpperCase()
  );
  if (readerActive.some(l => l.due_date < currentDate)) {
    return { error: `${reader.code} có sách quá hạn, cần trả trước khi mượn` };
  }
  if (readerActive.length >= 3) {
    return { error: `${reader.code} đang mượn 3 cuốn, không mượn thêm được` };
  }

  const activeCounts = countActiveLoansByBook(loans);
  const available = book.copies - (activeCounts.get(book.code.toUpperCase()) || 0);
  if (available <= 0) {
    return { error: `Sách ${book.code} đã hết bản` };
  }

  return { book, reader, loans };
}

// Sinh mã phiếu mới = số lớn nhất đang có + 1, đủ 3 chữ số (PM009 -> PM010).
function nextLoanCode(loans) {
  let maxNum = 0;
  for (const loan of loans) {
    const match = String(loan.code || '').match(/^PM(\d+)$/i);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return 'PM' + String(maxNum + 1).padStart(3, '0');
}

// Tạo và lưu phiếu mượn mới (hạn trả 14 ngày).
function createLoan(book, reader, loans, currentDate) {
  const code = nextLoanCode(loans);
  const dueDate = addDays(currentDate, 14);
  const newLoan = {
    code,
    book: book.code,
    reader: reader.code,
    borrow_date: currentDate,
    due_date: dueDate,
    return_date: null,
  };
  writeData('loans', [...loans, newLoan]);
  return {
    code: 0,
    lines: [`Đã tạo phiếu ${code}: ${book.code} cho ${reader.code}, hạn trả ${formatDate(dueDate)}`],
  };
}

// Xử lý lệnh borrow <mã sách> <mã bạn đọc>.
function borrowBook(params) {
  const [rawBookCode, rawReaderCode] = params || [];
  const currentDate = today();
  const check = validateBorrow(rawBookCode, rawReaderCode, currentDate);
  if (check.error) return { code: 1, errors: [check.error] };
  return createLoan(check.book, check.reader, check.loans, currentDate);
}

// Xử lý lệnh return <mã phiếu>.
function returnBook(params) {
  const input = normalizeCode((params || [])[0]);
  if (!input.raw) {
    return { code: 1, errors: ['Cách dùng: node src/app.js return <mã phiếu>'] };
  }

  const loans = readData('loans');
  const loanIndex = loans.findIndex(l => l.code.toUpperCase() === input.upper);
  if (loanIndex < 0) {
    return { code: 1, errors: [`Không có phiếu ${input.raw}`] };
  }

  const loan = loans[loanIndex];
  if (loan.return_date !== null) {
    return { code: 1, errors: [`Phiếu ${loan.code} đã trả ngày ${formatDate(loan.return_date)}`] };
  }

  const currentDate = today();
  const updatedLoans = loans.map((item, idx) =>
    idx === loanIndex ? { ...item, return_date: currentDate } : item
  );
  writeData('loans', updatedLoans);

  const lateDays = daysBetween(loan.due_date, currentDate);
  const suffix = lateDays > 0 ? ` (trễ ${lateDays} ngày)` : '';
  return {
    code: 0,
    lines: [`Đã trả phiếu ${loan.code}: ${loan.book} của ${loan.reader}${suffix}`],
  };
}

// Sắp xếp phiếu quá hạn theo hạn sớm trước, cùng hạn thì theo mã phiếu.
function sortOverdueLoans(loans) {
  return [...loans].sort(
    (a, b) => a.due_date.localeCompare(b.due_date) || a.code.localeCompare(b.code)
  );
}

// Liệt kê các phiếu chưa trả đã quá hạn so với hôm nay.
function listOverdue() {
  const currentDate = today();
  const loans = readData('loans');
  const overdueLoans = sortOverdueLoans(
    loans.filter(l => l.return_date === null && l.due_date < currentDate)
  );
  if (!overdueLoans.length) {
    return { code: 0, lines: ['Không có phiếu quá hạn'] };
  }
  const lines = overdueLoans.map(
    loan => `${loan.code} | ${loan.book} | ${loan.reader} | hạn ${formatDate(loan.due_date)} | trễ ${daysBetween(loan.due_date, currentDate)} ngày`
  );
  return { code: 0, lines };
}

module.exports = {
  validateBorrow,
  nextLoanCode,
  createLoan,
  borrowBook,
  returnBook,
  sortOverdueLoans,
  listOverdue,
};
