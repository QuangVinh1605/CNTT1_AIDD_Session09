const { readData } = require('./store');
const { today } = require('./dates');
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

// Xử lý lệnh borrow <mã sách> <mã bạn đọc>.
function borrowBook(params) {
  const [rawBookCode, rawReaderCode] = params || [];
  const check = validateBorrow(rawBookCode, rawReaderCode, today());
  if (check.error) return { code: 1, errors: [check.error] };
  return { code: 1, errors: ['Chưa hỗ trợ tạo phiếu mới'] };
}

module.exports = {
  validateBorrow,
  borrowBook,
};
