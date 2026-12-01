/**
 * Sekcja PS – Pisma i sprawy (/sprawy).
 *
 * Modele w `galwork-models/sprawy`: teczka sprawy (rejestr teczek, numer
 * nadaje krok systemowy `sprawy.teczka-numer`) i dokument sprawy
 * (wybór teczki z rejestru, numer w teczce, wysyłka przez wspólny obieg
 * e-Doręczeń `kancelaria/edr-wysylka`).
 *
 * Rejestry korzystają ze wspólnych stron sekcji (`src/pages/[section]/**`):
 * lista z kolumnami z `metadata_extraction_paths`, karta obiektu
 * (`galwork.record_step`) i ekran „nowy” z formularza startowego.
 *
 * Teczki są jednocześnie słownikiem dla innych obiegów: `galwork.dictionary`
 * w modelu deklaruje `teczki-spraw` (etykieta = Nr teczki, tylko otwarte
 * teczki), więc formularze pism i dokumentów wybierają teczkę z tego rejestru,
 * a nie wpisują symbol ręcznie. Słownik i filtrowanie: patrz
 * `galwork-models-book/obszary/dzialy/pisma-i-sprawy.md`.
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_SPRAWY: SectionConfig = {
  slug: 'sprawy',
  code: 'PS',
  title: 'Pisma i sprawy',
  icon: 'mdi:folder-account-outline',
  description:
    'Rejestr teczek spraw (JRWA, kategoria archiwizacji, terminy) i dokumentów ' +
    'sprawy (temat, teczka, numer w teczce, wysyłka przez e-Doręczenia). ' +
    'Teczka z tego rejestru jest wybierana w formularzach pism i dokumentów.',
  summary: 'Pisma i sprawy: teczki spraw (rejestr + słownik) i dokumenty sprawy.',
  phases: ['PS.1'],
  registers: [
    {
      slug: 'teczki',
      model: 'teczka-sprawy',
      title: 'Teczki spraw',
      icon: 'mdi:folder-multiple-outline',
      description:
        'Teczki spraw z numerem z rejestru, JRWA i kategorią archiwizacji — ' +
        'otwarte teczki trafiają do słownika `teczki-spraw` dla innych obiegów.',
      newLabel: 'Nowa teczka',
      titleField: 'Krótki opis  sprawy',
      // rejestr pokazuje też teczki zarchiwizowane i anulowane
      defaultStatus: null,
      columns: ['nr_teczki', 'opis', 'dzial', 'jrwa', 'kategoria_archiwizacji', 'termin'],
      phase: 'PS.1',
    },
    {
      slug: 'dokumenty',
      model: 'dokumenty-sprawy',
      title: 'Dokumenty spraw',
      icon: 'mdi:file-document-edit-outline',
      description:
        'Dokumenty działowe: rejestracja, przypisanie teczki z rejestru, numer ' +
        'w teczce i sygnatura, wysyłka przez e-Doręczenia — powiązane z teczką linkiem.',
      newLabel: 'Nowy dokument',
      titleField: 'Temat',
      defaultStatus: null,
      columns: ['temat', 'dzial', 'teczka', 'sygnatura', 'data_rejestracji'],
      linkFields: ['link'],
      phase: 'PS.1',
    },
  ],
  dictionaries: [],
  reports: [
    {
      slug: 'teczki-otwarte',
      title: 'Teczki otwarte',
      description: 'Teczki w trakcie prowadzenia (niezarchiwizowane, nieanulowane).',
      register: 'teczki',
      status: 'running',
      sort: '-started_at',
      columns: ['nr_teczki', 'opis', 'dzial', 'kategoria_archiwizacji'],
      phase: 'PS.1',
    },
    {
      slug: 'dokumenty-bez-sygnatury',
      title: 'Dokumenty bez sygnatury',
      description:
        'Dokumenty w toku, którym nie nadano jeszcze teczki i numeru w teczce.',
      register: 'dokumenty',
      status: 'running',
      columns: ['temat', 'dzial', 'teczka', 'sygnatura'],
      phase: 'PS.1',
    },
  ],
};

export default SECTION_SPRAWY;
