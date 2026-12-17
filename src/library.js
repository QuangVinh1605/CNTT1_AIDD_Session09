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

// Chuẩn hóa chuỗi tiếng Việt để tìm kiếm không dấu, không phân biệt hoa thường.
function normalizeTextForSearch(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

// Tìm sách theo từ khóa trong tên sách và tác giả.
function searchBooks(params) {
  const query = normalizeTextForSearch((params || []).join(' '));
  if (!query) {
    return { code: 1, errors: ['Cách dùng: node src/app.js search <từ khóa>'] };
  }

  const books = readData('books');
  const loans = readData('loans');
  const activeCounts = countActiveLoansByBook(loans);
  const matched = books.filter(
    book =>
      normalizeTextForSearch(book.name).includes(query) ||
      normalizeTextForSearch(book.author).includes(query)
  );
  if (!matched.length) {
    return { code: 0, lines: ['Không tìm thấy sách phù hợp'] };
  }

  const lines = matched.map(book => {
    const used = activeCounts.get(book.code.toUpperCase()) || 0;
    return formatBookLine(book, book.copies - used, true);
  });
  return { code: 0, lines };
}

module.exports = {
  normalizeCode,
  countActiveLoansByBook,
  formatBookLine,
  listBooks,
  normalizeTextForSearch,
  searchBooks,
};
