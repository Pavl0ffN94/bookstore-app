import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth';
import bookRoutes from './routes/books';
import transactionRoutes from './routes/transactions';
import notificationRoutes from './routes/notifications';
import { scheduleReminderJob } from './utils/reminders';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Маршрут не найден' }));

app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
);

const PORT = Number(process.env.PORT) || 4001;
app.listen(PORT, () => {
  console.log(`Book Store API listening on http://localhost:${PORT}`);
  scheduleReminderJob();
});
