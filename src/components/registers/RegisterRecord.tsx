/**
 * Karta obiektu rejestru (custom_dashboard2.md §3.2, §4.3).
 *
 * Podstawą jest DANE OBIEKTU, nie przebieg sprawy: `GET /process-instances/
 * {id}/record` zwraca formularz kroku `galwork.record_step` przefiltrowany
 * przez `x-permissions`, tylko do odczytu, z bieżącymi danymi przyciętymi do
 * pól formularza. Model bez formularza karty od razu przekierowuje na przebieg.
 *
 * 2026-11-28: karta pozwala też WYKONAĆ zadanie sprawy - sekcja „Twoje zadanie
 * w tej sprawie” (`GET /tasks/my?process_instance_id=…`) otwiera ten sam
 * formularz z wyborem ścieżki bramki, co skrzynka `/tasks`, więc uzupełnianie
 * danych i decyzja nie wymagają wychodzenia z karty.
 *
 * Do czasu `SchemaView` w @galicea-lab/rjsf-widgets (W1) karta to formularz
 * zablokowany (W2).
 *
 * 2026-11-30: kartoteka (`is_register`: krok edycji = krok karty, np. „Wpis
 * w rejestrze”) ma TRYB EDYCJI zamiast zadania: [Edytuj] -> formularz kroku
 * edycji w karcie -> [Zapisz zmiany] / [Anuluj] / inne akcje (np. „Wycofaj
 * z rejestru”). Zapis idzie przez `POST /process-instances/{id}/record`; hub
 * nie wykonuje zadania, gdy nic nie zmieniono, i zapisuje listę zmienionych
 * pól w historii. Nagłówek pokazuje stan wpisu i ostatnią zmianę.
 */
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Icon } from '@iconify/react';
import { extractApiError } from '@/api/client';
import { registersApi } from '@/api/registers';
import { instanceTasksApi } from '@/api/tasks';
import {
  ProcessInstanceStatusBadge,
  TaskCompleteModal,
  tasksApi,
  type MyTaskItem,
  type TaskCompleteRequest,
} from '@galicea-lab/wf-ui';
import { LoadingSpinner } from '@/components/common';
import { SchemaForm } from '@/components/forms';
import { PrintActions } from '@/components/prints';
import { TaskOutcomeNotice, useTaskOutcome } from '@/components/tasks';
import { registerPath } from '@/configs/sections';
import { formatDateTime } from './format';
import type {
  ProcessInstanceRecordRead,
  RecordAction,
  RecordChange,
  RegisterConfig,
  SectionConfig,
} from '@/types/sections';

interface RegisterRecordProps {
  section: SectionConfig;
  register: RegisterConfig;
  instanceId: string;
  /**
   * Dodatkowa sekcja karty pod danymi obiektu - dostaje wczytany rekord, więc
   * nie powtarza żądania (np. dokumenty aktu i dowiązanie do projektu
   * wdrożenia na /regulations/acts/karta).
   */
  detail?: (record: ProcessInstanceRecordRead) => React.ReactNode;
}

interface Loaded {
  key: string;
  data: ProcessInstanceRecordRead | null;
  error: string | null;
}

interface TasksLoaded {
  key: string;
  items: MyTaskItem[];
  error: string | null;
}

/** Zadania bieżącej sprawy, które użytkownik może wykonać (skrzynka `/tasks`). */
const CardTasks: React.FC<{ instanceId: string; refreshKey: number; onPick: (task: MyTaskItem) => void }> = ({
  instanceId,
  refreshKey,
  onPick,
}) => {
  const [state, setState] = useState<TasksLoaded | null>(null);
  const key = `${instanceId}:${refreshKey}`;

  useEffect(() => {
    let cancelled = false;
    instanceTasksApi
      .listForInstance(instanceId)
      .then((items) => !cancelled && setState({ key, items, error: null }))
      .catch((err: unknown) => !cancelled && setState({ key, items: [], error: extractApiError(err) }));
    return () => {
      cancelled = true;
    };
  }, [instanceId, key]);

  // brak zadań jest normalnym stanem sprawy (np. po zaksięgowaniu albo gdy
  // zadanie ma ktoś inny) - sekcja po prostu się nie pokazuje
  const items = state?.key === key ? state.items : [];
  if (items.length === 0) return null;

  return (
    <section className="gw-frame p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-900">Twoje zadanie w tej sprawie</h2>
        <span className="text-[11px] text-slate-500">
          Formularz i wybór ścieżki jak w skrzynce zadań
        </span>
      </div>
      <ul className="mt-2 space-y-2">
        {items.map((task) => (
          <li
            key={task.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{task.name}</p>
              <p className="truncate text-[11px] text-slate-500">
                {task.claimed_by_me ? 'podjęte przez Ciebie' : 'do podjęcia'} · utworzone{' '}
                {formatDateTime(task.created_at)}
                {task.due_at ? ` · termin ${formatDateTime(task.due_at)}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/tasks/${task.id}`}
                className="text-[11px] font-medium text-slate-500 hover:text-blue-600"
              >
                Pełny widok
              </Link>
              <button
                type="button"
                onClick={() => onPick(task)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Icon icon="mdi:pencil" className="h-3.5 w-3.5" />
                Wykonaj
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

/** Dane bez pustych wartości - porównanie „czy coś zmieniono” jak w hubie. */
function normalized(value: unknown): unknown {
  if (Array.isArray(value)) return value.length ? value.map(normalized) : undefined;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => [key, normalized(item)] as const)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value === '' || value === null ? undefined : value;
}

const sameData = (a: unknown, b: unknown) => JSON.stringify(normalized(a)) === JSON.stringify(normalized(b));

const changeText = (change: RecordChange) => change.fields.join(', ');

/** „Zmieniony 30.11.2026 20:16 przez J. Wawro: właściciel, data przeglądu”. */
const LastChange: React.FC<{ change: RecordChange }> = ({ change }) => (
  <span>
    {change.action === 'Utworzenie wpisu' ? 'Utworzony' : 'Zmieniony'} {formatDateTime(change.at)}
    {change.by ? ` przez ${change.by}` : ''}
    {change.fields.length ? `: ${change.fields.join(', ')}` : ''}
  </span>
);

const History: React.FC<{ items: RecordChange[] }> = ({ items }) => {
  if (items.length === 0) return null;
  return (
    <section className="gw-frame p-4">
      <h2 className="text-sm font-bold text-slate-900">Historia zmian</h2>
      <ul className="mt-2 divide-y divide-slate-100">
        {items.map((item, index) => (
          <li key={`${item.at}-${index}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-1.5 text-xs">
            <span className="w-36 shrink-0 text-slate-500">{formatDateTime(item.at)}</span>
            <span className="w-40 shrink-0 font-medium text-slate-700">{item.by ?? '—'}</span>
            <span className="text-slate-800">
              {item.action && item.action !== 'Zapisz zmiany' ? <strong>{item.action}</strong> : null}
              {item.action && item.action !== 'Zapisz zmiany' && item.fields.length ? ' · ' : null}
              {item.fields.length ? `zmienione: ${changeText(item)}` : item.action === 'Zapisz zmiany' ? 'bez zmian pól' : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};

interface Notice {
  tone: 'ok' | 'info' | 'error';
  text: string;
}

export const RegisterRecord: React.FC<RegisterRecordProps> = ({ section, register, instanceId, detail }) => {
  const router = useRouter();
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<Loaded | null>(null);
  const [task, setTask] = useState<MyTaskItem | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState<RecordAction | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  // komunikat „co się stało” po wykonaniu zadania z sekcji „Twoje zadanie w tej sprawie”
  const { outcome, report, clear: clearOutcome } = useTaskOutcome();
  const requestKey = `${instanceId}:${reload}`;

  useEffect(() => {
    let cancelled = false;
    registersApi
      .record(instanceId)
      .then((data) => !cancelled && setState({ key: requestKey, data, error: null }))
      .catch((err: unknown) => !cancelled && setState({ key: requestKey, data: null, error: extractApiError(err) }));
    return () => {
      cancelled = true;
    };
  }, [instanceId, requestKey]);

  const record = state?.data ?? null;
  const loading = !state || (state.key !== requestKey && !record);
  const actions = record?.is_register ? (record.edit_actions ?? []) : [];
  const saveAction = actions.find((action) => action.is_default) ?? null;
  const otherActions = actions.filter((action) => !action.is_default);
  const dirty = editing && record ? !sameData(draft, record.edit_data ?? {}) : false;

  useEffect(() => {
    if (record && !record.has_form) {
      void router.replace(`/process-instances/${record.instance_id}`);
    }
  }, [record, router]);

  const handleComplete = useCallback(async (taskId: string, request: TaskCompleteRequest) => {
    const result = await tasksApi.completeTask(taskId, request);
    setTask(null);
    setReload((value) => value + 1);
    void report(taskId);
    return result;
  }, [report]);

  const startEditing = () => {
    if (!record) return;
    setDraft({ ...(record.edit_data ?? {}) });
    setNotice(null);
    setConfirming(null);
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setConfirming(null);
  };

  const submit = async (action: RecordAction) => {
    if (!record) return;
    setSaving(true);
    setNotice(null);
    try {
      const result = await registersApi.saveRecord(record.instance_id, {
        data: draft,
        action: action.value,
        expected_lock_version: record.lock_version ?? null,
        expected_task_id: record.edit_task_id ?? null,
      });
      if (result.result === 'unchanged') {
        setNotice({ tone: 'info', text: 'Brak zmian – nic nie zapisano.' });
      } else if (result.result === 'saved') {
        setNotice({ tone: 'ok', text: `Zapisano zmiany: ${result.fields.join(', ')}.` });
      } else {
        setNotice({
          tone: 'ok',
          text: `Wykonano: ${result.action ?? action.label}${result.fields.length ? ` (zmienione: ${result.fields.join(', ')})` : ''}.`,
        });
      }
      setEditing(false);
      setConfirming(null);
      setReload((value) => value + 1);
    } catch (err: unknown) {
      setNotice({ tone: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Wczytywanie karty..." />;
  if (state?.error || !record) {
    return (
      <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
        Nie udało się wczytać karty: {state?.error ?? 'brak danych'}
      </div>
    );
  }

  const noticeClass =
    notice?.tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : notice?.tone === 'info'
        ? 'border-slate-200 bg-slate-50 text-slate-700'
        : 'border-emerald-200 bg-emerald-50 text-emerald-800';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href={registerPath(section, register)}
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
          >
            <Icon icon="mdi:arrow-left" className="h-4 w-4" />
            {register.title}
          </Link>
          <h1 className="text-xl font-bold text-slate-900">{record.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {record.state ? (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">{record.state}</span>
            ) : (
              <ProcessInstanceStatusBadge status={record.status} />
            )}
            {record.last_change && <LastChange change={record.last_change} />}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {saveAction && !editing && (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Icon icon="mdi:pencil" className="h-4 w-4" />
              Edytuj
            </button>
          )}
          <Link
            href={`/process-instances/${record.instance_id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Icon icon="mdi:timeline-clock-outline" className="h-4 w-4" />
            Przebieg sprawy
          </Link>
        </div>
      </div>

      {outcome && <TaskOutcomeNotice outcome={outcome} onClose={clearOutcome} />}

      {notice && (
        <div role={notice.tone === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-2 text-xs ${noticeClass}`}>
          {notice.text}
        </div>
      )}

      {!editing && <CardTasks instanceId={record.instance_id} refreshKey={reload} onPick={setTask} />}

      {editing && saveAction ? (
        <div className="gw-frame space-y-4 border-blue-200 p-5">
          <p className="text-xs font-semibold text-blue-700">Tryb edycji – zmiany zapiszą się dopiero po „{saveAction.label}”.</p>
          <SchemaForm
            schema={record.edit_schema ?? {}}
            uiSchema={record.edit_ui_schema ?? {}}
            formData={draft}
            disabled={saving}
            onChange={setDraft}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!dirty || saving}
                onClick={() => void submit(saveAction)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {saving && <Icon icon="mdi:loading" className="h-4 w-4 animate-spin" />}
                {saveAction.label}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={cancelEditing}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Anuluj
              </button>
              {!dirty && <span className="self-center text-[11px] text-slate-500">Brak zmian do zapisania</span>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {otherActions.map((action) =>
                confirming?.value === action.value ? (
                  <span key={action.value} className="inline-flex items-center gap-2 text-xs text-rose-700">
                    Na pewno „{action.label}”?
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void submit(action)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                    >
                      Tak
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      Nie
                    </button>
                  </span>
                ) : (
                  <button
                    key={action.value}
                    type="button"
                    disabled={saving}
                    onClick={() => setConfirming(action)}
                    className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    {action.label}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="gw-frame p-5">
          <SchemaForm
            schema={record.json_schema}
            uiSchema={record.ui_schema}
            formData={record.form_data}
            disabled
          />
        </div>
      )}

      {!editing && <History items={record.history ?? []} />}

      {record.prints.length > 0 && <PrintActions instanceId={record.instance_id} title="Wydruki" />}

      {detail?.(record)}

      {task && (
        <TaskCompleteModal
          isOpen
          onClose={() => setTask(null)}
          taskId={task.id}
          taskName={task.name}
          onConfirm={handleComplete}
        />
      )}
    </div>
  );
};

export default RegisterRecord;
