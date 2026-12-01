/**
 * Sekcja Bezpieczeństwo – klucze i dostęp (/bezpieczenstwo).
 *
 * Pierwszy etap systemu bezpieczeństwa (propozycja w
 * `galwork-dev-book/czesc-3-cechy/03-system-bezpieczenstwa.md`): rejestr
 * kluczy, kart dostępu, PIN-ów i uprawnień w aplikacjach oraz wnioski
 * o dostęp. Rejestr jest kartoteką (`galwork.record_step` = „Aktywny”,
 * `edit_step` = „Edycja danych”): wydanie, zwrot, zgubienie i wycofanie
 * są krokami karty, nie osobnymi obiegami.
 *
 * Widoczność: rejestr ma `galwork.visibility = participants`, a zadania
 * karty mają kandydatów z grupy `it` — dlatego listę widzą osoby
 * z grupy `it` (kustosz/administrator) i administratorzy procesów.
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_BEZPIECZENSTWO: SectionConfig = {
  slug: 'bezpieczenstwo',
  code: 'SEC',
  title: 'Bezpieczeństwo',
  icon: 'mdi:shield-lock-outline',
  description:
    'Klucze i dostęp: rejestr kluczy, kart dostępu, PIN-ów i uprawnień w aplikacjach, ' +
    'wydanie i zwrot posiadaczowi, zgubienie i wycofanie oraz wnioski o uprawnienia ' +
    'z akceptacją kierownika i realizacją przez IT/kustosza.',
  summary: 'Bezpieczeństwo: rejestr kluczy i wnioski o dostęp.',
  phases: ['SEC.1'],
  registers: [
    {
      slug: 'klucze',
      model: 'rejestr-kluczy',
      title: 'Klucze i dostęp',
      icon: 'mdi:key-variant',
      description:
        'Kartoteka kluczy, kart dostępu, PIN-ów i uprawnień w aplikacjach: identyfikator, ' +
        'budynek i pomieszczenie, posiadacz, data wydania i planowanego zwrotu. ' +
        'Karta pokazuje stan wpisu i historię zmian.',
      newLabel: 'Nowy klucz',
      titleField: 'Klucz.Identyfikator klucza',
      defaultStatus: 'running',
      columns: ['typ', 'budynek', 'pomieszczenie', 'posiadacz', 'wydano', 'zwrot'],
      phase: 'SEC.1',
    },
    {
      slug: 'wnioski',
      model: 'wniosek-o-uprawnienia-do-klucza',
      title: 'Wnioski o dostęp',
      icon: 'mdi:account-key-outline',
      description:
        'Wnioski o nadanie lub odebranie uprawnień do klucza, karty, PIN-u albo aplikacji: ' +
        'wybór klucza z rejestru i posiadacza z kartoteki pracowników, akceptacja kierownika, ' +
        'wydanie przez IT/kustosza i archiwum.',
      newLabel: 'Nowy wniosek',
      titleField: 'Imię i nazwisko',
      defaultStatus: 'running',
      columns: ['wnioskodawca', 'klucz', 'typ', 'decyzja', 'data_wydania'],
      phase: 'SEC.1',
    },
  ],
  dictionaries: [],
  reports: [],
};
