import React, { useEffect, useState, type FormEvent } from 'react';
import type { Book, BookStatus } from '../types';

export interface BookFormValues {
  title: string;
  author: string;
  category: string;
  year: number;
  price: number;
  price_rental_2w: number;
  price_rental_1m: number;
  price_rental_3m: number;
  copies_total: number;
  copies_available: number;
  status: BookStatus;
}

interface Props {
  initial?: Book | null;
  onSubmit: (values: BookFormValues) => Promise<void>;
  onCancel: () => void;
}

const EMPTY: BookFormValues = {
  title: '',
  author: '',
  category: '',
  year: new Date().getFullYear(),
  price: 0,
  price_rental_2w: 0,
  price_rental_1m: 0,
  price_rental_3m: 0,
  copies_total: 1,
  copies_available: 1,
  status: 'available',
};

export default function AdminBookForm({ initial, onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<BookFormValues>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initial) {
      setValues({
        title: initial.title,
        author: initial.author,
        category: initial.category,
        year: initial.year,
        price: initial.price,
        price_rental_2w: initial.price_rental_2w,
        price_rental_1m: initial.price_rental_1m,
        price_rental_3m: initial.price_rental_3m,
        copies_total: initial.copies_total,
        copies_available: initial.copies_available,
        status: initial.status,
      });
    } else {
      setValues(EMPTY);
    }
  }, [initial]);

  function update<K extends keyof BookFormValues>(key: K, value: BookFormValues[K]): void {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent): Promise<void> {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось сохранить книгу');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="post-form admin-book-form">
      <label>
        Название
        <input value={values.title} onChange={(e) => update('title', e.target.value)} required />
      </label>
      <label>
        Автор
        <input value={values.author} onChange={(e) => update('author', e.target.value)} required />
      </label>
      <label>
        Категория
        <input
          value={values.category}
          onChange={(e) => update('category', e.target.value)}
          required
        />
      </label>
      <label>
        Год издания
        <input
          type="number"
          value={values.year}
          onChange={(e) => update('year', Number(e.target.value))}
          required
        />
      </label>
      <label>
        Цена покупки, ₽
        <input
          type="number"
          step="0.01"
          value={values.price}
          onChange={(e) => update('price', Number(e.target.value))}
          required
        />
      </label>
      <label>
        Цена аренды на 2 недели, ₽
        <input
          type="number"
          step="0.01"
          value={values.price_rental_2w}
          onChange={(e) => update('price_rental_2w', Number(e.target.value))}
        />
      </label>
      <label>
        Цена аренды на 1 месяц, ₽
        <input
          type="number"
          step="0.01"
          value={values.price_rental_1m}
          onChange={(e) => update('price_rental_1m', Number(e.target.value))}
        />
      </label>
      <label>
        Цена аренды на 3 месяца, ₽
        <input
          type="number"
          step="0.01"
          value={values.price_rental_3m}
          onChange={(e) => update('price_rental_3m', Number(e.target.value))}
        />
      </label>
      <label>
        Всего экземпляров
        <input
          type="number"
          min={0}
          value={values.copies_total}
          onChange={(e) => update('copies_total', Number(e.target.value))}
        />
      </label>
      <label>
        Доступно сейчас
        <input
          type="number"
          min={0}
          value={values.copies_available}
          onChange={(e) => update('copies_available', Number(e.target.value))}
        />
      </label>
      <label>
        Статус
        <select
          value={values.status}
          onChange={(e) => update('status', e.target.value as BookStatus)}
        >
          <option value="available">Доступна</option>
          <option value="archived">В архиве (скрыта из каталога)</option>
        </select>
      </label>

      {error && <p className="error-text">{error}</p>}

      <div className="post-owner-actions">
        <button type="submit" disabled={submitting}>
          {submitting ? 'Сохраняем…' : 'Сохранить'}
        </button>
        <button type="button" className="danger" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  );
}
