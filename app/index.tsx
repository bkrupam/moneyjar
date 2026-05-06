import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppData } from '../hooks/useAppData';
import { ConfigureSheet } from '../components/ConfigureSheet';
import { requestPermissions } from '../utils/notifications';

export default function LandingScreen() {
  const router = useRouter();
  const { data, update } = useAppData();
  const [showConfigure, setShowConfigure] = useState(false);

  useEffect(() => {
    if (data?.configured) {
      router.replace('/rain');
    }
  }, [data?.configured]);

  if (!data || data.configured) return null;

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      <View style={styles.content}>
        <Text style={styles.brand}>MoneyJar</Text>
        <Text style={styles.headline}>{'Claim Your\nMoney In\nReal Time'}</Text>
      </View>

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.configureBtn}
          onPress={() => setShowConfigure(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.configureBtnText}>Configure</Text>
        </TouchableOpacity>
      </View>

      <ConfigureSheet
        visible={showConfigure}
        onSave={async patch => {
          await update(patch);
          await requestPermissions();
          router.replace('/rain');
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },

  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 16,
  },
  brand: {
    fontSize: 14,
    fontWeight: '500',
    color: '#636366',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  headline: {
    fontSize: 54,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 60,
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
  },

  footer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  configureBtn: {
    backgroundColor: '#00FFD0',
    borderRadius: 20,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  configureBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#000',
  },
});
