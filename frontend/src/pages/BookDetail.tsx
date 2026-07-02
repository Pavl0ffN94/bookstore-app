import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useAuth } from '../context/AuthContext';
import type { Book, RentalPeriod } from '../types';

const PERIOD_LABELS: Record<RentalPeriod, string> = {
  '2w': '2 недели',
  '1m': '1 месяц',
  '3m': '3 месяца',
};

export default function BookDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function load(): void {
    if (!id) return;
    setLoading(true);
    api
      .getBook(id)
      .then((data) => setBook(data.book))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }

  useEffect(load, [id]);

  async function handlePurchase(): Promise<void> {
    if (!book) return;
    if (!user) return navigate('/login');
    setSubmitting(true);
    setActionMessage('');
    try {
      await api.purchase(book.id);
      setActionMessage('Книга успешно куплена! Посмотреть покупку можно в разделе «Моя библиотека».');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось совершить покупку');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRent(period: RentalPeriod): Promise<void> {
    if (!book) return;
    if (!user) return navigate('/login');
    setSubmitting(true);
    setActionMessage('');
    try {
      await api.rent(book.id, period);
      setActionMessage(`Книга взята в аренду на срок: ${PERIOD_LABELS[period]}.`);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Не удалось оформить аренду');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <div className="page">Загрузка…</div>;
  if (error) return <div className="page error-text">{error}</div>;
  if (!book) return null;

  return (
    <div className="page">
      <h2>{book.title}</h2>
      <p className="book-card-meta">
        {book.author} · {book.category} · {book.year} год
      </p>
      <p>Цена покупки: <strong>{book.price.toLocaleString('ru-RU')} ₽</strong></p>
      <p>
        В наличии для аренды: {book.copies_available} из {book.copies_total}
      </p>

      {actionMessage && <p className="success-text">{actionMessage}</p>}

      <div className="purchase-actions">
        <button onClick={handlePurchase} disabled={submitting}>
          Купить за {book.price.toLocaleString('ru-RU')} ₽
        </button>
      </div>

      <h3>Аренда</h3>
      <div className="rental-options">
        {(['2w', '1m', '3m'] as RentalPeriod[]).map((period) => {
          const priceMap: Record<RentalPeriod, number> = {
            '2w': book.price_rental_2w,
            '1m': book.price_rental_1m,
            '3m': book.price_rental_3m,
          };
          return (
            <button
              key={period}
              onClick={() => handleRent(period)}
              disabled={submitting || book.copies_available < 1}
            >
              {PERIOD_LABELS[period]} — {priceMap[period].toLocaleString('ru-RU')} ₽
            </button>
          );
        })}
      </div>
      {book.copies_available < 1 && (
        <p className="error-text">Все экземпляры книги сейчас в аренде.</p>
      )}
    </div>
  );
}
