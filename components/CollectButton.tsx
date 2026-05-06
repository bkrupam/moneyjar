import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';

interface Props {
  enabled: boolean;
  onCollect: () => void;
  loading?: boolean;
}

export function CollectButton({ enabled, onCollect, loading }: Props) {
  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={styles.button}
        onPress={enabled ? onCollect : undefined}
        activeOpacity={enabled ? 0.5 : 1}
      >
        {loading ? (
          <Text style={styles.label}>Collecting...</Text>
        ) : (
          <Text style={[styles.label, !enabled && styles.labelDisabled]}>
            Collect my money
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'center',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    letterSpacing: 0,
  },
  labelDisabled: {
    color: '#C7C7CC',
  },
});
