import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Check, Flame, Circle, Moon, Calendar, Clock } from 'lucide-react-native';
import { ui } from '../../../shared/styles/ui';
import { taskItemStyles as styles } from './task-item.styles';

interface TaskItemProps {
  task: any;
  onPress: (task: any) => void;
  /** Если передан — слева показывается чекбокс «выполнено» */
  onToggleComplete?: (task: any) => void;
}

// 45 -> «45 мин», 90 -> «1 ч 30 мин», 120 -> «2 ч»
export const formatMinutes = (minutes?: number | null): string => {
  if (minutes == null || isNaN(Number(minutes))) return '—';
  const m = Number(minutes);
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} ч ${rest} мин` : `${h} ч`;
};

export const TaskItem = ({ task, onPress, onToggleComplete }: TaskItemProps) => {
  const isDone = String(task.status ?? '').toUpperCase() === 'COMPLETED';
  const progress = Number(task.progress ?? 0);

  const renderPriorityIcon = () => {
    const props = { size: 16, strokeWidth: 1.75, color: ui.textMuted };
    switch (String(task.priority ?? '').trim().toUpperCase()) {
      case 'HIGH':
        return <Flame {...props} color={ui.warning} />;
      case 'LOW':
        return <Moon {...props} />;
      default:
        return <Circle {...props} />;
    }
  };

  return (
    <TouchableOpacity style={styles.container} activeOpacity={0.8} onPress={() => onPress(task)}>
      {onToggleComplete ? (
        <TouchableOpacity
          style={[styles.checkbox, isDone && styles.checkboxDone]}
          onPress={() => onToggleComplete(task)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
        >
          {isDone ? <Check size={16} strokeWidth={2.5} color={ui.text} /> : null}
        </TouchableOpacity>
      ) : null}

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.priorityIcon}>{renderPriorityIcon()}</View>
          <Text style={[styles.title, isDone && styles.titleDone]} numberOfLines={1}>
            {task.title}
          </Text>
        </View>

        {task.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.footer}>
          <View style={styles.meta}>
            <Calendar size={12} strokeWidth={1.75} color={ui.textMuted} />
            <Text style={styles.metaText}>
              {task.deadline ? new Date(task.deadline).toLocaleDateString('ru-RU') : '—'}
            </Text>
          </View>
          <View style={styles.meta}>
            <Clock size={12} strokeWidth={1.75} color={ui.textMuted} />
            <Text style={styles.metaText}>{formatMinutes(task.estimatedMinutes)}</Text>
          </View>
          <Text style={styles.progress}>{isDone ? 100 : progress}%</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};