import { Router, Request, Response } from 'express';
import db from '../db';
import { requireAuth } from '../middleware/auth';
import type { NotificationRow } from '../types';

const router = Router();

// GET /api/notifications — current user's notifications (newest first)
router.get('/', requireAuth, (req: Request, res: Response) => {
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(req.user!.id) as NotificationRow[];
  res.json({
    notifications: rows.map((n) => ({
      id: n.id,
      user_id: n.user_id,
      message: n.message,
      is_read: Boolean(n.is_read),
      created_at: n.created_at,
    })),
  });
});

// POST /api/notifications/:id/read — mark one notification as read
router.post('/:id/read', requireAuth, (req: Request, res: Response) => {
  const info = db
    .prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?')
    .run(req.params.id, req.user!.id);
  if (info.changes === 0) return res.status(404).json({ error: 'Уведомление не найдено' });
  res.json({ ok: true });
});

export default router;
