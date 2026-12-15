import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, Switch } from 'react-native';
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

const REQUIRED = 'Обязательное поле';

const PRIORITY_OPTIONS: { value: Priority; label: string; icon: LucideIcon }[] = [
  { value: 'HIGH', label: 'Высокий', icon: Flame },
  { value: 'MEDIUM', label: 'Средний', icon: Circle },
  { value: 'LOW', label: 'Низкий', icon: Moon },
];

export const TaskModal = ({ visible, mode, task, goalId, onClose, onSave }: TaskModalProps) => {
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [deadline, setDeadline] = useState('');
  const [deadlineError, setDeadlineError] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [minutesError, setMinutesError] = useState('');
  const [progress, setProgress] = useState('0');

  // Задача считается выполненной, когда прогресс = 100
  const completed = progress === '100';

  // Дата начала задачи: при редактировании сохраняем исходную, а не «сегодня»
  const startsAt =
    mode === 'edit' && task
      ? toDateOnly(task.startsAt) || toDateOnly(task.createdAt) || todayISO()
      : todayISO();

  useEffect(() => {
    if (task && mode === 'edit') {
      const isDone = String(task.status).toUpperCase() === 'COMPLETED';
      setTitle(task.title || '');
      setDescription(task.description || '');
      setPriority(task.priority || 'MEDIUM');
      setDeadline(toDateOnly(task.deadline));
      setEstimatedMinutes(task.estimatedMinutes?.toString() || '');
      setProgress(isDone ? '100' : task.progress?.toString() || '0');
      setTitleError('');
      setDeadlineError('');
      setMinutesError('');
    }
  }, [task, mode]);

  const handleClose = () => {
    setTitle('');
    setDescription('');
    setPriority('MEDIUM');
    setDeadline('');
    setEstimatedMinutes('');
    setProgress('0');
    setTitleError('');
    setDeadlineError('');
    setMinutesError('');
    onClose();
  };

  // Только цифры, от 0 до 100
  const handleProgressChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    setProgress(digits === '' ? '' : String(Math.min(100, parseInt(digits, 10))));
  };

  const handleSave = () => {
    const minutes = parseInt(estimatedMinutes, 10);
    const progressNum = progress === '' ? 0 : parseInt(progress, 10);

    const nextTitleError = title.trim() ? '' : REQUIRED;
    const nextMinutesError = !estimatedMinutes.trim()
      ? REQUIRED
      : minutes > 0
      ? ''
      : 'Время должно быть больше нуля';
    const nextDeadlineError =
      validateDeadline(
        startsAt,
        deadline,
        mode === 'create'
          ? 'Срок не может быть в прошлом'
          : 'Срок не может быть раньше даты начала задачи'
      ) ?? '';

    setTitleError(nextTitleError);
    setMinutesError(nextMinutesError);
    setDeadlineError(nextDeadlineError);
    if (nextTitleError || nextMinutesError || nextDeadlineError) return;

    // Статус: 100% = выполнена (бэк считает прогресс цели по выполненным задачам)
    const previousStatus = String(task?.status ?? '').toUpperCase();
    const status = progressNum === 100
      ? 'COMPLETED'
      : mode === 'edit' && previousStatus && previousStatus !== 'COMPLETED'
      ? previousStatus
      : 'IN_PROGRESS';

    const taskData = {
      title: title.trim(),
      description: description.trim(),
      priority,
      deadline: deadline || null,
      estimatedMinutes: minutes,
      startsAt,
      progress: progressNum,
      status,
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
              onChangeText={(text) => {
                setTitle(text);
                setTitleError('');
              }}
              placeholder="Введите название задачи"
              maxLength={50}
              error={titleError}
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
              label="Время на задачу (минут) *"
              value={estimatedMinutes}
              onChangeText={(text) => {
                setEstimatedMinutes(text.replace(/\D/g, ''));
                setMinutesError('');
              }}
              placeholder="60"
              keyboardType="number-pad"
              error={minutesError}
            />

            {/* Прогресс */}
            <Input
              label="Прогресс (0-100%)"
              value={progress}
              onChangeText={handleProgressChange}
              placeholder="0"
              keyboardType="number-pad"
            />

            {/* Выполнена */}
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Задача выполнена</Text>
              <Switch
                value={completed}
                onValueChange={(value) => setProgress(value ? '100' : '0')}
                trackColor={{ false: ui.border, true: ui.accent }}
                thumbColor={ui.text}
              />
            </View>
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