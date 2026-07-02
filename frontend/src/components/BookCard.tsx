import React from 'react';
import { Link } from 'react-router-dom';
import type { Book } from '../types';

export default function BookCard({ book }: { book: Book }) {
  return (
    <div className="book-card">
      <Link to={`/books/${book.id}`} className="book-card-title">
        {book.title}
      </Link>
      <p className="book-card-meta">
        {book.author} · {book.category} · {book.year}
      </p>
      <p className="book-card-price">
        Цена: {book.price.toLocaleString('ru-RU')} ₽ · Аренда от{' '}
        {Math.min(book.price_rental_2w, book.price_rental_1m, book.price_rental_3m).toLocaleString(
          'ru-RU'
        )}{' '}
        ₽
      </p>
      <p className={book.copies_available > 0 ? 'in-stock' : 'out-of-stock'}>
        {book.copies_available > 0
          ? `В наличии для аренды: ${book.copies_available} из ${book.copies_total}`
          : 'Все экземпляры сейчас в аренде'}
      </p>
    </div>
  );
}
