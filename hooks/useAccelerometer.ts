import { useEffect } from 'react';
import { Accelerometer } from 'expo-sensors';

export function useAccelerometer(onUpdate: (gx: number, gy: number) => void) {
  useEffect(() => {
    Accelerometer.setUpdateInterval(40); // ~25fps for gravity updates

    const sub = Accelerometer.addListener(({ x, y }) => {
      // x: left/right tilt  (x > 0 = right edge down → coins go right)
      // y: when held portrait upright, y ≈ -1. Tilting top away → y toward 0
      // Map to Matter.js gravity vector:
      //   gravityX = x * scale  (positive = coins go right)
      //   gravityY = -y * scale (y is inverted: portrait y=-1 means real "down")
      const gx = x * 2.5;
      const gy = Math.max(0.4, -y * 2.5); // always some downward pull
      onUpdate(gx, gy);
    });

    return () => sub.remove();
  }, [onUpdate]);
}
