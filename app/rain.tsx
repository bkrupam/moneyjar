import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, useWindowDimensions,
  TouchableOpacity, Animated, StatusBar, PanResponder,
  LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAppData } from '../hooks/useAppData';
import { useEarnings } from '../hooks/useEarnings';
import { PhysicsCanvas } from '../components/PhysicsCanvas';
import { SettingsModal } from '../components/SettingsModal';
import { COLORS } from '../constants';
import { scheduleDailyCollectNotification } from '../utils/notifications';

const SLIDE_THRESHOLD = 80;

export default function RainScreen() {
  const { width: screenWidth } = useWindowDimensions();
  const { data, update } = useAppData();
  const { earned, coinCount } = useEarnings(data);

  const [clearSignal, setClearSignal] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const [panelWidth, setPanelWidth] = useState(0);
  const [panelHeight, setPanelHeight] = useState(0);

  const celebOpacity = useRef(new Animated.Value(0)).current;
  const panX = useRef(new Animated.Value(0)).current;

  const collectingRef = useRef(false);
  const panelWidthRef = useRef(0);

  useEffect(() => { collectingRef.current = collecting; }, [collecting]);

  const handleCollect = useCallback(async () => {
    if (collectingRef.current) return;
    setCollecting(true);
    collectingRef.current = true;

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await update({ lastCollectedAt: Date.now() });

    setClearSignal(s => s + 1);

    setShowCelebration(true);
    Animated.sequence([
      Animated.timing(celebOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.delay(2200),
      Animated.timing(celebOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start(() => {
      setShowCelebration(false);
      setCollecting(false);
      collectingRef.current = false;
    });
  }, [update, celebOpacity]);

  const handleCollectRef = useRef(handleCollect);
  useEffect(() => { handleCollectRef.current = handleCollect; }, [handleCollect]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        !collectingRef.current &&
        Math.abs(gs.dx) > 8 &&
        Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5,

      onPanResponderMove: (_, gs) => {
        const clamped = Math.max(0, Math.min(gs.dx, panelWidthRef.current));
        panX.setValue(clamped);
      },

      onPanResponderRelease: (_, gs) => {
        const triggered = gs.dx > SLIDE_THRESHOLD || (gs.vx > 0.6 && gs.dx > 20);

        if (triggered && !collectingRef.current) {
          Animated.sequence([
            Animated.timing(panX, {
              toValue: panelWidthRef.current || 400,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(panX, { toValue: 0, duration: 0, useNativeDriver: true }),
          ]).start();
          handleCollectRef.current();
        } else {
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
        }
      },

      onPanResponderTerminate: () => {
        Animated.spring(panX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 10,
        }).start();
      },
    })
  ).current;

  const handleContentLayout = useCallback((e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) setContentHeight(h);
  }, []);

  const handlePanelLayout = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w > 0) {
      setPanelWidth(w);
      panelWidthRef.current = w;
    }
    if (h > 0) setPanelHeight(h);
  }, []);

  if (!data) return null;

  const { currency } = data;
  const formattedAmount = `${currency}${earned.toFixed(2)}`;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <View style={styles.content} onLayout={handleContentLayout}>

        {/* ── Amount text — behind coins ── */}
        <View style={[StyleSheet.absoluteFillObject, styles.amountLayer]} pointerEvents="none">
          <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
            {formattedAmount}
          </Text>
        </View>

        {/* ── Grid canvas — wait for panel measurement so notes land flush ── */}
        {contentHeight > 0 && panelHeight > 0 && (
          <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            <PhysicsCanvas
              coinCount={coinCount}
              width={screenWidth}
              height={contentHeight}
              clearSignal={clearSignal}
              currency={currency}
              panelHeight={panelHeight}
            />
          </View>
        )}

        {/* ── Gear icon ── */}
        <View style={styles.topBar} pointerEvents="box-none">
          <TouchableOpacity
            onPress={() => setShowSettings(true)}
            hitSlop={16}
            activeOpacity={0.6}
          >
            <Text style={styles.gearIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* ── Slide-to-collect panel — no drag handle, no chevrons ── */}
        <Animated.View
          style={[styles.collectPanel, { transform: [{ translateX: panX }] }]}
          onLayout={handlePanelLayout}
          {...panResponder.panHandlers}
        >
          <Text style={[styles.collectLabel, collecting && styles.collectLabelDim]}>
            {collecting ? 'Collecting...' : 'Collect my money'}
          </Text>
        </Animated.View>

      </View>

      {/* Celebration overlay */}
      {showCelebration && (
        <Animated.View
          style={[styles.celebration, { opacity: celebOpacity }]}
          pointerEvents="none"
        >
          <Text style={styles.celebEmoji}>🎉</Text>
          <Text style={styles.celebTitle}>Collected!</Text>
          <Text style={styles.celebSub}>Today's salary is yours</Text>
          <Text style={styles.celebAmount}>{formattedAmount}</Text>
        </Animated.View>
      )}

      {showSettings && (
        <SettingsModal
          visible={showSettings}
          data={data}
          onSave={patch => {
            update(patch);
            if (patch.notificationHour !== undefined)
              scheduleDailyCollectNotification(patch.notificationHour);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  content: { flex: 1 },

  amountLayer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  amount: {
    fontSize: 56,
    fontWeight: '700',
    color: '#828282',
    letterSpacing: -2,
    textAlign: 'center',
  },

  topBar: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: 48,
    paddingRight: 24,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  gearIcon: {
    fontSize: 20,
    color: '#636366',
  },

  collectPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#111111',
    paddingVertical: 20,
    paddingBottom: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  collectLabelDim: {
    color: '#636366',
  },

  celebration: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  celebEmoji: { fontSize: 64 },
  celebTitle: { fontSize: 36, fontWeight: '800', color: COLORS.textPrimary },
  celebSub: { fontSize: 15, color: COLORS.textSecondary },
  celebAmount: { fontSize: 44, fontWeight: '800', color: COLORS.accent, marginTop: 6 },
});
