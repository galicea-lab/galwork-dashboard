/**
 * 2026-11-30: komunikat „co się stało” po wykonaniu zadania ([Wykonaj]) -
 * zdanie z huba (`GET /tasks/{id}/outcome`): wybrana ścieżka, dokąd przeszła
 * sprawa i kto ma kolejne zadanie, zakończenie sprawy, uruchomione obiegi.
 * Wspólny dla skrzynki zadań, strony zadania i karty obiektu.
 */
import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@iconify/react';
import { instanceTasksApi, type TaskOutcome } from '@/api/tasks';

interface TaskOutcomeNoticeProps {
  outcome: TaskOutcome;
  onClose?: () => void;
}

export const TaskOutcomeNotice: React.FC<TaskOutcomeNoticeProps> = ({ outcome, onClose }) => {
  const problem = outcome.failed.length > 0 || outcome.instance_status === 'error';
  const tone = problem
    ? 'border-amber-200 bg-amber-50 text-amber-900'
    : 'border-emerald-200 bg-emerald-50 text-emerald-900';
  return (
    <div role="status" className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs ${tone}`}>
      <Icon
        icon={problem ? 'mdi:alert-outline' : outcome.finished ? 'mdi:check-circle-outline' : 'mdi:arrow-right-circle-outline'}
        className="mt-0.5 h-4 w-4 shrink-0"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p>
          <strong>Wykonano „{outcome.task_name}”</strong> w sprawie „{outcome.instance_title}”. {outcome.summary}
        </p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <Link href={`/process-instances/${outcome.process_instance_id}`} className="font-semibold underline">
            Przebieg sprawy
          </Link>
          {outcome.started
            .filter((child) => child.instance_id)
            .map((child) => (
              <Link key={child.instance_id} href={`/process-instances/${child.instance_id}`} className="underline">
                {child.title}
              </Link>
            ))}
        </p>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Zamknij komunikat" className="shrink-0 opacity-70 hover:opacity-100">
          <Icon icon="mdi:close" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

/**
 * Stan komunikatu: `report(taskId)` po wykonaniu zadania pobiera skutek
 * z huba. Błąd pobrania nie przeszkadza - zadanie i tak zostało wykonane.
 */
export function useTaskOutcome() {
  const [outcome, setOutcome] = useState<TaskOutcome | null>(null);
  const report = useCallback(async (taskId: string) => {
    try {
      setOutcome(await instanceTasksApi.outcome(taskId));
    } catch {
      setOutcome(null);
    }
  }, []);
  const clear = useCallback(() => setOutcome(null), []);
  return { outcome, report, clear };
}

export default TaskOutcomeNotice;
