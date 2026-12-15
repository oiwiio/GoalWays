// features/goals/ui/goal-detail-screen/GoalDetailScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import { ArrowLeft, Pencil } from 'lucide-react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { GoalAPI, Task } from '../../../../types/goal';
import { TaskItem } from '../../../tasks/ui/task-item';
import { TaskModal } from '../../../tasks/ui/task-modal';
import {
  fetchTasksRequest,
  createTaskRequest,
  updateTaskRequest,
  deleteTaskRequest,
} from '../../../tasks/tasks.slice';
import { selectTasksItems, selectTasksIsLoading } from '../../../tasks/tasks.selectors';
import { AIPlanButton } from '../../../ai/ui/AIPlanButton';
import { ClarificationModal } from '../../../ai/ui/ClarificationModal';
import { PlanResultModal } from '../../../ai/ui/PlanResultModal';
import { AIGeneratedTask } from '../../../ai/slice';
import { Button } from '../../../../shared/ui/button';
import { RootState } from '../../../../app/store';
import { todayISO } from '../../../../shared/ui/date';
import { ui } from '../../../../shared/styles/ui';
import { styles } from './goal-detail-screen.styles';

interface RouteParams {
  goalId: string;
  goal: GoalAPI;
}

export const GoalDetailScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();

  const { goalId, goal: goalProp } = route.params as RouteParams;
  // Цель берём из redux, чтобы прогресс обновлялся после изменения задач
  // (запасной вариант: копия из параметров навигации)
  const goalFromStore = useSelector((state: RootState) =>
    state.goals.items.find((g) => String(g.id) === String(goalId))
  );
  const goal: GoalAPI | null = goalFromStore ?? goalProp ?? null;

  // Состояния для модалки задач
  const [taskModalVisible, setTaskModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const tasks = useSelector(selectTasksItems);
  const tasksLoading = useSelector(selectTasksIsLoading);

  useEffect(() => {
    if (goalId) {
      dispatch(fetchTasksRequest(Number(goalId)));
    }
  }, [goalId, dispatch]);

  const handleAddTask = () => {
    setEditingTask(null);
    setTaskModalVisible(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskModalVisible(true);
  };

  const handleSaveTask = async (goalId: number, taskData: Partial<Task>, taskId?: number) => {
    try {
      if (taskId) {
        await dispatch(updateTaskRequest({ goalId, taskId, data: taskData }));
      } else {
        await dispatch(createTaskRequest({ goalId, data: taskData }));
      }
      setTaskModalVisible(false);
      setEditingTask(null);
    } catch (err: any) {
      Alert.alert('Ошибка', err?.message || 'Не удалось сохранить задачу');
    }
  };

  const handleDeleteTask = (taskId: number) => {
    Alert.alert('Удалить задачу', 'Вы уверены?', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        onPress: () => {
          dispatch(deleteTaskRequest({ goalId: Number(goalId), taskId }));
          setTimeout(() => {
            dispatch(fetchTasksRequest(Number(goalId)));
          }, 300);
        },
      },
    ]);
  };

  // Быстрая отметка «выполнено» / «не выполнено» (бэкенд считает прогресс цели по выполненным задачам)
  const handleToggleTask = (task: Task) => {
    const done = String(task.status).toUpperCase() === 'COMPLETED';
    dispatch(
      updateTaskRequest({
        goalId: Number(goalId),
        taskId: task.id,
        data: done
          ? { status: 'IN_PROGRESS', progress: 0 }
          : { status: 'COMPLETED', progress: 100 },
      })
    );
  };

  const handleEditGoal = () => {
    // TODO: открыть модалку редактирования цели
  };

  const handleAddSelectedTasks = (selectedTasks: AIGeneratedTask[]) => {
    selectedTasks.forEach((task) => {
      dispatch(
        createTaskRequest({
          goalId: Number(goalId),
          data: {
            title: task.title,
            description: task.description || '',
            priority: task.priority || 'MEDIUM',
            estimatedMinutes: task.estimated_minutes || 60,
            startsAt: todayISO(),
            status: 'IN_PROGRESS',
            progress: 0,
          },
        })
      );
    });
    // список задач и цели обновит сага после каждого успешного создания
  };

  if (!goal) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={ui.text} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={ui.background} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Шапка: ← Название ✎ */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.headerButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ArrowLeft size={24} strokeWidth={1.75} color={ui.text} />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {goal.title}
          </Text>
          <TouchableOpacity
            onPress={handleEditGoal}
            style={styles.headerButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Pencil size={22} strokeWidth={1.75} color={ui.text} />
          </TouchableOpacity>
        </View>

        {/* Описание */}
        {goal.description ? <Text style={styles.description}>{goal.description}</Text> : null}

        {/* Прогресс */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${goal.progress}%` }]} />
          </View>
          <Text style={styles.progressText}>{goal.progress}%</Text>
        </View>

        {/* Кнопки действий */}
        <View style={styles.actionsContainer}>
          <Button
            title="Добавить задачу"
            onPress={handleAddTask}
            style={styles.actionButton}
          />
          <AIPlanButton goalId={Number(goalId)} />
        </View>

        {/* Список задач */}
        <View style={styles.tasksContainer}>
          <Text style={styles.tasksTitle}>Задачи</Text>
          {tasksLoading ? (
            <ActivityIndicator size="small" color={ui.text} />
          ) : tasks.length === 0 ? (
            <Text style={styles.emptyText}>Нет задач</Text>
          ) : (
            tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onPress={() => handleEditTask(task)}
                onToggleComplete={handleToggleTask}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Модалка задачи */}
      <TaskModal
        visible={taskModalVisible}
        mode={editingTask ? 'edit' : 'create'}
        task={editingTask}
        goalId={Number(goalId)}
        onClose={() => {
          setTaskModalVisible(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
      />

      {/* Модалки AI */}
      <ClarificationModal />
      <PlanResultModal onAddSelected={handleAddSelectedTasks} onAddAll={handleAddSelectedTasks} />
    </SafeAreaView>
  );
};