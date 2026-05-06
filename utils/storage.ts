import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AppData {
  monthlySalary: number;
  currency: string;
  lastCollectedAt: number | null;
  notificationHour: number;
  configured: boolean;
}

const KEY = 'moneyjar_data';

const DEFAULTS: AppData = {
  monthlySalary: 85000,
  currency: '₹',
  lastCollectedAt: null,
  notificationHour: 18,
  configured: false,
};

export async function loadData(): Promise<AppData> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

export async function saveData(data: Partial<AppData>): Promise<void> {
  try {
    const current = await loadData();
    await AsyncStorage.setItem(KEY, JSON.stringify({ ...current, ...data }));
  } catch {}
}
