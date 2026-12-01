/**
 * Panel przesyłki e-Doręczeń na karcie sprawy (rejestr `/kancelaria/wysylki`).
 *
 * Pokazuje identyfikator wiadomości z e-Doręczeń (`message_id`, zapisywany
 * przez krok „Wysyłka EDR”) i pozwala dociągnąć potwierdzenia (UPO) na
 * żądanie - `POST /edr/process-instances/{id}/refresh-evidences`. Samą
 * wysyłkę z kolejki wykonuje cron huba (`scripts/edr.py send`), więc ten
 * panel niczego nie wysyła.
 */
import React, { useState } from 'react';
import { Icon } from '@iconify/react';
import { edrApi } from '@/api/edr';
import { extractApiError } from '@/api/client';
import type { ProcessInstanceRecordRead } from '@/types/sections';

interface EdrShipmentPanelProps {
  record: ProcessInstanceRecordRead;
}

const asText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();

export const EdrShipmentPanel: React.FC<EdrShipmentPanelProps> = ({ record }) => {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const messageId = asText(record.form_data?.message_id);
  const subject = asText(record.form_data?.subject);
  const adeTo = asText(record.form_data?.ade_to);

  const refresh = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const fetched = await edrApi.refreshEvidences(record.instance_id);
      setResult(
        fetched > 0
          ? `Pobrano ${fetched} nowych potwierdzeń - są w dokumentach sprawy.`
          : 'Brak nowych potwierdzeń w usłudze (sprawdź później albo poczekaj na cron).'
      );
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="gw-frame p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Icon icon="mdi:email-fast-outline" className="h-4 w-4 text-slate-400" />
          Przesyłka e-Doręczeń
        </h2>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <Icon
            icon={busy ? 'mdi:loading' : 'mdi:cloud-download-outline'}
            className={busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
          />
          Dociągnij potwierdzenia
        </button>
      </div>

      <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-[11px] text-slate-600 sm:grid-cols-2">
        <div className="flex gap-1">
          <dt className="font-semibold text-slate-500">Identyfikator wiadomości:</dt>
          <dd className="truncate">{messageId || 'jeszcze nie wysłano'}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-semibold text-slate-500">Adres do doręczeń:</dt>
          <dd className="truncate">{adeTo || '—'}</dd>
        </div>
        {subject && (
          <div className="flex gap-1 sm:col-span-2">
            <dt className="font-semibold text-slate-500">Temat:</dt>
            <dd className="truncate">{subject}</dd>
          </div>
        )}
      </dl>

      <p className="mt-1.5 text-[11px] text-slate-400">
        Wysyłkę z kolejki i potwierdzenia obsługuje cron huba (<code>scripts/edr.py send</code>,{' '}
        <code>evidences</code>); przycisk tylko dociąga je teraz.
      </p>

      {result && (
        <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
          {result}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
          {error}
        </p>
      )}
    </section>
  );
};

export default EdrShipmentPanel;
