export type UserStatus = 'ATTIVO' | 'SOSPESO' | 'CHIUSO';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  role: string;
  status: UserStatus;
  registrationStatus: RegistrationStatus;
  createdAt: string;
}

export interface UserStats {
  activeUsers: number;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
