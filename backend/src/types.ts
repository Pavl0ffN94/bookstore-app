export type UserRole = 'user' | 'admin';

export interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type BookStatus = 'available' | 'archived';

export interface BookRow {
  id: number;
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
  created_at: string;
  updated_at: string;
}

export type TransactionType = 'purchase' | 'rental';
export type RentalPeriod = '2w' | '1m' | '3m';

export interface TransactionRow {
  id: number;
  user_id: number;
  book_id: number;
  type: TransactionType;
  rental_period: RentalPeriod | null;
  price_paid: number;
  start_date: string;
  end_date: string | null;
  returned: 0 | 1;
  reminder_sent: 0 | 1;
  created_at: string;
}

export interface NotificationRow {
  id: number;
  user_id: number;
  message: string;
  is_read: 0 | 1;
  created_at: string;
}

export interface AuthPayload {
  id: number;
  username: string;
  role: UserRole;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
