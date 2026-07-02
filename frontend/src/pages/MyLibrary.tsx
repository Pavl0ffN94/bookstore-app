import React, { useEffect, useState } from 'react';
import { api } from '../api';
import type { Transaction } from '../types';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ru-RU');
}

export default function MyLibrary() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load(): void {
    api
      .myTransactions()
      .then((data) => setTransactions(data.transactions))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleReturn(id: number): Promise<void> {
    try {
      await api.returnRental(id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось вернуть книгу');
    }
  }

  const purchases = transactions.filter((t) => t.type === 'purchase');
  const rentals = transactions.filter((t) => t.type === 'rental');

  if (loading) return <div className="page">Загрузка…</div>;

  return (
    <div className="page">
      <h2>Моя библиотека</h2>
      {error && <p className="error-text">{error}</p>}

      <h3>Купленные книги</h3>
      {purchases.length === 0 && <p>Пока нет купленных книг.</p>}
      <ul className="transaction-list">
        {purchases.map((t) => (
          <li key={t.id} className="transaction-item">
            <strong>{t.book_title}</strong> — {t.book_author} ({formatDate(t.start_date)}) ·{' '}
            {t.price_paid.toLocaleString('ru-RU')} ₽
          </li>
        ))}
      </ul>

      <h3>Аренда</h3>
      {rentals.length === 0 && <p>Пока нет активной или прошлой аренды.</p>}
      <ul className="transaction-list">
        {rentals.map((t) => (
          <li key={t.id} className="transaction-item">
            <strong>{t.book_title}</strong> — {t.book_author}
            <br />
            С {formatDate(t.start_date)} по {formatDate(t.end_date)} ·{' '}
            {t.price_paid.toLocaleString('ru-RU')} ₽ ·{' '}
            {t.returned ? 'возвращена' : 'активна'}
            {!t.returned && (
              <>
                {' '}
                <button className="link-button" onClick={() => handleReturn(t.id)}>
                  вернуть досрочно
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
