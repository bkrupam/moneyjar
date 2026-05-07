import { useState, useEffect } from 'react';
import { calcEarningsSince, coinsForAmount, canCollect } from '../utils/earnings';
import { AppData } from '../utils/storage';

export function useEarnings(data: AppData | null) {
  const [earned, setEarned] = useState(0);
  const [coinCount, setCoinCount] = useState(0);
  const [collectEnabled, setCollectEnabled] = useState(false);

  useEffect(() => {
    if (!data) return;

    const fromMs = data.lastCollectedAt ?? Date.now() - 1000; // if never collected, start now

    const tick = () => {
      const amount = calcEarningsSince(fromMs, data.monthlySalary);
      setEarned(amount);
      setCoinCount(coinsForAmount(amount, data.monthlySalary));
      setCollectEnabled(canCollect(amount, data.monthlySalary));
    };

    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [data]);

  return { earned, coinCount, collectEnabled };
}
