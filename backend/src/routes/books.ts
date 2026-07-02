import { Router, Request, Response } from 'express';
import db from '../db';
import { requireAuth, requireAdmin, optionalAuth } from '../middleware/auth';
import type { BookRow } from '../types';

const router = Router();

function serializeBook(b: BookRow) {
  return {
    id: b.id,
    title: b.title,
    author: b.author,
    category: b.category,
    year: b.year,
    price: b.price,
    price_rental_2w: b.price_rental_2w,
    price_rental_1m: b.price_rental_1m,
    price_rental_3m: b.price_rental_3m,
    copies_total: b.copies_total,
    copies_available: b.copies_available,
    status: b.status,
    created_at: b.created_at,
    updated_at: b.updated_at,
  };
}

const SORTABLE: Record<string, string> = {
  category: 'category ASC, title ASC',
  author: 'author ASC, title ASC',
  year: 'year DESC, title ASC',
  title: 'title ASC',
  new: 'created_at DESC',
};

// GET /api/books — public catalog (only 'available' books shown to regular users)
// supports ?category=, ?author=, ?sort=category|author|year|title|new
router.get('/', optionalAuth, (req: Request, res: Response) => {
  const { category, author, sort } = req.query as Record<string, string | undefined>;
  const isAdmin = req.user?.role === 'admin';

  let sql = 'SELECT * FROM books WHERE 1 = 1';
  const params: unknown[] = [];

  if (!isAdmin) {
    sql += " AND status = 'available'";
  }
  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (author) {
    sql += ' AND author = ?';
    params.push(author);
  }
  sql += ` ORDER BY ${SORTABLE[sort ?? ''] ?? SORTABLE.title}`;

  const rows = db.prepare(sql).all(...params) as BookRow[];
  res.json({ books: rows.map(serializeBook) });
});

// GET /api/books/categories — distinct categories/authors for filter dropdowns
router.get('/facets', (_req: Request, res: Response) => {
  const categories = db
    .prepare("SELECT DISTINCT category FROM books WHERE status = 'available' ORDER BY category")
    .all()
    .map((r) => (r as { category: string }).category);
  const authors = db
    .prepare("SELECT DISTINCT author FROM books WHERE status = 'available' ORDER BY author")
    .all()
    .map((r) => (r as { author: string }).author);
  res.json({ categories, authors });
});

// GET /api/books/:id
router.get('/:id', optionalAuth, (req: Request, res: Response) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id) as
    | BookRow
    | undefined;
  if (!book) return res.status(404).json({ error: 'Книга не найдена' });
  if (book.status !== 'available' && req.user?.role !== 'admin') {
    return res.status(404).json({ error: 'Книга не найдена' });
  }
  res.json({ book: serializeBook(book) });
});

// POST /api/books — admin only, create a new book
router.post('/', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const {
    title,
    author,
    category,
    year,
    price,
    price_rental_2w = 0,
    price_rental_1m = 0,
    price_rental_3m = 0,
    copies_total = 1,
  } = req.body ?? {};

  if (!title || !author || !category || !year || price === undefined) {
    return res
      .status(400)
      .json({ error: 'Заполните обязательные поля: title, author, category, year, price' });
  }

  const info = db
    .prepare(
      `INSERT INTO books
        (title, author, category, year, price, price_rental_2w, price_rental_1m, price_rental_3m, copies_total, copies_available)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      title,
      author,
      category,
      Number(year),
      Number(price),
      Number(price_rental_2w),
      Number(price_rental_1m),
      Number(price_rental_3m),
      Number(copies_total),
      Number(copies_total)
    );

  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(info.lastInsertRowid) as BookRow;
  res.status(201).json({ book: serializeBook(book) });
});

// PUT /api/books/:id — admin only, update price/status/availability/etc.
router.put('/:id', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id) as
    | BookRow
    | undefined;
  if (!book) return res.status(404).json({ error: 'Книга не найдена' });

  const body = req.body ?? {};
  const merged: BookRow = {
    ...book,
    title: body.title ?? book.title,
    author: body.author ?? book.author,
    category: body.category ?? book.category,
    year: body.year !== undefined ? Number(body.year) : book.year,
    price: body.price !== undefined ? Number(body.price) : book.price,
    price_rental_2w:
      body.price_rental_2w !== undefined ? Number(body.price_rental_2w) : book.price_rental_2w,
    price_rental_1m:
      body.price_rental_1m !== undefined ? Number(body.price_rental_1m) : book.price_rental_1m,
    price_rental_3m:
      body.price_rental_3m !== undefined ? Number(body.price_rental_3m) : book.price_rental_3m,
    copies_total:
      body.copies_total !== undefined ? Number(body.copies_total) : book.copies_total,
    copies_available:
      body.copies_available !== undefined ? Number(body.copies_available) : book.copies_available,
    status: body.status === 'archived' || body.status === 'available' ? body.status : book.status,
  };

  db.prepare(
    `UPDATE books SET
      title = ?, author = ?, category = ?, year = ?, price = ?,
      price_rental_2w = ?, price_rental_1m = ?, price_rental_3m = ?,
      copies_total = ?, copies_available = ?, status = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    merged.title,
    merged.author,
    merged.category,
    merged.year,
    merged.price,
    merged.price_rental_2w,
    merged.price_rental_1m,
    merged.price_rental_3m,
    merged.copies_total,
    merged.copies_available,
    merged.status,
    book.id
  );

  const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(book.id) as BookRow;
  res.json({ book: serializeBook(updated) });
});

// DELETE /api/books/:id — admin only
router.delete('/:id', requireAuth, requireAdmin, (req: Request, res: Response) => {
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id) as
    | BookRow
    | undefined;
  if (!book) return res.status(404).json({ error: 'Книга не найдена' });
  db.prepare('DELETE FROM books WHERE id = ?').run(book.id);
  res.json({ ok: true });
});

export default router;
