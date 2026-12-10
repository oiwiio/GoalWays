import { call, put, takeLatest, delay, race } from 'redux-saga/effects';
import { PayloadAction } from '@reduxjs/toolkit';
import {
  generatePlanRequest,
  generatePlanSuccess,
  generatePlanClarification,
  generatePlanFailure,
  clarifyPlanRequest,
  clarifyPlanSuccess,
  clarifyPlanFailure,
  AIGeneratedTask,
} from './slice';
import { aiApi } from '../../shared/api/ai';
import { AIQuestion } from '../../shared/api/types';

const AI_WAIT_MS = 120_000; // 2 минуты

// Достаём текст ошибки, даже если сервер прислал error строкой или объектом
const extractErrorMessage = (e: any): string | undefined => {
  const data = e?.response?.data;
  const err = data?.error;
  if (typeof err === 'string') return err;
  return err?.message ?? data?.message;
};

const normalizeTasks = (items: any[]): AIGeneratedTask[] =>
  items.map((item) => ({
    title: item.title,
    description: item.description || '',
    priority: String(item.priority || 'MEDIUM').toUpperCase() as AIGeneratedTask['priority'],
    estimated_minutes: item.estimated_minutes ?? item.estimatedMinutes ?? 60,
    selected: true,
  }));

const normalizeQuestions = (items: any[]): AIQuestion[] =>
  items.map((q, i) => ({
    id: String(q.id ?? q.question_id ?? i),
    text: q.text ?? q.question ?? '',
  }));

// Один разбор для обоих запросов: вопросы и сессия могут лежать
// и в корне ответа, и внутри data; задачи — в stages или tasks.
const parsePlanBody = (body: any) => {
  const payload = body?.data ?? {};
  const rawQuestions = body?.questions ?? payload.questions ?? [];
  const rawTasks = payload.stages ?? payload.tasks ?? body?.stages ?? body?.tasks ?? [];
  return {
    questions: normalizeQuestions(Array.isArray(rawQuestions) ? rawQuestions : []),
    sessionId: (body?.session_id ?? payload.session_id) as string | undefined,
    tasks: normalizeTasks(Array.isArray(rawTasks) ? rawTasks : []),
  };
};

function* handlePlanBody(body: any, fallbackError: string) {
  console.log('AI RAW:', JSON.stringify(body));

  if (body?.status === 'error') {
    yield put(generatePlanFailure(body.error || body.message || fallbackError));
    return;
  }

  const { questions, sessionId, tasks } = parsePlanBody(body);

  if (questions.length > 0) {
    if (!sessionId) {
      yield put(generatePlanFailure('Сервер не вернул идентификатор сессии уточнений'));
      return;
    }
    yield put(generatePlanClarification({ sessionId, questions }));
    return;
  }

  if (tasks.length > 0) {
    yield put(generatePlanSuccess(tasks));
    return;
  }

  yield put(generatePlanFailure(body?.error || body?.message || fallbackError));
}

function* handleGeneratePlan(action: PayloadAction<{ goalId: number; prompt?: string }>) {
  try {
    const { goalId, prompt } = action.payload;

    const { response, timeout } = yield race({
      response: call(aiApi.generatePlan, { goalId, prompt: prompt ?? '' }),
      timeout: delay(AI_WAIT_MS),
    });

    if (timeout) {
      yield put(generatePlanFailure('Превышено время ожидания. Попробуйте позже'));
      return;
    }

    yield* handlePlanBody(response.data, 'Не удалось сгенерировать план');
  } catch (error: any) {
    console.log('Ошибка в саге:', error?.message, error?.response?.status);

    const status = error?.response?.status;
    const serverMessage = extractErrorMessage(error);
    let message = 'Ошибка генерации плана';

    if (status === 403) message = 'Нет доступа к AI функциям';
    else if (status === 400) message = serverMessage || 'Некорректный запрос';
    else if (status === 404) message = 'Цель не найдена';
    else if (status === 502) message = 'Ошибка генерации плана. Попробуйте позже';
    else if (status === 504) message = 'Превышено время ожидания. Попробуйте позже';
    else if (status === 500) message = 'Ошибка на сервере. Попробуйте позже';
    else if (!error?.response) message = 'Нет связи с сервером';

    yield put(generatePlanFailure(message));
  }
}

function* handleClarifyPlan(
  action: PayloadAction<{
    goalId: number;
    sessionId: string;
    answers: { question_id: string; answer: string }[];
  }>
) {
  try {
    const { goalId, sessionId, answers } = action.payload;

    const { response, timeout } = yield race({
      response: call(aiApi.clarifyPlan, {
        goal_id: goalId,
        session_id: sessionId,
        answers,
      }),
      timeout: delay(AI_WAIT_MS),
    });

    if (timeout) {
      yield put(clarifyPlanFailure('Превышено время ожидания. Попробуйте позже'));
      return;
    }

    const body = response.data;
    console.log('AI CLARIFY RAW:', JSON.stringify(body));

    const { questions, sessionId: newSessionId, tasks } = parsePlanBody(body);

    if (tasks.length > 0) {
      yield put(clarifyPlanSuccess(tasks));
    } else if (questions.length > 0 && newSessionId) {
      // ИИ задал ещё вопросы
      yield put(generatePlanClarification({ sessionId: newSessionId, questions }));
    } else {
      yield put(clarifyPlanFailure(body?.error || body?.message || 'Не удалось получить план'));
    }
  } catch (error: any) {
    console.log('Ошибка отправки уточнений:', error?.message, error?.response?.status);

    if (error?.response?.status === 400) {
      yield put(
        clarifyPlanFailure(
          extractErrorMessage(error) || 'Сессия уточнений истекла. Сгенерируйте план заново'
        )
      );
    } else if (!error?.response) {
      yield put(clarifyPlanFailure('Нет связи с сервером'));
    } else {
      yield put(clarifyPlanFailure(extractErrorMessage(error) || 'Ошибка сервера'));
    }
  }
}

export function* aiSaga() {
  yield takeLatest(generatePlanRequest.type, handleGeneratePlan);
  yield takeLatest(clarifyPlanRequest.type, handleClarifyPlan);
}