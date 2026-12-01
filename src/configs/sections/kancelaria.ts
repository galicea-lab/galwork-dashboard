/**
 * Sekcja KANC – Kancelaria (/kancelaria).
 *
 * Pierwszy obieg: **Wysyłka e-Doręczeń** (`galwork-models/kancelaria/
 * edr-wysylka`) — przygotowanie przesyłki, zatwierdzenie przez pocztę,
 * wysyłka z kolejki huba (`scripts/edr.py send`) i potwierdzenie doręczenia
 * (`scripts/edr.py evidences`).
 *
 * Rejestr korzysta ze wspólnych stron sekcji (`src/pages/[section]/**`):
 * lista (kolumny z `metadata_extraction_paths` modelu), karta obiektu
 * (`galwork.record_step` = krok „Potwierdzenie doręczenia”) i zadania.
 * Nową przesyłkę zakłada własny ekran `/kancelaria/nowa` (`newHref`), bo
 * potrzebuje wyboru dokumentów z Paperless-ngx i potwierdzenia adresu
 * w Bazie Adresów Elektronicznych; karta dostaje panel e-Doręczeń
 * (`detail: 'edr-wysylka'` — identyfikator wiadomości, dociąganie UPO).
 *
 * Kolejne fazy dopisują się tutaj, bez nowych stron: rejestr pism
 * przychodzących (`edr-korespondencja`), skany i słowniki.
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_KANCELARIA: SectionConfig = {
  slug: 'kancelaria',
  code: 'KANC',
  title: 'Kancelaria',
  icon: 'mdi:inbox-arrow-down-outline',
  description:
    'Korespondencja wychodząca i przychodząca: wysyłka pism przez e-Doręczenia ' +
    '(przygotowanie, zatwierdzenie przez pocztę, kolejka wysyłki, potwierdzenia ' +
    'doręczenia), korespondencja przychodząca i skany.',
  summary: 'Kancelaria: pisma przychodzące (jedno wejście wpływu) i wysyłka e-Doręczeń.',
  phases: ['KANC.1'],
  registers: [
    {
      slug: 'wysylki',
      model: 'edr-wysylka',
      title: 'Wysyłki e-Doręczeń',
      icon: 'mdi:email-fast-outline',
      description:
        'Przesyłki pism przez e-Doręczenia — temat, odbiorca, adres do doręczeń, ' +
        'identyfikator wiadomości i status; karta pokazuje przebieg i potwierdzenia.',
      newLabel: 'Nowa przesyłka',
      newHref: '/kancelaria/nowa',
      titleField: 'subject',
      // rejestr pokazuje też przesyłki zakończone (doręczone, anulowane)
      defaultStatus: null,
      columns: ['subject', 'odbiorca', 'ade_to', 'message_id'],
      detail: 'edr-wysylka',
      phase: 'KANC.1',
    },
    {
      slug: 'pisma',
      model: 'pisma-przychodzace',
      title: 'Pisma przychodzące',
      icon: 'mdi:email-receive-outline',
      description:
        'Rejestr wpływów z jednym wejściem dla wszystkich źródeł (e-Doręczenia, papier, ' +
        'skan, e-mail) — nadawca, temat, teczka sprawy i sygnatura wg instrukcji kancelaryjnej.',
      newLabel: 'Nowy wpływ',
      titleField: 'Temat',
      // rejestr pokazuje też pisma zarchiwizowane
      defaultStatus: null,
      columns: ['temat', 'nadawca', 'zrodlo', 'data_wplywu', 'teczka', 'sygnatura'],
      phase: 'KANC.1',
    },
  ],
  dictionaries: [],
  reports: [
    {
      slug: 'w-toku',
      title: 'Przesyłki w toku',
      description: 'Wysyłki, które nie zostały jeszcze doręczone ani anulowane.',
      register: 'wysylki',
      status: 'running',
      sort: '-started_at',
      columns: ['subject', 'odbiorca', 'ade_to'],
      phase: 'KANC.1',
    },
    {
      slug: 'pisma-w-obiegu',
      title: 'Pisma w obiegu',
      description: 'Pisma przychodzące w trakcie obsługi (niezarchiwizowane).',
      register: 'pisma',
      status: 'running',
      sort: '-started_at',
      columns: ['temat', 'nadawca', 'teczka'],
      phase: 'KANC.1',
    },
  ],
};

export default SECTION_KANCELARIA;
