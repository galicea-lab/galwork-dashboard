/**
 * Sekcja CRM – obsługa klientów (/crm).
 *
 * Modele w `galwork-models/crm`: kontakt (lead), szansa sprzedaży, oferta
 * i aktywność (dziennik kontaktów). Rejestry korzystają ze wspólnych stron
 * sekcji (`src/pages/[section]/**`): lista z kolumnami z
 * `metadata_extraction_paths`, karta obiektu (`galwork.record_step`),
 * ekran „nowy” z formularza startowego i zadania sekcji.
 *
 * Przypisania: kwalifikację, szansę i ofertę prowadzi osoba z pola
 * „Opiekun”, akceptację oferty — „Kierownik CRM”; rejestracja i archiwum są
 * dla grupy `crm` (Keycloak). Oferta po akceptacji zakłada sprawę wysyłki
 * e-Doręczeń (`kancelaria/edr-wysylka`) — `/crm/oferty` i
 * `/kancelaria/wysylki` pokazują więc dwie strony tego samego procesu.
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_CRM: SectionConfig = {
  slug: 'crm',
  code: 'CRM',
  title: 'CRM',
  icon: 'mdi:account-tie-outline',
  description:
    'Obsługa klientów: kontakt (lead), szansa sprzedaży z etapem i wartością, oferta ' +
    'z akceptacją kierownika i wysyłką przez e-Doręczenia oraz dziennik aktywności ' +
    '(spotkania, telefony, maile). Kontrahent pochodzi z kartoteki `kontrahenci`.',
  summary: 'CRM: kontakty, szanse sprzedaży, oferty i dziennik kontaktów.',
  phases: ['CRM.1'],
  registers: [
    {
      slug: 'szanse',
      model: 'crm-szansa-sprzedazowa',
      title: 'Szanse sprzedaży',
      icon: 'mdi:trending-up',
      description:
        'Szanse z etapem, wartością i prawdopodobieństwem — od kwalifikacji, przez ' +
        'ofertę i negocjacje, do wyniku (wygrana, przegrana, wstrzymana).',
      newLabel: 'Nowa szansa',
      titleField: 'Szansa.Kontrahent',
      defaultStatus: null,
      columns: ['kontrahent', 'opis', 'wartosc', 'etap', 'prawdopodobienstwo', 'termin'],
      phase: 'CRM.1',
    },
    {
      slug: 'kontakty',
      model: 'crm-kontakt',
      title: 'Kontakty (leady)',
      icon: 'mdi:account-search-outline',
      description:
        'Potencjalni klienci: rejestracja kontaktu, kwalifikacja i przekazanie do szansy ' +
        'sprzedaży albo odrzucenie z przyczyną.',
      newLabel: 'Nowy kontakt',
      titleField: 'Kontakt.Firma',
      defaultStatus: null,
      columns: ['osoba', 'firma', 'email', 'zrodlo', 'ocena', 'opiekun'],
      phase: 'CRM.1',
    },
    {
      slug: 'oferty',
      model: 'crm-oferta',
      title: 'Oferty',
      icon: 'mdi:file-document-outline',
      description:
        'Oferty handlowe: przygotowanie, akceptacja kierownika, wysyłka przez e-Doręczenia ' +
        'i wynik (przyjęta, odrzucona, brak odpowiedzi).',
      newLabel: 'Nowa oferta',
      titleField: 'Oferta.Kontrahent',
      defaultStatus: null,
      columns: ['kontrahent', 'przedmiot', 'wartosc_netto', 'termin_waznosci', 'opiekun'],
      phase: 'CRM.1',
    },
    {
      slug: 'aktywnosci',
      model: 'crm-aktywnosc',
      title: 'Aktywności',
      icon: 'mdi:phone-log-outline',
      description:
        'Dziennik kontaktów: spotkania, telefony, maile i oferty powiązane z kontrahentem ' +
        'i szansą — historia klienta niezależna od opiekuna.',
      newLabel: 'Nowa aktywność',
      titleField: 'Aktywność.Kontrahent',
      defaultStatus: null,
      columns: ['data', 'typ', 'kontrahent', 'opis', 'opiekun', 'nastepny_krok'],
      phase: 'CRM.1',
    },
  ],
  dictionaries: [],
  reports: [
    {
      slug: 'szanse-w-toku',
      title: 'Szanse w toku',
      description: 'Szanse aktywne — do prognozy sprzedaży i przeglądu tygodnia.',
      register: 'szanse',
      status: 'running',
      sort: '-started_at',
      columns: ['kontrahent', 'etap', 'wartosc', 'prawdopodobienstwo', 'termin', 'opiekun'],
      phase: 'CRM.1',
    },
  ],
};

export default SECTION_CRM;
