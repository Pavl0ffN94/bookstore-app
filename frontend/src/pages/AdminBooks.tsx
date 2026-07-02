import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { Book } from '../types';
import AdminBookForm, { type BookFormValues } from '../components/AdminBookForm';

export default function AdminBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Book | null>(null);
  const [showForm, setShowForm] = useState(false);

  function load(): void {
    setLoading(true);
    api
      .listBooks({ sort: 'title' })
      .then((data) => setBooks(data.books))
      .catch((err) => setError(err instanceof Error ? err.message : 'Ошибка загрузки'))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function startCreate(): void {
    setEditing(null);
    setShowForm(true);
  }

  function startEdit(book: Book): void {
    setEditing(book);
    setShowForm(true);
  }

  async function handleSubmit(values: BookFormValues): Promise<void> {
    if (editing) {
      await api.updateBook(editing.id, values);
    } else {
      await api.createBook(values);
    }
    setShowForm(false);
    setEditing(null);
    load();
  }

  async function handleDelete(book: Book): Promise<void> {
    if (!window.confirm(`Удалить книгу «${book.title}»?`)) return;
    await api.deleteBook(book.id);
    load();
  }

  return (
    <div className="page">
      <h2>Админ-панель: книги</h2>
      <p className="hint">
        <Link to="/admin/transactions">Посмотреть все покупки и аренды →</Link>
      </p>

      {!showForm && <button onClick={startCreate}>Добавить книгу</button>}

      {showForm && (
        <AdminBookForm
          initial={editing}
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}

      {loading && <p>Загрузка…</p>}
      {error && <p className="error-text">{error}</p>}

      <table className="admin-table">
        <thead>
          <tr>
            <th>Название</th>
            <th>Автор</th>
            <th>Категория</th>
            <th>Год</th>
            <th>Цена</th>
            <th>Экземпляры</th>
            <th>Статус</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {books.map((b) => (
            <tr key={b.id}>
              <td>{b.title}</td>
              <td>{b.author}</td>
              <td>{b.category}</td>
              <td>{b.year}</td>
              <td>{b.price.toLocaleString('ru-RU')} ₽</td>
              <td>
                {b.copies_available}/{b.copies_total}
              </td>
              <td>{b.status === 'available' ? 'Доступна' : 'В архиве'}</td>
              <td>
                <button className="link-button" onClick={() => startEdit(b)}>
                  редактировать
                </button>{' '}
                <button className="link-button" onClick={() => handleDelete(b)}>
                  удалить
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
