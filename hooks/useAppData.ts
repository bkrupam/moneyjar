import { useState, useEffect, useCallback } from 'react';
import { AppData, loadData, saveData } from '../utils/storage';

export function useAppData() {
  const [data, setData] = useState<AppData | null>(null);

  useEffect(() => {
    loadData().then(setData);
  }, []);

  const update = useCallback(async (patch: Partial<AppData>) => {
    await saveData(patch);
    setData(prev => prev ? { ...prev, ...patch } : null);
  }, []);

  return { data, update };
}
