export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type Role = 'ADMIN' | 'EMPLOYEE' | 'CUSTOMER';

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  role: Role;
  status: UserStatus;
  registrationStatus: RegistrationStatus;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface UserStats {
  activeUsers: number;
}

export interface AdminCreateUserRequest {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  role: Role;
  openAccount?: boolean;
  initialBalance?: number;
}
