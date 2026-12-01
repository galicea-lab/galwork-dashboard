/**
 * Sekcja Umowy – jeden obieg umów i aneksów (/umowy).
 *
 * Zgodnie z 3.6 reorganizacji modeli: model `umowy` (folder `umowy/umowa`)
 * prowadzi umowę i aneks w jednym obiegu, a rejestr jest widokiem tej sekcji
 * (wszystkie umowy, do przeglądu, wygasające, aneksy) — nie osobnym modelem.
 * Wcześniejsze modele `umowy`, `aneks-umowa`, `rejestr-umow`, `aneks-karta`
 * i `karta-przegladu-umowy` zostały wchłonięte.
 *
 * Rejestr ma `galwork.visibility = all` (pracownicy czytają listę umów);
 * edycja i akcje pozostają dla uczestników sprawy i kancelarii.
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_UMOWY: SectionConfig = {
  slug: 'umowy',
  code: 'UM',
  title: 'Umowy',
  icon: 'mdi:file-sign',
  description:
    'Umowy i aneksy w jednym obiegu: dane umowy i kontrahenta, matryca akceptacji ' +
    '(przełożony, prawnik, dyrektor pionu, controlling), podpis, rejestracja, ' +
    'umowa aktywna i przegląd. Rejestr pokazuje wszystkie umowy, terminy przeglądu ' +
    'i wygaśnięcia oraz aneksy.',
  summary: 'Umowy i aneksy: akceptacje, podpis, rejestr i przegląd.',
  phases: ['UM.1'],
  registers: [
    {
      slug: 'umowy',
      model: 'umowy',
      title: 'Umowy',
      icon: 'mdi:file-document-multiple-outline',
      description:
        'Wszystkie umowy i aneksy: numer, tytuł, kontrahent, wartość, data podpisania ' +
        'i data przeglądu. Karta pokazuje przebieg akceptacji i historię zmian.',
      newLabel: 'Nowa umowa',
      titleField: 'Wniosek.Tytuł',
      defaultStatus: null,
      columns: ['numer', 'tytul', 'rodzaj_dokumentu', 'kontrahent', 'wartosc',
                'data_podpisania', 'data_przegladu'],
      phase: 'UM.1',
    },
  ],
  dictionaries: [],
  reports: [
    {
      slug: 'do-przegladu',
      title: 'Umowy do przeglądu',
      description: 'Umowy aktywne — najbliższy termin przeglądu na górze.',
      register: 'umowy',
      status: 'running',
      sort: 'm.data_przegladu',
      columns: ['numer', 'tytul', 'kontrahent', 'data_przegladu', 'wynik_przegladu'],
      phase: 'UM.1',
    },
    {
      slug: 'wygasajace',
      title: 'Umowy wygasające',
      description: 'Umowy aktywne — najbliższa data końca obowiązywania na górze.',
      register: 'umowy',
      status: 'running',
      sort: 'm.data_koncowa',
      columns: ['numer', 'tytul', 'kontrahent', 'data_koncowa'],
      phase: 'UM.1',
    },
    {
      slug: 'aneksy',
      title: 'Aneksy',
      description: 'Tylko aneksy do umów (rodzaj dokumentu: aneks).',
      register: 'umowy',
      filter: { rodzaj_dokumentu: 'aneks' },
      status: null,
      columns: ['numer', 'tytul', 'kontrahent', 'data_podpisania'],
      phase: 'UM.1',
    },
  ],
};
