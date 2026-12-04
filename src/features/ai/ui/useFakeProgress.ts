import { useEffect, useRef, useState } from 'react';

interface Options {
  /** Потолок «ожидания», пока ответа нет (%). По умолчанию 95. */
  max?: number;
  /** Постоянная времени, мс: за ~tau прогресс доходит до ~63% от потолка. */
  tau?: number;
  /** Как часто обновлять цифру, мс. */
  tick?: number;
  /** Сколько держать 100% после ответа, мс. */
  holdAfterDone?: number;
}

/**
 * ЗАГЛУШКА прогресса для запроса, о ходе которого бэкенд ничего не сообщает.
 * Пока active === true, процент плавно растёт к потолку (быстро в начале, медленнее к концу),
 * а когда ответ пришёл — прыгает на 100% и скрывается. Реальный ход работы ИИ не отражает.
 *
 * @param active  идёт ли запрос (например, state.ai.isLoading)
 * @param failed  завершился ли запрос ошибкой (тогда 100% не показываем)
 */
export const useFakeProgress = (
  active: boolean,
  failed = false,
  { max = 95, tau = 12000, tick = 250, holdAfterDone = 700 }: Options = {}
) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const wasActive = useRef(false);

  useEffect(() => {
    if (active) {
      wasActive.current = true;
      setProgress(0);
      setVisible(true);
      const startedAt = Date.now();
      const id = setInterval(() => {
        const elapsed = Date.now() - startedAt;
        setProgress(Math.min(max, Math.floor(max * (1 - Math.exp(-elapsed / tau)))));
      }, tick);
      return () => clearInterval(id);
    }

    // запрос только что закончился
    if (!wasActive.current) return;
    wasActive.current = false;

    if (failed) {
      setVisible(false);
      setProgress(0);
      return;
    }

    setProgress(100);
    const id = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, holdAfterDone);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return { progress, visible };
};
