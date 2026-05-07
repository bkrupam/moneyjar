import { useEffect } from 'react';
import { Accelerometer } from 'expo-sensors';

// Only provides Y-axis (up/down tilt). Left/right tilt is ignored.
export function useAccelerometer(onUpdate: (gy: number) => void) {
  useEffect(() => {
    Accelerometer.setUpdateInterval(40);

    const sub = Accelerometer.addListener(({ y }) => {
      // y ≈ -1 in normal portrait upright. Flip sign so gy=1 means "down" (normal gravity).
      const gy = -y;
      onUpdate(gy);
    });

    return () => sub.remove();
  }, [onUpdate]);
}
