import cron from 'node-cron';
import db from '../db';
import type { TransactionRow } from '../types';

const REMINDER_WINDOW_DAYS = 2;

/**
 * Finds active rentals ending within REMINDER_WINDOW_DAYS and creates
 * an in-app notification for the renter (once per rental).
 */
export function sendUpcomingRentalReminders(): number {
  const windowEnd = new Date();
  windowEnd.setDate(windowEnd.getDate() + REMINDER_WINDOW_DAYS);

  const rows = db
    .prepare(
      `SELECT transactions.*, books.title AS book_title
       FROM transactions JOIN books ON books.id = transactions.book_id
       WHERE transactions.type = 'rental'
         AND transactions.returned = 0
         AND transactions.reminder_sent = 0
         AND transactions.end_date IS NOT NULL
         AND transactions.end_date <= ?`
    )
    .all(windowEnd.toISOString()) as (TransactionRow & { book_title: string })[];

  const insertNotification = db.prepare(
    'INSERT INTO notifications (user_id, message) VALUES (?, ?)'
  );
  const markSent = db.prepare('UPDATE transactions SET reminder_sent = 1 WHERE id = ?');

  const trx = db.transaction((items: typeof rows) => {
    for (const t of items) {
      const endDate = t.end_date ? new Date(t.end_date).toLocaleDateString('ru-RU') : '';
      insertNotification.run(
        t.user_id,
        `Напоминание: срок аренды книги «${t.book_title}» истекает ${endDate}. Не забудьте продлить или вернуть книгу.`
      );
      markSent.run(t.id);
    }
  });
  trx(rows);

  return rows.length;
}

/**
 * Finds rentals whose end_date has already passed and automatically
 * marks them as returned, releasing the copy back into availability.
 */
export function autoReturnExpiredRentals(): number {
  const now = new Date().toISOString();
  const rows = db
    .prepare(
      `SELECT * FROM transactions
       WHERE type = 'rental' AND returned = 0 AND end_date IS NOT NULL AND end_date < ?`
    )
    .all(now) as TransactionRow[];

  const markReturned = db.prepare('UPDATE transactions SET returned = 1 WHERE id = ?');
  const releaseCopy = db.prepare(
    'UPDATE books SET copies_available = copies_available + 1 WHERE id = ?'
  );
  const insertNotification = db.prepare(
    'INSERT INTO notifications (user_id, message) VALUES (?, ?)'
  );

  const trx = db.transaction((items: typeof rows) => {
    for (const t of items) {
      markReturned.run(t.id);
      releaseCopy.run(t.book_id);
      insertNotification.run(
        t.user_id,
        `Срок аренды книги (заказ №${t.id}) завершён, книга автоматически отмечена как возвращённая.`
      );
    }
  });
  trx(rows);

  return rows.length;
}

/**
 * Registers the periodic job. Runs once an hour in production;
 * also runs once immediately on startup so demo data gets processed right away.
 */
export function scheduleReminderJob(): void {
  sendUpcomingRentalReminders();
  autoReturnExpiredRentals();

  cron.schedule('0 * * * *', () => {
    const remindersSent = sendUpcomingRentalReminders();
    const autoReturned = autoReturnExpiredRentals();
    if (remindersSent > 0 || autoReturned > 0) {
      console.log(
        `[reminders] отправлено напоминаний: ${remindersSent}, автоматически возвращено: ${autoReturned}`
      );
    }
  });
}
