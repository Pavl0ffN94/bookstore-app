import React, { useEffect, useState } from 'react';
import { api } from '../api';
import type { AppNotification } from '../types';

export default function Notifications() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  function load(): void {
    api
      .notifications()
      .then((data) => setItems(data.notifications))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function markRead(id: number): Promise<void> {
    await api.markNotificationRead(id);
    load();
  }

  if (loading) return <div className="page">Загрузка…</div>;

  return (
    <div className="page">
      <h2>Уведомления</h2>
      <p className="hint">
        Здесь появляются автоматические напоминания о скором окончании срока аренды и о
        завершённых арендах.
      </p>
      {items.length === 0 && <p>Уведомлений пока нет.</p>}
      <ul className="notification-list">
        {items.map((n) => (
          <li key={n.id} className={n.is_read ? 'notification-read' : 'notification-unread'}>
            <p>{n.message}</p>
            <span className="comment-date">{new Date(n.created_at).toLocaleString('ru-RU')}</span>
            {!n.is_read && (
              <button className="link-button" onClick={() => markRead(n.id)}>
                отметить прочитанным
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
