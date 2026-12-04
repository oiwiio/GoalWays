import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  Platform,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, X } from 'lucide-react-native';
import { ui } from '../styles/ui';
import { formatDateRu, parseISODate, toDateOnly, toISODate } from '../ui/date';

interface DateFieldProps {
  label?: string;
  /** 'ГГГГ-ММ-ДД' или пустая строка */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  /** 'ГГГГ-ММ-ДД' */
  minimumDate?: string;
  /** 'ГГГГ-ММ-ДД' */
  maximumDate?: string;
  /** Показывать кнопку очистки (для необязательных дат) */
  clearable?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Поле выбора даты: выглядит как Input, по нажатию открывает системный календарь
export const DateField = ({
  label,
  value,
  onChange,
  placeholder = 'Выберите дату',
  error,
  minimumDate,
  maximumDate,
  clearable = false,
  style,
}: DateFieldProps) => {
  const [show, setShow] = useState(false);
  const [temp, setTemp] = useState<Date>(new Date());

  const min = parseISODate(minimumDate) ?? undefined;
  const max = parseISODate(maximumDate) ?? undefined;
  const hasValue = !!parseISODate(value);

  const getInitialDate = () => {
    const current = parseISODate(value);
    if (current) return current;
    const today = new Date();
    if (min && today < min) return min;
    if (max && today > max) return max;
    return today;
  };

  const open = () => {
    setTemp(getInitialDate());
    setShow(true);
  };

  const confirmIOS = () => {
    onChange(toISODate(temp));
    setShow(false);
  };

  return (
    <View style={[styles.container, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <TouchableOpacity
        style={[styles.field, !!error && styles.fieldError]}
        onPress={open}
        activeOpacity={0.7}
      >
        <Text style={[styles.value, !hasValue && styles.placeholder]} numberOfLines={1}>
          {hasValue ? formatDateRu(toDateOnly(value)) : placeholder}
        </Text>
        {clearable && hasValue ? (
          <TouchableOpacity
            onPress={() => onChange('')}
            style={styles.clear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={18} strokeWidth={1.75} color={ui.textMuted} />
          </TouchableOpacity>
        ) : null}
        <Calendar size={20} strokeWidth={1.75} color={ui.text} />
      </TouchableOpacity>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* Android: системный диалог */}
      {show && Platform.OS === 'android' && (
        <DateTimePicker
          value={temp}
          mode="date"
          minimumDate={min}
          maximumDate={max}
          onChange={(event, date) => {
            setShow(false);
            if (event.type === 'set' && date) {
              onChange(toISODate(date));
            }
          }}
        />
      )}

      {/* iOS: шторка с барабаном */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={show}
          transparent
          animationType="slide"
          onRequestClose={() => setShow(false)}
        >
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setShow(false)}>
                  <Text style={styles.sheetCancel}>Отмена</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmIOS}>
                  <Text style={styles.sheetDone}>Готово</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={temp}
                mode="date"
                display="spinner"
                locale="ru-RU"
                themeVariant="dark"
                textColor={ui.text}
                minimumDate={min}
                maximumDate={max}
                onChange={(_, date) => {
                  if (date) setTemp(date);
                }}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 10,
    color: ui.text,
    marginBottom: 8,
  },
  field: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: ui.card,
  },
  fieldError: {
    borderColor: ui.danger,
  },
  value: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: ui.text,
  },
  placeholder: {
    fontWeight: '400',
    color: ui.textMuted,
  },
  clear: {
    marginRight: 12,
  },
  error: {
    marginTop: 6,
    fontSize: 10,
    color: ui.danger,
  },

  // iOS-шторка
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    paddingBottom: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: ui.background,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 4,
  },
  sheetCancel: {
    fontSize: 14,
    color: ui.textMuted,
  },
  sheetDone: {
    fontSize: 14,
    fontWeight: '700',
    color: ui.text,
  },
});
