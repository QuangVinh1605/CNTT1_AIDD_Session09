const { readData } = require('./store');

// Bỏ khoảng trắng hai đầu và chuẩn hóa chữ hoa để tra cứu mã.
function normalizeCode(value) {
  const raw = String(value ?? '').trim();
  return { raw, upper: raw.toUpperCase() };
}

// Đếm số phiếu chưa trả theo mã sách viết hoa.
function countActiveLoansByBook(loans) {
  const counts = new Map();
  for (const loan of loans) {
    if (loan.return_date !== null) continue;
    const key = String(loan.book || '').toUpperCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

// Định dạng một dòng thông tin sách kèm trạng thái bản còn.
function formatBookLine(book, availableCount, showExhaustedLabel = false) {
  const status = showExhaustedLabel && availableCount <= 0
    ? `hết (0/${book.copies})`
    : `còn ${availableCount}/${book.copies}`;
  return `${book.code} | ${book.name} | ${book.author} | ${status}`;
}

// Liệt kê toàn bộ sách theo thứ tự trong books.json kèm số bản còn.
function listBooks() {
  const books = readData('books');
  const loans = readData('loans');
  const activeCounts = countActiveLoansByBook(loans);
  const lines = books.map(book => {
    const used = activeCounts.get(book.code.toUpperCase()) || 0;
    return formatBookLine(book, book.copies - used, false);
  });
  return { code: 0, lines };
}

module.exports = {
  normalizeCode,
  countActiveLoansByBook,
  formatBookLine,
  listBooks,
};
