import React, { useState } from 'react';
import {
  Modal, View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { COLORS } from '../constants';
import { AppData } from '../utils/storage';

const CURRENCIES = ['₹', '$', '€', '£', '¥'];

interface Props {
  visible: boolean;
  data: AppData;
  onSave: (patch: Partial<AppData>) => void;
  onClose: () => void;
}

export function SettingsModal({ visible, data, onSave, onClose }: Props) {
  const [salary, setSalary] = useState(String(data.monthlySalary));
  const [currency, setCurrency] = useState(data.currency);
  const [notifHour, setNotifHour] = useState(String(data.notificationHour));

  const handleSave = () => {
    const parsed = parseInt(salary, 10);
    const hour = Math.min(23, Math.max(0, parseInt(notifHour, 10) || 18));
    if (!isNaN(parsed) && parsed > 0) {
      onSave({ monthlySalary: parsed, currency, notificationHour: hour });
    }
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>Settings</Text>
            <TouchableOpacity onPress={onClose} hitSlop={12}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Currency</Text>
            <View style={styles.currencyRow}>
              {CURRENCIES.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.currencyBtn, currency === c && styles.currencySelected]}
                  onPress={() => setCurrency(c)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.currencyText, currency === c && styles.currencyTextSelected]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { marginTop: 24 }]}>Monthly salary</Text>
            <TextInput
              style={styles.input}
              value={salary}
              onChangeText={setSalary}
              keyboardType="numeric"
              placeholder="85000"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={[styles.label, { marginTop: 24 }]}>Notification hour (0–23)</Text>
            <TextInput
              style={styles.input}
              value={notifHour}
              onChangeText={setNotifHour}
              keyboardType="numeric"
              placeholder="18"
              placeholderTextColor={COLORS.textMuted}
            />
            <Text style={styles.hint}>e.g. 18 = 6:00 PM daily reminder</Text>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
              <Text style={styles.saveBtnText}>Save changes</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  sheet: {
    backgroundColor: '#111111',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    maxHeight: '85%',
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: '#3A3A3C',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  title: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  cancel: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '500' },

  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  hint: { fontSize: 12, color: COLORS.textMuted, marginTop: 6, marginBottom: 4 },

  currencyRow: { flexDirection: 'row', gap: 10 },
  currencyBtn: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencySelected: { backgroundColor: '#00FFD0', borderColor: '#00FFD0' },
  currencyText: { fontSize: 20, color: COLORS.textSecondary },
  currencyTextSelected: { color: '#000', fontWeight: '700' },

  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -1,
  },

  saveBtn: {
    backgroundColor: '#00FFD0',
    borderRadius: 16,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: '#000' },
});
