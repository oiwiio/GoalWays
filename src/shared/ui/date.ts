// Все даты в приложении — строки 'ГГГГ-ММ-ДД' (локальная дата, без времени и часовых поясов).

const pad = (n: number) => String(n).padStart(2, '0');

/** Date → 'ГГГГ-ММ-ДД' по ЛОКАЛЬНОМУ времени (toISOString даёт UTC и ночью «откатывается» на вчера). */
export const toISODate = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Сегодняшняя дата в локальном времени. */
export const todayISO = (): string => toISODate(new Date());

/** Обрезает значение с сервера до 'ГГГГ-ММ-ДД' (на случай '2026-12-31T00:00:00'). */
export const toDateOnly = (s?: string | null): string => (s ? s.slice(0, 10) : '');

/** 'ГГГГ-ММ-ДД' → Date (локальная полночь). Возвращает null для мусора и несуществующих дат (2026-02-31). */
export const parseISODate = (s?: string | null): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? '');
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  const valid = date.getFullYear() === y && date.getMonth() === mo - 1 && date.getDate() === d;
  return valid ? date : null;
};

/** 'ГГГГ-ММ-ДД' → 'ДД.ММ.ГГГГ' для показа пользователю. */
export const formatDateRu = (s?: string | null): string => {
  const d = parseISODate(s);
  return d ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}` : '';
};

/**
 * Проверка дедлайна. Пустой дедлайн допустим.
 * Возвращает текст ошибки или null, если всё в порядке.
 */
export const validateDeadline = (
  start: string | null | undefined,
  deadline: string | null | undefined,
  message = 'Дедлайн не может быть раньше даты начала'
): string | null => {
  if (!deadline) return null;
  if (!parseISODate(deadline)) return 'Неверная дата';
  const startOnly = toDateOnly(start);
  if (parseISODate(startOnly) && toDateOnly(deadline) < startOnly) return message;
  return null;
};
