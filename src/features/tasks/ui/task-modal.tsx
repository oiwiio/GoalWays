import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { X, Flame, Circle, Moon } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Input } from '../../../shared/ui/input';
import { Button } from '../../../shared/ui/button';
import { DateField } from '../../../shared/ui/date-field';
import { ui } from '../../../shared/styles/ui';
import { todayISO, toDateOnly, validateDeadline } from '../../../shared/ui/date';
import { styles } from './task-modal.style';

interface TaskModalProps {
  visible: boolean;
  mode: 'create' | 'edit';
  task?: any;
  goalId: number;
  onClose: () => void;
  onSave: (goalId: number, taskData: any, taskId?: number) => void;
}

type Priority = 'LOW' | 'MEDIUM' | 'HIGH';

const PRIORITY_OPTIONS: { value: Priority; label: string; icon: LucideIcon }[] = [
  { value: 'HIGH', label: 'Высокий', icon: Flame },
  { value: 'MEDIUM', label: 'Средний', icon: Circle },
  { value: 'LOW', label: 'Низкий', icon: Moon },
];

export const TaskModal = ({ visible, mode, task, goalId, onClose, onSave }: TaskModalProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [deadline, setDeadline] = useState('');
  const [deadlineError, setDeadlineError] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [progress, setProgress] = useState('0');

  // Дата начала задачи: при редактировании сохраняем исходную, а не «сегодня»
  const startsAt =
    mode === 'edit' && task
      ? toDateOnly(task.startsAt) || toDateOnly(task.createdAt) || todayISO()
      : todayISO();

  useEffect(() => {
    if (task && mode === 'edit') {
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'MEDIUM');
      setDeadline(toDateOnly(task.deadline));
      setDeadlineError('');
      setEstimatedMinutes(task.estimatedMinutes?.toString() || '');
      setProgress(task.progress?.toString() || '0');
    }
  }, [task, mode]);

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setPriority('MEDIUM');
    setDeadline('');
    setDeadlineError('');
    setEstimatedMinutes('');
    setProgress('0');
    onClose();
  };

  const handleSave = () => {
    if (!title.trim()) {
      Alert.alert('Ошибка', 'Введите название задачи');
      return;
    }

    const dateErr = validateDeadline(
      startsAt,
      deadline,
      mode === 'create'
        ? 'Срок не может быть в прошлом'
        : 'Срок не может быть раньше даты начала задачи'
    );
    if (dateErr) {
      setDeadlineError(dateErr);
      Alert.alert('Ошибка', dateErr);
      return;
    }

    const progressNum = parseInt(progress, 10);
    if (isNaN(progressNum) || progressNum < 0 || progressNum > 100) {
      Alert.alert('Ошибка', 'Прогресс должен быть числом от 0 до 100');
      return;
    }

    const minutes = parseInt(estimatedMinutes, 10);
    if (isNaN(minutes) || minutes < 0) {
      Alert.alert('Ошибка', 'Время на задачу должно быть положительным числом');
      return;
    }

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      priority,
      deadline: deadline || null,
      estimatedMinutes: minutes,
      startsAt,
      progress: progressNum,
      status: 'IN_PROGRESS',
    };

    if (mode === 'edit' && task) {
      onSave(goalId, taskData, task.id);
    } else {
      onSave(goalId, taskData);
    }
    handleClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={handleClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.modalTitle}>
              {mode === 'create' ? 'Новая задача' : 'Редактировать задачу'}
            </Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={18} strokeWidth={1.75} color={ui.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Название */}
            <Input
              label="Название *"
              value={title}
              onChangeText={setTitle}
              placeholder="Введите название задачи"
              maxLength={50}
            />

            {/* Описание */}
            <Input
              label="Описание"
              value={description}
              onChangeText={setDescription}
              placeholder="Опишите задачу"
              multiline
              numberOfLines={3}
            />

            {/* Приоритет */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Приоритет</Text>
              <View style={styles.priorityContainer}>
                {PRIORITY_OPTIONS.map(({ value, label, icon: Icon }) => {
                  const active = priority === value;
                  return (
                    <TouchableOpacity
                      key={value}
                      style={[styles.priorityButton, active && styles.priorityButtonActive]}
                      onPress={() => setPriority(value)}
                      activeOpacity={0.8}
                    >
                      <Icon size={16} strokeWidth={1.75} color={active ? ui.text : ui.textMuted} />
                      <Text
                        style={[
                          styles.priorityButtonText,
                          active && styles.priorityButtonTextActive,
                        ]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Срок */}
            <DateField
              label="Срок"
              value={deadline}
              onChange={(v) => {
                setDeadline(v);
                setDeadlineError('');
              }}
              minimumDate={startsAt}
              clearable
              error={deadlineError}
            />

            {/* Время на задачу */}
            <Input
              label="Время на задачу (минут)"
              value={estimatedMinutes}
              onChangeText={setEstimatedMinutes}
              placeholder="60"
              keyboardType="numeric"
            />

            {/* Прогресс */}
            <Input
              label="Прогресс (0-100%)"
              value={progress}
              onChangeText={setProgress}
              placeholder="0"
              keyboardType="numeric"
            />
          </ScrollView>

          <View style={styles.buttonsContainer}>
            <Button
              title="Отмена"
              variant="secondary"
              onPress={handleClose}
              style={styles.buttonFlex}
            />
            <Button title="Сохранить" onPress={handleSave} style={styles.buttonFlex} />
          </View>
        </View>
      </View>
    </Modal>
  );
};