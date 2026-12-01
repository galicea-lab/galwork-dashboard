/**
 * Rejestr sekcji dashboardu (scenariuszy wdrożeniowych).
 *
 * Nowa sekcja = nowy plik konfiguracji i wpis w `SECTIONS`. Ścieżki stron
 * (`getStaticPaths` w src/pages/[section]/**) i menu powstają z tej listy,
 * więc kolejna faza sekcji nie wymaga zmian w komponentach.
 */
import { processInstancesApi, tasksApi } from '@galicea-lab/wf-ui';
import type { NavGroup } from '@/configs/navigation';
import type { TileConfig } from '@/types/homeTiles';
import type { RegisterConfig, ReportConfig, SectionConfig } from '@/types/sections';
import { SECTION_CRM } from './crm';
import { SECTION_UMOWY } from './umowy';
import { SECTION_IT } from './it';
import { SECTION_ZAKUPY } from './zakupy';
import { SECTION_PROJEKTY } from './projekty';
import { SECTION_KANCELARIA } from './kancelaria';
import { SECTION_SPRAWY } from './sprawy';
import { SECTION_BEZPIECZENSTWO } from './bezpieczenstwo';

export const SECTIONS: SectionConfig[] = [
  SECTION_IT,
  SECTION_ZAKUPY,
  SECTION_PROJEKTY,
  SECTION_KANCELARIA,
  SECTION_SPRAWY,
  SECTION_CRM,
  SECTION_BEZPIECZENSTWO,
  SECTION_UMOWY,
];

/** Segmenty zarezerwowane dla stron sekcji – nie mogą być slugiem rejestru. */
const RESERVED = new Set(['zadania', 'zestawienia']);

export function findSection(slug: string | undefined | null): SectionConfig | undefined {
  return SECTIONS.find((section) => section.slug === slug);
}

/** Rejestry i słowniki sekcji (słownik ma te same strony co rejestr). */
export function sectionRegisters(section: SectionConfig): RegisterConfig[] {
  return [...section.registers, ...section.dictionaries];
}

export function findRegister(
  section: SectionConfig | undefined,
  slug: string | undefined | null
): RegisterConfig | undefined {
  return section ? sectionRegisters(section).find((register) => register.slug === slug) : undefined;
}

export function findReport(
  section: SectionConfig | undefined,
  slug: string | undefined | null
): ReportConfig | undefined {
  return section?.reports.find((report) => report.slug === slug);
}

/** Klucze modeli sekcji (zadania sekcji, liczniki). */
export function sectionModelKeys(section: SectionConfig): string[] {
  return sectionRegisters(section).map((register) => register.model);
}

export function registerPath(section: SectionConfig, register: RegisterConfig): string {
  return `/${section.slug}/${register.slug}`;
}

export function recordPath(section: SectionConfig, register: RegisterConfig, id: string): string {
  return `${registerPath(section, register)}/karta?id=${encodeURIComponent(id)}`;
}

/** Ścieżki do `getStaticPaths`: rejestry i słowniki wszystkich sekcji. */
export function allRegisterParams(): { section: string; register: string }[] {
  return SECTIONS.flatMap((section) =>
    sectionRegisters(section).map((register) => ({ section: section.slug, register: register.slug }))
  );
}

export function allReportParams(): { section: string; report: string }[] {
  return SECTIONS.flatMap((section) =>
    section.reports.map((report) => ({ section: section.slug, report: report.slug }))
  );
}

/**
 * Kafelek sekcji na stronie głównej („Twoje obszary pracy”, src/configs/home.ts):
 * link do pulpitu sekcji, licznik Twoich zadań w modelach sekcji i zadań po terminie.
 */
export function sectionTile(section: SectionConfig): TileConfig {
  const processModelKeys = sectionModelKeys(section);
  return {
    id: `sekcja-${section.slug}`,
    title: section.title,
    description: section.summary ?? section.description,
    icon: section.icon,
    href: `/${section.slug}`,
    count: { metric: 'task-count', processModelKeys },
    overdue: { metric: 'overdue-task-count', processModelKeys },
  };
}

export function sectionTiles(): TileConfig[] {
  return SECTIONS.map(sectionTile);
}


/**
 * 2026-11-22: slugi sekcji, w których użytkownik ma otwarte zadania albo
 * widzi co najmniej jedną sprawę (lista spraw huba pokazuje tylko sprawy
 * widoczne dla użytkownika - uczestnik, kandydat zadania, rejestr jawny,
 * administrator procesów). Błąd zapytania nie ukrywa sekcji.
 */
export async function sectionsWithWork(sections: SectionConfig[] = SECTIONS): Promise<Set<string>> {
  // 2026-11-25: dwa żądania zamiast jednego na każdy rejestr - podsumowanie
  // skrzynki (wspólne z kafelkami) i jedno zliczenie spraw dla pozostałych sekcji
  const summary = await tasksApi.summary().catch(() => null);
  const result = new Set<string>();
  const remaining: SectionConfig[] = [];
  sections.forEach((section) => {
    const keys = sectionModelKeys(section);
    if (summary === null || keys.some((key) => (summary.by_process_model[key] ?? 0) > 0)) {
      result.add(section.slug);
    } else {
      remaining.push(section);
    }
  });
  const keys = Array.from(new Set(remaining.flatMap(sectionModelKeys)));
  const counts = await processInstancesApi.countByModel(keys).catch(() => null);
  remaining.forEach((section) => {
    if (counts === null || sectionModelKeys(section).some((key) => (counts[key] ?? 0) > 0)) {
      result.add(section.slug);
    }
  });
  return result;
}

/** Menu boczne sekcji: pulpit, rejestry, słowniki, zestawienia, zadania. */
export function sectionNavigation(section: SectionConfig): NavGroup[] {
  const groups: NavGroup[] = [
    {
      title: section.title,
      icon: section.icon,
      children: [
        { title: 'Pulpit sekcji', path: `/${section.slug}`, icon: 'mdi:view-dashboard-outline' },
        ...section.registers.map((register) => ({
          title: register.title,
          path: registerPath(section, register),
          icon: register.icon ?? 'mdi:format-list-bulleted',
        })),
        { title: 'Moje zadania w sekcji', path: `/${section.slug}/zadania`, icon: 'mdi:checkbox-marked-circle-outline' },
      ],
    },
  ];
  if (section.dictionaries.length > 0) {
    groups.push({
      title: 'Słowniki',
      icon: 'mdi:book-open-variant',
      children: section.dictionaries.map((dictionary) => ({
        title: dictionary.title,
        path: registerPath(section, dictionary),
        icon: dictionary.icon ?? 'mdi:book-outline',
      })),
    });
  }
  if (section.reports.length > 0) {
    groups.push({
      title: 'Zestawienia',
      icon: 'mdi:table-search',
      children: section.reports.map((report) => ({
        title: report.title,
        path: `/${section.slug}/zestawienia/${report.slug}`,
        icon: 'mdi:file-table-outline',
      })),
    });
  }
  groups.push({
    title: 'Start',
    icon: 'mdi:home-outline',
    children: [
      { title: 'Pulpit główny', path: '/home', icon: 'mdi:view-dashboard' },
      { title: 'Strona startowa', path: '/', icon: 'mdi:home-outline' },
    ],
  });
  return groups;
}

// Kontrola konfiguracji przy budowie: slug rejestru nie może zasłonić stron sekcji.
for (const section of SECTIONS) {
  for (const register of sectionRegisters(section)) {
    if (RESERVED.has(register.slug)) {
      throw new Error(`Sekcja ${section.slug}: slug rejestru „${register.slug}” jest zarezerwowany`);
    }
  }
  for (const report of section.reports) {
    if (!findRegister(section, report.register)) {
      throw new Error(`Sekcja ${section.slug}: zestawienie „${report.slug}” wskazuje nieznany rejestr`);
    }
  }
}
