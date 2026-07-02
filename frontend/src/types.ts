export type UserRole = 'user' | 'admin';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export type BookStatus = 'available' | 'archived';

export interface Book {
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

export interface Transaction {
  id: number;
  user_id: number;
  book_id: number;
  type: TransactionType;
  rental_period: RentalPeriod | null;
  price_paid: number;
  start_date: string;
  end_date: string | null;
  returned: boolean;
  created_at: string;
  book_title?: string;
  book_author?: string;
  book_category?: string;
}

export interface AppNotification {
  id: number;
  user_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
}
