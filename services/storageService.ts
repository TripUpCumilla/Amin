
import { AppState, EventStatus } from '../types.ts';

const STORAGE_KEY = 'tuc_management_data';

const DEFAULT_SETTINGS = {
  name: 'Trip up Cumilla',
  ownerName: 'Amena Akter Khiya',
  contact: '+880-1234567890',
  currency: '৳'
};

const INITIAL_STATE: AppState = {
  events: [],
  guests: [],
  expenses: [],
  funding: [],
  settings: DEFAULT_SETTINGS
};

export const loadData = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load storage data', e);
      return INITIAL_STATE;
    }
  }
  return INITIAL_STATE;
};

export const saveData = (state: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};
