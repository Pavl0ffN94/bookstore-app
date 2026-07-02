import { Router, Request, Response } from 'express';
import db from '../db';
import { requireAuth, requireAdmin } from '../middleware/auth';
import type { BookRow, TransactionRow, RentalPeriod } from '../types';

const router = Router();

const RENTAL_DAYS: Record<RentalPeriod, number> = {
  '2w': 14,
  '1m': 30,
  '3m': 90,
};

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function serializeTransaction(t: TransactionRow, extra: Record<string, unknown> = {}) {
  return {
    id: t.id,
    user_id: t.user_id,
    book_id: t.book_id,
    type: t.type,
    rental_period: t.rental_period,
    price_paid: t.price_paid,
    start_date: t.start_date,
    end_date: t.end_date,
    returned: Boolean(t.returned),
    created_at: t.created_at,
    ...extra,
  };
}

// POST /api/transactions/purchase — buy a book
router.post('/purchase', requireAuth, (req: Request, res: Response) => {
  const { book_id } = req.body ?? {};
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(book_id) as BookRow | undefined;
  if (!book || book.status !== 'available') {
    return res.status(404).json({ error: 'Книга не найдена или недоступна' });
  }

  const info = db
    .prepare(
      `INSERT INTO transactions (user_id, book_id, type, rental_period, price_paid, start_date, end_date)
       VALUES (?, ?, 'purchase', NULL, ?, datetime('now'), NULL)`
    )
    .run(req.user!.id, book.id, book.price);

  const transaction = db
    .prepare('SELECT * FROM transactions WHERE id = ?')
    .get(info.lastInsertRowid) as TransactionRow;
  res.status(201).json({ transaction: serializeTransaction(transaction) });
});

// POST /api/transactions/rent — rent a book for 2w / 1m / 3m
router.post('/rent', requireAuth, (req: Request, res: Response) => {
  const { book_id, period } = req.body ?? {};
  if (!['2w', '1m', '3m'].includes(period)) {
    return res.status(400).json({ error: 'Некорректный срок аренды (ожидается 2w, 1m или 3m)' });
  }
  const book = db.prepare('SELECT * FROM books WHERE id = ?').get(book_id) as BookRow | undefined;
  if (!book || book.status !== 'available') {
    return res.status(404).json({ error: 'Книга не найдена или недоступна' });
  }
  if (book.copies_available < 1) {
    return res.status(409).json({ error: 'Все экземпляры книги сейчас в аренде' });
  }

  const priceMap: Record<RentalPeriod, number> = {
    '2w': book.price_rental_2w,
    '1m': book.price_rental_1m,
    '3m': book.price_rental_3m,
  };
  const rentalPeriod = period as RentalPeriod;
  const start = new Date();
  const end = addDays(start, RENTAL_DAYS[rentalPeriod]);

  const trx = db.transaction(() => {
    db.prepare('UPDATE books SET copies_available = copies_available - 1 WHERE id = ?').run(
      book.id
    );
    const info = db
      .prepare(
        `INSERT INTO transactions (user_id, book_id, type, rental_period, price_paid, start_date, end_date)
         VALUES (?, ?, 'rental', ?, ?, ?, ?)`
      )
      .run(
        req.user!.id,
        book.id,
        rentalPeriod,
        priceMap[rentalPeriod],
        start.toISOString(),
        end.toISOString()
      );
    return info.lastInsertRowid;
  });

  const id = trx();
  const transaction = db.prepare('SELECT * FROM transactions WHERE id = ?').get(id) as TransactionRow;
  res.status(201).json({ transaction: serializeTransaction(transaction) });
});

// GET /api/transactions/mine — current user's purchases/rentals
router.get('/mine', requireAuth, (req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT transactions.*, books.title, books.author, books.category
       FROM transactions JOIN books ON books.id = transactions.book_id
       WHERE transactions.user_id = ?
       ORDER BY transactions.created_at DESC`
    )
    .all(req.user!.id) as (TransactionRow & { title: string; author: string; category: string })[];

  res.json({
    transactions: rows.map((t) =>
      serializeTransaction(t, { book_title: t.title, book_author: t.author, book_category: t.category })
    ),
  });
});

// POST /api/transactions/:id/return — mark a rental as returned early (by the renter)
router.post('/:id/return', requireAuth, (req: Request, res: Response) => {
  const t = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as
    | TransactionRow
    | undefined;
  if (!t) return res.status(404).json({ error: 'Транзакция не найдена' });
  if (t.user_id !== req.user!.id) return res.status(403).json({ error: 'Недостаточно прав' });
  if (t.type !== 'rental' || t.returned) {
    return res.status(400).json({ error: 'Эта транзакция не является активной арендой' });
  }

  const trx = db.transaction(() => {
    db.prepare('UPDATE transactions SET returned = 1 WHERE id = ?').run(t.id);
    db.prepare('UPDATE books SET copies_available = copies_available + 1 WHERE id = ?').run(
      t.book_id
    );
  });
  trx();
  res.json({ ok: true });
});

// GET /api/transactions — admin only, view all transactions (e.g. to track rentals/sales)
router.get('/', requireAuth, requireAdmin, (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT transactions.*, books.title AS book_title, users.username
       FROM transactions
       JOIN books ON books.id = transactions.book_id
       JOIN users ON users.id = transactions.user_id
       ORDER BY transactions.created_at DESC`
    )
    .all();
  res.json({ transactions: rows });
});

export default router;
