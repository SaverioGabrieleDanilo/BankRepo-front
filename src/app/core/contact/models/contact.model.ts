export interface Contact {
  id: number;
  name: string;
  surname: string;
  iban: string;
  email: string | null;
  note: string | null;
  createdAt: string;
}

export interface CreateContactRequest {
  name: string;
  surname: string;
  iban: string;
  email?: string;
  note?: string;
}
