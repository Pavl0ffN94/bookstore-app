import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import type { Book } from '../types';
import BookCard from '../components/BookCard';

export default function Catalog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || '';
  const author = searchParams.get('author') || '';
  const sort = searchParams.get('sort') || 'title';

  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [authors, setAuthors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .facets()
      .then((data) => {
        setCategories(data.categories);
        setAuthors(data.authors);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .listBooks({ category, author, sort })
      .then((data) => setBooks(data.books))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }, [category, author, sort]);

  function updateParam(key: string, value: string): void {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  return (
    <div className="page">
      <h2>Каталог книг</h2>
      <div className="filters">
        <label>
          Категория:
          <select value={category} onChange={(e) => updateParam('category', e.target.value)}>
            <option value="">Все</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          Автор:
          <select value={author} onChange={(e) => updateParam('author', e.target.value)}>
            <option value="">Все</option>
            {authors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label>
          Сортировка:
          <select value={sort} onChange={(e) => updateParam('sort', e.target.value)}>
            <option value="title">По названию</option>
            <option value="category">По категории</option>
            <option value="author">По автору</option>
            <option value="year">По году (сначала новые)</option>
            <option value="new">Сначала недавно добавленные</option>
          </select>
        </label>
      </div>

      {loading && <p>Загрузка…</p>}
      {error && <p className="error-text">{error}</p>}
      {!loading && books.length === 0 && <p>Книги не найдены.</p>}

      <div className="book-grid">
        {books.map((b) => (
          <BookCard key={b.id} book={b} />
        ))}
      </div>
    </div>
  );
}
