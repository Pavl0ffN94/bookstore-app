import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    api
      .notifications()
      .then((data) => setUnread(data.notifications.filter((n) => !n.is_read).length))
      .catch(() => setUnread(0));
  }, [user]);

  function handleLogout(): void {
    logout();
    navigate('/');
  }

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/">📚 Книжный магазин</Link>
      </div>
      <div className="navbar-links">
        <Link to="/">Каталог</Link>
        {user && <Link to="/my-library">Моя библиотека</Link>}
        {user && (
          <Link to="/notifications">
            Уведомления{unread > 0 ? ` (${unread})` : ''}
          </Link>
        )}
        {user?.role === 'admin' && <Link to="/admin">Админ-панель</Link>}
      </div>
      <div className="navbar-auth">
        {user ? (
          <>
            <span className="navbar-username">
              {user.username} {user.role === 'admin' ? '(админ)' : ''}
            </span>
            <button onClick={handleLogout}>Выйти</button>
          </>
        ) : (
          <>
            <Link to="/login">Войти</Link>
            <Link to="/register">Регистрация</Link>
          </>
        )}
      </div>
    </nav>
  );
}
