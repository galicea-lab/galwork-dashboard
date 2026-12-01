/**
 * Konfiguracja sekcji "REGULACJE I WDROŻENIA" (/regulations).
 *
 * Sekcja jest odpowiednikiem pulpitu głównego, ale dla obszaru regulacji:
 * akty prawne (repozytorium aktów), wdrożenia obiegów w jednostkach
 * organizacyjnych, dokumenty spraw i dyskusje. Kafelki opisane są danymi -
 * tak jak na stronie startowej (src/configs/home.ts) - a menu boczne sekcji
 * znajduje się w src/configs/navigation.ts (REGULATIONS_NAVIGATION).
 *
 * 2026-11-21: kafelek „Akty prawne” informuje o szybkim dodawaniu aktu.
 * 2026-11-28: akty prawne przegląda się jak rejestry sekcji (/it/systemy):
 * lista metadanych modelu `dokumenty`, karta obiektu i ekran „Nowy akt”
 * zamiast okna modalnego. Strony pozostają pod /regulations/acts, dlatego
 * konfiguracja NIE jest wpisana do `SECTIONS` (src/configs/sections/index.ts) -
 * dynamiczne strony [section]/[register] dublowałyby ten sam adres.
 *
 * Liczniki (`count`/`overdue`) to klucze z src/api/metrics.ts, m.in.:
 *  - `act-count`            - akty w repozytorium (sprawy modelu `dokumenty`),
 *  - `active-rollout-count` - wdrożenia obowiązujące dziś (GET /process-rollouts).
 */
import type { TileConfig } from '@/types/homeTiles';
import type { RegisterConfig, SectionConfig } from '@/types/sections';

/**
 * Pole formularza aktu z dowiązaniem do sprawy projektu (wdrożenie aktu).
 * Na razie wpisywane ręcznie; docelowo wdrożenie uruchomi obieg projektu
 * jako podproces (callActivity), a pole zniknie na rzecz danych procesu.
 */
export const ACT_PROJECT_FIELD = 'Projekt wdrożenia';

/**
 * Rejestr aktów prawnych = sprawy modelu `dokumenty` (repozytorium aktów).
 * Kolumny pochodzą z `metadata_extraction_paths` modelu; `projekt` to
 * dowiązanie do sprawy projektu wdrożenia (katalog projekty/projekt) - na
 * razie wpisywane ręcznie, docelowo podproces.
 */
export const ACTS_REGISTER: RegisterConfig = {
  slug: 'acts',
  model: 'dokumenty',
  title: 'Akty prawne',
  icon: 'mdi:book-law',
  description:
    'Akty wewnętrzne z repozytorium regulacji: numer, tytuł, data wydania, ' +
    'data wejścia w życie, status i projekt wdrożenia.',
  newLabel: 'Dodaj akt',
  titleField: 'Tytuł dokumentu',
  defaultStatus: null,
  columns: ['nr', 'tytul', 'typ', 'data_wydania', 'obowiazuje_od', 'status', 'projekt'],
  linkFields: ['projekt'],
};

/**
 * Sekcja dla stron rejestru aktów: adresy budowane z `slug` sekcji i rejestru
 * to /regulations/acts, /regulations/acts/nowy i /regulations/acts/karta.
 */
export const REGULATIONS_SECTION: SectionConfig = {
  slug: 'regulations',
  code: 'REG',
  title: 'Regulacje i wdrożenia',
  icon: 'mdi:gavel',
  description:
    'Repozytorium aktów wewnętrznych i rejestr wdrożeń obiegów w jednostkach ' +
    'organizacyjnych.',
  phases: ['REG.1'],
  registers: [ACTS_REGISTER],
  dictionaries: [],
  reports: [],
};

export const REGULATIONS_INTRO = {
  title: 'Regulacje i wdrożenia',
  lead:
    'Repozytorium aktów wewnętrznych, rejestr wdrożeń obiegów w jednostkach ' +
    'organizacyjnych oraz sprawy z dokumentami i dyskusjami.',
  paragraphs: [
    'Wdrożenia obiegów powstają wyłącznie z aktu prawnego (krok "Wdrożenie obiegów"), ' +
      'więc rejestr pokazuje, na podstawie którego aktu obieg jest używany - w trybie ' +
      'testowym, pomocniczym albo produkcyjnym.',
    'Treść aktu oraz dokumenty sprawy pobierane są przez sprawę w repozytorium - ' +
      'uprawnienia sprawdza galwork-hub.',
  ],
  tilesTitle: 'Obszary sekcji',
  latestRolloutsTitle: 'Najnowsze wdrożenia obiegów',
  latestInstancesTitle: 'Ostatnie sprawy',
} as const;

export const REGULATIONS_TILES: TileConfig[] = [
  {
    id: 'akty-prawne',
    title: 'Akty prawne',
    description: 'Akty w repozytorium regulacji - rejestr z wyszukiwaniem i kartą aktu.',
    icon: 'mdi:book-law',
    href: '/regulations/acts',
    count: { metric: 'act-count' },
  },
  {
    id: 'wdrozenia-obiegow',
    title: 'Wdrożenia obiegów',
    description: 'Obiegi w użyciu w jednostkach organizacyjnych - tryb i okres wdrożenia.',
    icon: 'mdi:rocket-launch-outline',
    href: '/regulations/rollouts',
    count: { metric: 'active-rollout-count' },
  },
  {
    id: 'obiegi-w-toku',
    title: 'Obiegi w toku',
    description: 'Uruchomione instancje procesów wraz z dokumentami i dyskusjami.',
    icon: 'mdi:progress-clock',
    href: '/process-instances',
    count: { metric: 'process-count', status: 'running' },
  },
  {
    id: 'moje-zadania',
    title: 'Moje zadania',
    description: 'Twoje zadania w obiegach, w tym te po terminie.',
    icon: 'mdi:checkbox-marked-circle-outline',
    href: '/tasks',
    count: { metric: 'task-count' },
    overdue: { metric: 'overdue-task-count' },
  },
];
