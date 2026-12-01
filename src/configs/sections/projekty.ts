/**
 * Sekcja PRJ – Projekty (/projekty).
 *
 * Obieg `projekty/projekt` z `galwork-models`: inicjowanie projektu, plan
 * działań i zakupów, akceptacja prowadzona poza systemem, realizacja,
 * wdrożenie i zarządzenie eksploatacyjne w repozytorium aktów.
 *
 * Rejestr korzysta z tych samych stron co rejestr systemów IT
 * (`src/pages/[section]/**`): lista z kolumnami z `metadata_extraction_paths`
 * modelu, karta obiektu (`galwork.record_step` = krok „W realizacji”) oraz
 * ekran „Nowy projekt” z formularza startowego modelu.
 *
 * Kolejne fazy dopisują się tutaj, bez nowych stron: zestawienia (np.
 * „Projekty po terminie”) i słowniki (np. obiekty kosztowe).
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_PROJEKTY: SectionConfig = {
  slug: 'projekty',
  code: 'PRJ',
  title: 'Projekty',
  icon: 'mdi:briefcase-outline',
  description:
    'Projekty uczelni: definicja i struktura PSP, plan działań i zakupów, budżet, ' +
    'realizacja oraz wdrożenie efektów. Sprawę prowadzi kierownik projektu, a osoby ' +
    'wskazane w karcie akceptują plan działań i wdrożenie.',
  summary: 'Projekty: karta projektu, plan działań i zakupów, wdrożenie i eksploatacja.',
  phases: ['PRJ.1'],
  registers: [
    {
      slug: 'projekty',
      model: 'projekt',
      title: 'Projekty',
      icon: 'mdi:briefcase-variant-outline',
      description:
        'Rejestr projektów – karta projektu, postęp planu działań i zakupów, efekty ' +
        'i wdrożenie oraz powiązane zarządzenie eksploatacyjne.',
      newLabel: 'Nowy projekt',
      titleField: 'Nazwa projektu',
      // rejestr pokazuje też projekty zakończone i porzucone; listę zawęża filtr statusu
      defaultStatus: null,
      columns: ['nazwa', 'kierownik', 'termin', 'budzet', 'psp', 'efekty_link'],
      linkFields: ['efekty_link'],
      phase: 'PRJ.1',
    },
  ],
  dictionaries: [],
  reports: [
    {
      slug: 'projekty-wg-terminu',
      title: 'Projekty według terminu',
      description: 'Najbliższe terminy zakończenia projektów na górze.',
      register: 'projekty',
      sort: 'm.termin',
      status: null,
      columns: ['nazwa', 'kierownik', 'termin', 'budzet'],
      phase: 'PRJ.1',
    },
  ],
};

export default SECTION_PROJEKTY;
