// Formularz tworzenia aktu - używany przez ekran /regulations/acts/nowy
// (2026-11-28; okno modalne zniknęło). Plik PDF jest opcjonalny: akt może
// być na razie samym wpisem metadanych, a treść dogrywa się w sprawie
// (karta aktu -> dokumenty sprawy).
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Icon } from '@iconify/react';
import { ACT_REPOSITORY_MODEL_KEY, ActCreationError, actsApi } from '@/api/acts';
import { extractApiError } from '@/api/client';
import { formsApi, hasFormSchema, type ProcessFormRead } from '@galicea-lab/wf-ui';
import { LoadingSpinner } from '@/components/common';
import { SchemaForm } from '@/components/forms';
import { linkTarget } from '@/components/registers/format';
import { ACT_PROJECT_FIELD } from '@/configs/regulations';
import type { ActCreateResult } from '@/types/acts';

interface ActCreateFormProps {
  onCreated: (result: ActCreateResult) => void;
  onCancel?: () => void;
}

const asText = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : value == null ? '' : String(value).trim();

const isPdfFile = (file: File): boolean =>
  file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

// 2026-11-27: data wejścia w życie - bez niej krok systemowy „Obowiązuje od” nie ruszy,
// a sprawy w kroku systemowym nie da się już poprawić
const EFFECTIVE_DATE_FIELD = 'Obowiązuje od';

const isEmpty = (value: unknown): boolean =>
  value == null || (typeof value === 'string' && value.trim() === '') ||
  (Array.isArray(value) && value.length === 0);

/** Tytuły pustych pól wymaganych - `required` schematu startowego oraz
 *  „Obowiązuje od”, także gdy opublikowany model jeszcze go nie wymaga. */
const missingRequiredFields = (
  schema: Record<string, unknown>,
  data: Record<string, unknown>
): string[] => {
  const properties = (schema.properties ?? {}) as Record<string, { title?: string }>;
  const required = new Set(Array.isArray(schema.required) ? (schema.required as string[]) : []);
  if (EFFECTIVE_DATE_FIELD in properties) required.add(EFFECTIVE_DATE_FIELD);
  return [...required]
    .filter((key) => isEmpty(data[key]))
    .map((key) => properties[key]?.title || key);
};

export const ActCreateForm: React.FC<ActCreateFormProps> = ({ onCreated, onCancel }) => {
  const [form, setForm] = useState<ProcessFormRead | null>(null);
  const [formLoading, setFormLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedInstanceId, setFailedInstanceId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    formsApi
      .getStartForm(ACT_REPOSITORY_MODEL_KEY)
      .then((payload) => {
        if (!cancelled) {
          setForm(payload);
          setFormData(payload.form_data ?? {});
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setFormError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setFormLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const formReady = Boolean(form && hasFormSchema(form.json_schema));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formReady) return;

    setError(null);
    setFailedInstanceId(null);

    const title = asText(formData['Tytuł dokumentu']) || asText(formData['Nr dokumentu']);
    if (!title) {
      setError('Uzupełnij „Tytuł dokumentu” albo „Nr dokumentu”.');
      return;
    }
    const missing = missingRequiredFields(form!.json_schema as Record<string, unknown>, formData);
    if (missing.length > 0) {
      // np. data wpisana częściowo w polu daty (dd.mm bez roku) - przeglądarka
      // zwraca wtedy pustą wartość, choć w polu coś widać
      setError(
        `Uzupełnij: ${missing.map((name) => `„${name}”`).join(', ')}. ` +
          'Sprawdź, czy data jest wpisana w całości (dzień, miesiąc i rok).'
      );
      return;
    }
    if (file && !isPdfFile(file)) {
      setError('Wgraj plik PDF (rozszerzenie .pdf).');
      return;
    }
    // Dowiązanie do projektu wdrożenia wpisywane ręcznie - musi być adresem
    // albo identyfikatorem sprawy, żeby lista i karta pokazały z niego link.
    const project = asText(formData[ACT_PROJECT_FIELD]);
    if (project && !linkTarget(project)) {
      setError(
        `„${ACT_PROJECT_FIELD}”: podaj adres sprawy projektu (https://…) albo jej identyfikator.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await actsApi.createRepositoryAct({
        form_data: formData,
        file,
        title,
        business_key: asText(formData['Nr dokumentu']) || null,
      });
      onCreated(result);
    } catch (err) {
      if (err instanceof ActCreationError) {
        setError(err.message);
        setFailedInstanceId(err.instanceId ?? null);
      } else {
        setError(extractApiError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formLoading ? (
        <LoadingSpinner message="Pobieranie formularza Dokumenty-UZ..." />
      ) : formError ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          Nie udało się pobrać formularza startowego: {formError}
        </div>
      ) : !formReady ? (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800"
        >
          Model „dokumenty” nie ma opublikowanego formularza startowego. Opublikuj model w
          galwork-hub i spróbuj ponownie.
        </div>
      ) : (
        <>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700">Dane aktu</p>
            <SchemaForm
              schema={form!.json_schema}
              uiSchema={form!.ui_schema}
              formData={formData}
              disabled={submitting}
              onChange={setFormData}
            />
          </div>

          <div>
            <label htmlFor="act-file" className="mb-1 block text-xs font-semibold text-slate-700">
              Plik aktu (PDF) <span className="font-normal text-slate-400">- opcjonalnie</span>
            </label>
            <input
              id="act-file"
              type="file"
              accept="application/pdf,.pdf"
              disabled={submitting}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setError(null);
                setFailedInstanceId(null);
              }}
              aria-describedby="act-file-hint"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-medium file:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p id="act-file-hint" className="mt-1 text-[11px] text-slate-500">
              {file
                ? `Wybrano: ${file.name}`
                : 'Finalny PDF wgrywany jako wersja główna dokumentu. Możesz go pominąć - treść ' +
                  'dodasz później w sprawie (karta aktu), do tego czasu sprawa czeka na dokument.'}
            </p>
          </div>
        </>
      )}

      {error && (
        <div
          id="act-file-error"
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
        >
          <Icon icon="mdi:alert-circle" className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          {failedInstanceId && (
            <Link
              href={`/process-instances/${failedInstanceId}`}
              className="font-semibold underline underline-offset-2"
            >
              Otwórz sprawę
            </Link>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Anuluj
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || !formReady || Boolean(formError)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting && <Icon icon="mdi:loading" className="h-4 w-4 animate-spin" />}
          <Icon icon="mdi:content-save" className="h-4 w-4" />
          Zapisz akt
        </button>
      </div>
    </form>
  );
};

export default ActCreateForm;
