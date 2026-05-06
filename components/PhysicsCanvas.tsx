import React, { useState, useRef, useCallback, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { usePhysics, CoinBody } from '../hooks/usePhysics';
import { useAccelerometer } from '../hooks/useAccelerometer';
import { COIN_RADIUS } from '../constants';

interface Props {
  coinCount: number;
  width: number;
  height: number;
  clearSignal?: number;
  currency?: string;
  doorOpenRatio?: number; // 0 = closed, 1 = fully open
  panelHeight?: number;   // height of the collect panel (the "door")
}

const NOTE_W = 68;
const NOTE_H = 66;
const MAX_COINS = 200;

function MoneyNote() {
  return (
    <Image 
      source={require('../assets/money.png')} 
      style={{ width: '100%', height: '100%' }} 
      contentFit="contain"
    />
  );
}

export function PhysicsCanvas({ coinCount, width, height, clearSignal, doorOpenRatio = 0, panelHeight = 0 }: Props) {
  const [coins, setCoins] = useState<CoinBody[]>([]);
  const prevCoinCount = useRef(-1);
  const initialised = useRef(false);

  const handleUpdate = useCallback((bodies: CoinBody[]) => {
    setCoins(bodies.slice());
  }, []);

  const { addCoin, setGravity, clearCoins, setDoorOpen } = usePhysics({
    width,
    height,
    coinWidth: 34, // Tighter width to allow horizontal overlap
    coinHeight: 24, // Tighter height to allow vertical overlap
    onUpdate: handleUpdate,
    panelHeight,
  });

  // Sync door open ratio to the physics engine
  useEffect(() => {
    setDoorOpen(doorOpenRatio);
  }, [doorOpenRatio, setDoorOpen]);

  useEffect(() => {
    if (coinCount < 0 || width === 0) return;

    if (!initialised.current) {
      const initial = Math.min(coinCount, MAX_COINS);
      for (let i = 0; i < initial; i++) {
        addCoin();
      }
      prevCoinCount.current = coinCount;
      initialised.current = true;
      return;
    }

    const diff = Math.min(coinCount - prevCoinCount.current, MAX_COINS - coins.length);
    if (diff > 0) {
      for (let i = 0; i < Math.min(diff, 3); i++) {
        setTimeout(() => addCoin(), i * 150);
      }
    }
    prevCoinCount.current = coinCount;
  }, [coinCount, width]);

  useEffect(() => {
    if (clearSignal && clearSignal > 0) {
      clearCoins();
      prevCoinCount.current = 0;
      initialised.current = false;
    }
  }, [clearSignal]);

  const handleAccelerometer = useCallback((gx: number, gy: number) => {
    setGravity(gx, gy);
  }, [setGravity]);

  useAccelerometer(handleAccelerometer);

  return (
    <View style={{ width, height }}>
      {coins.map(coin => (
        <View
          key={coin.id}
          pointerEvents="none"
          style={[
            styles.noteWrapper,
            {
              left: coin.x - NOTE_W / 2,
              top: coin.y - NOTE_H / 2,
              width: NOTE_W,
              height: NOTE_H,
              transform: [{ rotate: `${coin.angle}rad` }],
            },
          ]}
        >
          <MoneyNote />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  noteWrapper: {
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 3,
    elevation: 4,
  },
});
