import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Transaction } from '../types';

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('ru-RU');
}

export default function AdminTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .allTransactions()
      .then((data) => setTransactions(data.transactions))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="page">
      <h2>Админ-панель: покупки и аренда</h2>
      <p className="hint">
        <Link to="/admin">← Назад к списку книг</Link>
      </p>
      {loading && <p>Загрузка…</p>}
      {error && <p className="error-text">{error}</p>}
      <table className="admin-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Пользователь</th>
            <th>Книга</th>
            <th>Тип</th>
            <th>Период</th>
            <th>Сумма</th>
            <th>С</th>
            <th>По</th>
            <th>Статус</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>{t.id}</td>
              <td>{(t as unknown as { username?: string }).username ?? t.user_id}</td>
              <td>{t.book_title ?? t.book_id}</td>
              <td>{t.type === 'purchase' ? 'Покупка' : 'Аренда'}</td>
              <td>{t.rental_period ?? '—'}</td>
              <td>{t.price_paid.toLocaleString('ru-RU')} ₽</td>
              <td>{formatDate(t.start_date)}</td>
              <td>{formatDate(t.end_date)}</td>
              <td>{t.type === 'rental' ? (t.returned ? 'возвращена' : 'активна') : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
