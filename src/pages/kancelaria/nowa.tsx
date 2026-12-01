/**
 * NOWA PRZESYŁKA E-DORĘCZEŃ (`/kancelaria/nowa`).
 *
 * Ekran zastępuje generyczny formularz startowy rejestru (`/nowy`), bo ten
 * obieg potrzebuje dwóch rzeczy, których schema RJSF nie załatwia wygodnie:
 *  - **wyboru dokumentów z Paperless-ngx** (`paperless_document_ids` to
 *    identyfikatory Paperless, pierwszy dokument jest pismem głównym),
 *  - **potwierdzenia adresu** w Bazie Adresów Elektronicznych
 *    (`GET /edr/ade`) - literówka w `AE:PL-...` kończy się błędem wysyłki.
 *
 * Po zapisie: startuje sprawa modelu `edr-wysylka`, krok „Przygotowanie
 * przesyłki” jest od razu wykonany tymi samymi danymi (dalej sprawa czeka na
 * zatwierdzenie przez rolę poczty), a użytkownik trafia na kartę przesyłki.
 */
import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { NextPage } from 'next';
import { Icon } from '@iconify/react';
import { processInstancesApi, tasksApi } from '@galicea-lab/wf-ui';
import { extractApiError } from '@/api/client';
import { edrApi, type EdrAdeEntity } from '@/api/edr';
import { instanceTasksApi } from '@/api/tasks';
import { paperlessDocumentsApi } from '@/api/paperlessDocuments';
import type { PaperlessDocumentSummary } from '@/types/paperlessDocuments';
import { LoadingSpinner } from '@/components/common';
import { RegisterSectionLayout } from '@/layouts/RegisterSectionLayout';

/** Model i krok obiegu - zgodne z `galwork-models/kancelaria/edr-wysylka`. */
const PROCESS_MODEL_KEY = 'edr-wysylka';
const PREPARATION_TASK = 'Przygotowanie przesyłki';
/** Domyślny tag Paperless, którym kancelaria oznacza pisma do wysłania. */
const DEFAULT_PAPERLESS_TAG = 'pisma';
const ADE_PATTERN = /^AE:PL-\d{5}-\d{5}-[A-Z]{5}-\d{2}$/;

const NewShipmentPage: NextPage = () => {
  const router = useRouter();

  const [odbiorca, setOdbiorca] = useState('');
  const [adeTo, setAdeTo] = useState('');
  const [subject, setSubject] = useState('');
  const [textBody, setTextBody] = useState('');

  const [adeState, setAdeState] = useState<{ busy: boolean; entity: EdrAdeEntity | null; error: string | null }>({
    busy: false,
    entity: null,
    error: null,
  });

  const [tag, setTag] = useState(DEFAULT_PAPERLESS_TAG);
  const [documents, setDocuments] = useState<{
    busy: boolean;
    items: PaperlessDocumentSummary[] | null;
    error: string | null;
    notConfigured: boolean;
  }>({ busy: false, items: null, error: null, notConfigured: false });
  const [selected, setSelected] = useState<number[]>([]);
  const [manualIds, setManualIds] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 503 = Paperless-ngx nie skonfigurowany w hubie (wtedy wpisujemy ID ręcznie). */
  const documentFailure = (err: unknown) => {
    const status = (err as { response?: { status?: number } })?.response?.status;
    return status === 503
      ? { busy: false, items: null, error: null, notConfigured: true }
      : { busy: false, items: null, error: extractApiError(err), notConfigured: false };
  };

  // podgląd dokumentów domyślnego tagu po wejściu na ekran; bez setState
  // synchronicznie w efekcie - stąd `.then/.catch` zamiast wspólnej funkcji
  useEffect(() => {
    let cancelled = false;
    paperlessDocumentsApi
      .listByTag(DEFAULT_PAPERLESS_TAG, 25)
      .then((page) => {
        if (cancelled) return;
        setDocuments({ busy: false, items: page.items, error: null, notConfigured: false });
      })
      .catch((err: unknown) => {
        if (!cancelled) setDocuments(documentFailure(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const searchDocuments = async (searchTag: string) => {
    const clean = searchTag.trim();
    if (!clean) return;
    setDocuments({ busy: true, items: null, error: null, notConfigured: false });
    try {
      const page = await paperlessDocumentsApi.listByTag(clean, 25);
      setDocuments({ busy: false, items: page.items, error: null, notConfigured: false });
    } catch (err) {
      setDocuments(documentFailure(err));
    }
  };

  const checkAde = async () => {
    const value = adeTo.trim().toUpperCase();
    if (!ADE_PATTERN.test(value)) {
      setAdeState({ busy: false, entity: null, error: 'Adres ma postać AE:PL-12345-67890-ABCDE-12.' });
      return;
    }
    setAdeState({ busy: true, entity: null, error: null });
    try {
      const entity = await edrApi.findAde(value);
      setAdeState({ busy: false, entity, error: null });
      if (!odbiorca.trim() && entity.name) setOdbiorca(String(entity.name));
    } catch (err) {
      setAdeState({ busy: false, entity: null, error: extractApiError(err) });
    }
  };

  const toggleDocument = (id: number) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const documentIds = (): number[] => {
    const manual = manualIds
      .split(/[\s,;]+/)
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isInteger(value) && value > 0);
    return [...selected, ...manual.filter((id) => !selected.includes(id))];
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const value = adeTo.trim().toUpperCase();
    if (!ADE_PATTERN.test(value)) {
      setError('Uzupełnij poprawny adres do doręczeń elektronicznych (AE:PL-…).');
      return;
    }
    if (!subject.trim()) {
      setError('Podaj temat wiadomości - staje się on tytułem sprawy.');
      return;
    }
    const ids = documentIds();
    if (ids.length === 0) {
      setError('Wybierz co najmniej jeden dokument z Paperless-ngx (albo wpisz jego identyfikator).');
      return;
    }

    const formData = {
      odbiorca: odbiorca.trim(),
      ade_to: value,
      subject: subject.trim(),
      text_body: textBody.trim(),
      paperless_document_ids: ids,
    };

    setSubmitting(true);
    try {
      const instance = await processInstancesApi.startProcessInstance({
        process_model_key: PROCESS_MODEL_KEY,
        title: formData.subject,
        data: formData,
      });

      // Ten ekran jest przygotowaniem przesyłki - wykonujemy krok od razu,
      // żeby sprawa stanęła na zatwierdzeniu. Gdy się nie uda (np. brak
      // uprawnień do wykonania), zadanie zostaje w skrzynce użytkownika.
      try {
        const [task] = await instanceTasksApi.listForInstance(instance.id);
        if (task?.name === PREPARATION_TASK) {
          await tasksApi.completeTask(task.id, {
            data: formData,
            expected_lock_version: task.process_instance_lock_version,
          });
        }
      } catch {
        // sprawa istnieje - zadanie przygotowania jest w /tasks
      }

      void router.push(`/kancelaria/wysylki/karta?id=${encodeURIComponent(instance.id)}`);
    } catch (err) {
      setError(extractApiError(err));
      setSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>Nowa przesyłka e-Doręczeń | Kancelaria</title>
      </Head>

      <div className="max-w-4xl space-y-4">
        <div>
          <Link
            href="/kancelaria/wysylki"
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
          >
            <Icon icon="mdi:arrow-left" className="h-4 w-4" />
            Wysyłki e-Doręczeń
          </Link>
          <h1 className="text-xl font-bold text-slate-900">Nowa przesyłka e-Doręczeń</h1>
          <p className="mt-1 text-xs text-slate-500">
            Pismo i załączniki z Paperless-ngx, adres do doręczeń z bazy adresów. Po zapisie sprawa
            trafia do <strong>zatwierdzenia przez pocztę</strong>, a wysyłką zajmuje się kolejka huba.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="gw-frame space-y-4 p-5" noValidate>
          {error && (
            <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <Icon icon="mdi:alert-circle" className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ship-odbiorca" className="mb-1 block text-xs font-semibold text-slate-700">
                Odbiorca (nazwa)
              </label>
              <input
                id="ship-odbiorca"
                type="text"
                value={odbiorca}
                onChange={(event) => setOdbiorca(event.target.value)}
                disabled={submitting}
                placeholder="np. Urząd Miasta Jarosław"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="ship-ade" className="mb-1 block text-xs font-semibold text-slate-700">
                Adres do doręczeń elektronicznych <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="ship-ade"
                  type="text"
                  value={adeTo}
                  onChange={(event) => {
                    setAdeTo(event.target.value);
                    setAdeState({ busy: false, entity: null, error: null });
                  }}
                  disabled={submitting}
                  placeholder="AE:PL-12345-67890-ABCDE-12"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => void checkAde()}
                  disabled={submitting || adeState.busy}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  title="Sprawdź adres w Bazie Adresów Elektronicznych"
                >
                  <Icon
                    icon={adeState.busy ? 'mdi:loading' : 'mdi:account-search-outline'}
                    className={adeState.busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                  />
                </button>
              </div>
              {adeState.entity && (
                <p className="mt-1 text-[11px] text-emerald-700">
                  Adres istnieje: {String(adeState.entity.name || '—')}
                  {adeState.entity.legalForm ? ` (${String(adeState.entity.legalForm)})` : ''}
                </p>
              )}
              {adeState.error && <p className="mt-1 text-[11px] text-rose-600">{adeState.error}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="ship-subject" className="mb-1 block text-xs font-semibold text-slate-700">
              Temat wiadomości <span className="text-rose-500">*</span>
            </label>
            <input
              id="ship-subject"
              type="text"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              disabled={submitting}
              maxLength={255}
              placeholder="np. Odpowiedź na wezwanie do uzupełnienia dokumentów"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="ship-body" className="mb-1 block text-xs font-semibold text-slate-700">
              Treść wiadomości
            </label>
            <textarea
              id="ship-body"
              value={textBody}
              onChange={(event) => setTextBody(event.target.value)}
              disabled={submitting}
              rows={3}
              placeholder="Krótka treść; dokument główny idzie jako pierwszy załącznik."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="rounded-lg border border-slate-100 p-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div className="flex-1">
                <label htmlFor="ship-tag" className="mb-1 block text-xs font-semibold text-slate-700">
                  Dokumenty z Paperless-ngx (tag)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="ship-tag"
                    type="text"
                    value={tag}
                    onChange={(event) => setTag(event.target.value)}
                    disabled={submitting}
                    className="w-40 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => void searchDocuments(tag)}
                    disabled={submitting || documents.busy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Icon
                      icon={documents.busy ? 'mdi:loading' : 'mdi:magnify'}
                      className={documents.busy ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
                    />
                    Szukaj
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Wybrano: {documentIds().length} · pierwszy dokument to pismo główne
              </p>
            </div>

            {documents.notConfigured && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Paperless-ngx nie jest skonfigurowany w hubie - wpisz identyfikatory dokumentów ręcznie.
              </p>
            )}
            {documents.error && (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
                {documents.error}
              </p>
            )}
            {documents.items && documents.items.length === 0 && (
              <p className="mt-2 text-[11px] text-slate-500">
                Brak dokumentów z tym tagiem. Zmień tag albo wpisz identyfikatory ręcznie.
              </p>
            )}
            {documents.items && documents.items.length > 0 && (
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                {documents.items.map((document) => {
                  const order = selected.indexOf(document.id);
                  return (
                    <li key={document.id}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={order >= 0}
                          onChange={() => toggleDocument(document.id)}
                          disabled={submitting}
                          className="mt-0.5"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-slate-800">
                            {order >= 0 ? `${order === 0 ? '① ' : `${order + 1}. `}` : ''}
                            {document.title}
                          </span>
                          <span className="block truncate text-[11px] text-slate-400">
                            #{document.id}
                            {document.original_file_name ? ` · ${document.original_file_name}` : ''}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-2">
              <label htmlFor="ship-manual" className="mb-1 block text-[11px] font-semibold text-slate-600">
                Albo identyfikatory Paperless (po przecinku)
              </label>
              <input
                id="ship-manual"
                type="text"
                value={manualIds}
                onChange={(event) => setManualIds(event.target.value)}
                disabled={submitting}
                placeholder="np. 1042, 1043"
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => void router.push('/kancelaria/wysylki')}
              disabled={submitting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Anuluj
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <Icon
                icon={submitting ? 'mdi:loading' : 'mdi:send-outline'}
                className={submitting ? 'h-4 w-4 animate-spin' : 'h-4 w-4'}
              />
              Utwórz i przekaż do zatwierdzenia
            </button>
          </div>
        </form>

        {submitting && <LoadingSpinner message="Zakładanie sprawy..." />}
      </div>
    </>
  );
};

NewShipmentPage.getLayout = (page: React.ReactElement) => (
  <RegisterSectionLayout section="kancelaria">{page}</RegisterSectionLayout>
);

export default NewShipmentPage;
