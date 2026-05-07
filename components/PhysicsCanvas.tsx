import React, { useState, useRef, useCallback, useEffect } from 'react';
import { StyleSheet, Animated, Easing } from 'react-native';
import { Image } from 'expo-image';
import { useAccelerometer } from '../hooks/useAccelerometer';

interface Props {
  coinCount: number;
  width: number;
  height: number;
  clearSignal?: number;
  currency?: string;
  panelHeight?: number; // actual measured height of the collect button
}

// Wrappers are larger than the visible step so notes overlap heavily,
// hiding internal padding around the asset.
const NOTE_W = 92;
const NOTE_H = 76;
const STEP_X = 58;   // 34px horizontal overlap
const STEP_Y = 38;   // 38px vertical overlap (rows stack tightly)
const PANEL_OFFSET_FALLBACK = 90;
const MAX_NOTES = 220;

interface NoteItem {
  id: number;
  x: number;
  y: number;
  translateY: Animated.Value; // for the falling drop
  opacity: Animated.Value;
}

export function PhysicsCanvas({ coinCount, width, height, clearSignal, panelHeight }: Props) {
  const panelOffset = panelHeight ?? PANEL_OFFSET_FALLBACK;
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const notesRef = useRef<NoteItem[]>([]);
  const prevCoinCountRef = useRef(-1);
  const initialisedRef = useRef(false);
  const noteIdRef = useRef(0);
  const containerTranslateY = useRef(new Animated.Value(0)).current;

  const colsRef = useRef(0);
  const startXRef = useRef(0);

  useEffect(() => {
    if (width > 0) {
      const cols = Math.ceil(width / STEP_X) + 1;
      colsRef.current = cols;
      startXRef.current = (width - cols * STEP_X) / 2;
    }
  }, [width]);

  const getGridPosition = useCallback((idx: number) => {
    const cols = colsRef.current;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      x: startXRef.current + col * STEP_X,
      y: height - panelOffset - NOTE_H - row * STEP_Y,
    };
  }, [height, panelOffset]);

  const addNote = useCallback(() => {
    if (notesRef.current.length >= MAX_NOTES) return;

    const idx = notesRef.current.length;
    const { x, y } = getGridPosition(idx);

    // Drop from well above its target slot
    const dropDistance = y + NOTE_H + 80;
    const note: NoteItem = {
      id: noteIdRef.current++,
      x,
      y,
      translateY: new Animated.Value(-dropDistance),
      opacity: new Animated.Value(0),
    };

    notesRef.current = [...notesRef.current, note];
    setNotes([...notesRef.current]);

    // Fall: slow arc down with slight ease-in, then settle with a small bounce
    Animated.parallel([
      Animated.timing(note.opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(note.translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 32,
        friction: 10,
      }),
    ]).start();
  }, [getGridPosition]);

  const clearAllNotes = useCallback(() => {
    notesRef.current.forEach((note, i) => {
      Animated.parallel([
        Animated.timing(note.translateY, {
          toValue: height + 200,
          duration: 450,
          delay: i * 5,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(note.opacity, {
          toValue: 0,
          duration: 450,
          delay: i * 5,
          useNativeDriver: true,
        }),
      ]).start();
    });
    setTimeout(() => {
      notesRef.current = [];
      setNotes([]);
    }, 700);
  }, [height]);

  useEffect(() => {
    if (coinCount < 0 || width === 0) return;

    if (!initialisedRef.current) {
      const initial = Math.min(coinCount, MAX_NOTES);
      for (let i = 0; i < initial; i++) {
        setTimeout(() => addNote(), i * 25);
      }
      prevCoinCountRef.current = coinCount;
      initialisedRef.current = true;
      return;
    }

    const diff = coinCount - prevCoinCountRef.current;
    if (diff > 0) {
      const toAdd = Math.min(diff, MAX_NOTES - notesRef.current.length);
      for (let i = 0; i < Math.min(toAdd, 3); i++) {
        setTimeout(() => addNote(), i * 150);
      }
    }
    prevCoinCountRef.current = coinCount;
  }, [coinCount, width]);

  useEffect(() => {
    if (clearSignal && clearSignal > 0) {
      clearAllNotes();
      prevCoinCountRef.current = 0;
      initialisedRef.current = false;
    }
  }, [clearSignal]);

  const handleAccelerometer = useCallback((gy: number) => {
    const offset = (gy - 1) * 55;
    containerTranslateY.setValue(Math.max(-220, Math.min(80, offset)));
  }, [containerTranslateY]);

  useAccelerometer(handleAccelerometer);

  return (
    <Animated.View
      style={[styles.container, { width, height, transform: [{ translateY: containerTranslateY }] }]}
      pointerEvents="none"
    >
      {notes.map(note => (
        <Animated.View
          key={note.id}
          style={[
            styles.noteWrapper,
            {
              left: note.x,
              top: note.y,
              width: NOTE_W,
              height: NOTE_H,
              opacity: note.opacity,
              transform: [{ translateY: note.translateY }],
            },
          ]}
        >
          <Image
            source={require('../assets/money.png')}
            style={styles.noteImage}
            contentFit="contain"
          />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'visible',
  },
  noteWrapper: {
    position: 'absolute',
  },
  noteImage: {
    width: '100%',
    height: '100%',
  },
});
