
export enum EventStatus {
  UPCOMING = 'Upcoming',
  ONGOING = 'Ongoing',
  COMPLETED = 'Completed'
}

export enum ExpenseCategory {
  TRANSPORT = 'Transport',
  HOTEL = 'Hotel',
  FOOD = 'Food',
  GUIDE = 'Guide',
  OTHER = 'Other'
}

export interface TourEvent {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  host: string;
  totalSeats: number;
  status: EventStatus;
}

export interface Guest {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  address: string;
  seatCount: number;
  packagePrice: number;
  paidAmount: number;
}

export interface Expense {
  id: string;
  eventId?: string; // Optional if it's a general business expense
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
}

export interface Funding {
  id: string;
  eventId?: string;
  source: string;
  amount: number;
  date: string;
}

export interface AgencySettings {
  name: string;
  ownerName: string;
  contact: string;
  currency: string;
}

export interface AppState {
  events: TourEvent[];
  guests: Guest[];
  expenses: Expense[];
  funding: Funding[];
  settings: AgencySettings;
}
