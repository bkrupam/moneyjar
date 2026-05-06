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

// How far right the user must slide to trigger collect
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
  const [doorOpenRatio, setDoorOpenRatio] = useState(0);

  const celebOpacity = useRef(new Animated.Value(0)).current;
  // panX: tracks horizontal drag of the slide-to-collect panel
  const panX = useRef(new Animated.Value(0)).current;

  // Refs so PanResponder (created once at mount) can access latest values
  const collectingRef = useRef(false);
  const panelWidthRef = useRef(0);

  useEffect(() => { collectingRef.current = collecting; }, [collecting]);

  const handleCollect = useCallback(async () => {
    if (collectingRef.current) return;
    setCollecting(true);
    collectingRef.current = true;

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await update({ lastCollectedAt: Date.now() });

    // Open the door fully so coins fall through
    setDoorOpenRatio(1);

    // Wait for coins to fall through, then close door and clear
    setTimeout(() => {
      setClearSignal(s => s + 1);
      setDoorOpenRatio(0);
    }, 2000);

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

  // Stable ref so PanResponder always calls latest handleCollect
  const handleCollectRef = useRef(handleCollect);
  useEffect(() => { handleCollectRef.current = handleCollect; }, [handleCollect]);

  const panResponder = useRef(
    PanResponder.create({
      // Only intercept horizontal gestures (dx dominant, moving right)
      onMoveShouldSetPanResponder: (_, gs) =>
        !collectingRef.current &&
        Math.abs(gs.dx) > 8 &&
        Math.abs(gs.dx) > Math.abs(gs.dy) * 1.5,

      onPanResponderMove: (_, gs) => {
        // Only allow rightward drag, clamp to panel width
        const clamped = Math.max(0, Math.min(gs.dx, panelWidthRef.current));
        panX.setValue(clamped);
        // Update physics door in real-time as user drags
        const pw = panelWidthRef.current || 1;
        setDoorOpenRatio(clamped / pw);
      },

      onPanResponderRelease: (_, gs) => {
        const triggered =
          gs.dx > SLIDE_THRESHOLD ||
          (gs.vx > 0.6 && gs.dx > 20);

        if (triggered && !collectingRef.current) {
          // Fly the panel off to the right, then snap back
          Animated.sequence([
            Animated.timing(panX, {
              toValue: panelWidthRef.current || 400,
              duration: 220,
              useNativeDriver: true,
            }),
            Animated.timing(panX, { toValue: 0, duration: 0, useNativeDriver: true }),
          ]).start();
          handleCollectRef.current();
        } else {
          // Snap back with spring
          Animated.spring(panX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 10,
          }).start();
          // Close the door back
          setDoorOpenRatio(0);
        }
      },

      onPanResponderTerminate: () => {
        Animated.spring(panX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 10,
        }).start();
        setDoorOpenRatio(0);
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

  // Arrow opacity: fades out as user slides (feedback that they're close)
  const arrowOpacity = panX.interpolate({
    inputRange: [0, SLIDE_THRESHOLD],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <View style={styles.content} onLayout={handleContentLayout}>

        {/* ── 1. Amount text — absolute, BEHIND the coins ── */}
        <View style={[StyleSheet.absoluteFillObject, styles.amountLayer]} pointerEvents="none">
          <Text style={styles.amount} adjustsFontSizeToFit numberOfLines={1}>
            {formattedAmount}
          </Text>
        </View>

        {/* ── 2. Physics canvas — absoluteFill, coins fall from top ── */}
        {contentHeight > 0 && (
          <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
            <PhysicsCanvas
              coinCount={coinCount}
              width={screenWidth}
              height={contentHeight}
              clearSignal={clearSignal}
              currency={currency}
              doorOpenRatio={doorOpenRatio}
              panelHeight={panelHeight}
            />
          </View>
        )}

        {/* ── 3. Gear icon — top right, above canvas ── */}
        <View style={styles.topBar} pointerEvents="box-none">
          <TouchableOpacity
            onPress={() => setShowSettings(true)}
            hitSlop={16}
            activeOpacity={0.6}
          >
            <Text style={styles.gearIcon}>⚙</Text>
          </TouchableOpacity>
        </View>

        {/* ── 4. Slide-to-collect panel — absolute bottom, dragged sideways ── */}
        <Animated.View
          style={[styles.collectPanel, { transform: [{ translateX: panX }] }]}
          onLayout={handlePanelLayout}
          {...panResponder.panHandlers}
        >
          <View style={styles.dragHandle} />
          <View style={styles.collectRow}>
            <Animated.Text style={[styles.collectArrow, { opacity: arrowOpacity }]}>
              {'›'}
            </Animated.Text>
            <Text style={styles.collectLabel}>
              {collecting ? 'Collecting...' : 'Slide to collect'}
            </Text>
            <Animated.Text style={[styles.collectArrow, { opacity: arrowOpacity }]}>
              {'›'}
            </Animated.Text>
          </View>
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
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingBottom: 40,
    alignItems: 'center',
    gap: 8,
  },
  dragHandle: {
    width: 36,
    height: 4,
    backgroundColor: '#D1D1D6',
    borderRadius: 2,
    marginBottom: 4,
  },
  collectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  collectArrow: {
    fontSize: 24,
    color: '#C7C7CC',
    fontWeight: '300',
    lineHeight: 28,
  },
  collectLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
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
