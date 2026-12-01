/**
 * Sekcja IT – Informatyka i bezpieczeństwo informacji (/it).
 *
 * Faza IT.1 Inwentaryzacja systemów i usług (galwork-dev-jw/wdrozenia/galicea/
 * SCENARIUSZ_IT.md). Kolejne fazy dopisują się tutaj, bez nowych stron:
 *  - IT.2: rejestry `rejestracja-sprzetu-it` (Sprzęt), `zgloszenie-serwisowe`
 *    (Zgłoszenia - helpdesk) i `zamowienie-uslugi` (Usługi), słownik
 *    `uslugi-it`, zestawienie „Sprzęt bez szyfrowania”,
 *  - IT.3: `licencje-subskrypcje`, słownik `rejestr-zmian` (zmiany w systemach
 *    są rodzajem zgłoszenia w `zgloszenie-serwisowe`),
 *  - IT.4: `wniosek-o-uprawnienia` (konta i uprawnienia).
 */
import type { SectionConfig } from '@/types/sections';

export const SECTION_IT: SectionConfig = {
  slug: 'it',
  code: 'IT',
  title: 'Informatyka',
  icon: 'mdi:server-network',
  description:
    'Systemy i usługi, z których korzysta organizacja: właściciel, dostawca, lokalizacja ' +
    'danych, umowa powierzenia, kopie zapasowe. Rejestr zasila wybór systemu w zgłoszeniach ' +
    'i zmianach oraz rejestr czynności przetwarzania (sekcja Ochrona danych).',
  summary: 'Systemy i domeny, zgłoszenia (helpdesk), usługi IT i wnioski o uprawnienia.',
  phases: ['IT.1', 'IT.2', 'IT.4'],
  registers: [
    {
      slug: 'systemy',
      model: 'rejestr-systemow',
      title: 'Systemy i usługi',
      icon: 'mdi:server',
      description: 'Rejestr systemów i usług IT – wpis, przegląd, aktualizacja albo wycofanie.',
      newLabel: 'Nowy system',
      titleField: 'nazwa',
      defaultStatus: 'running',
      phase: 'IT.1',
    },
    {
      slug: 'zgloszenia',
      model: 'zgloszenie-serwisowe',
      title: 'Zgłoszenia',
      icon: 'mdi:lifebuoy',
      description:
        'Helpdesk: awarie i incydenty, prośby serwisowe, zmiany w systemach i na stronie, ' +
        'nowe wersje systemów. Incydent z danymi osobowymi trafia do IOD.',
      newLabel: 'Nowe zgłoszenie',
      titleField: 'tytul',
      defaultStatus: 'running',
      columns: ['rodzaj', 'tytul', 'system', 'pilnosc', 'priorytet', 'wykonawca', 'termin'],
      phase: 'IT.2',
    },
    {
      slug: 'uslugi',
      model: 'zamowienie-uslugi',
      title: 'Usługi',
      icon: 'mdi:room-service-outline',
      description:
        'Zamówienia usług z katalogu (np. szyfrowanie laptopa, przygotowanie sprzętu, ' +
        'skrzynka w domenie) - powiązane z systemami, domenami i sprzętem.',
      newLabel: 'Zamów usługę',
      titleField: 'usluga',
      defaultStatus: 'running',
      columns: ['usluga', 'dla_kogo', 'system', 'domena', 'sprzet', 'termin_realizacji', 'data_wykonania'],
      phase: 'IT.2',
    },
    {
      slug: 'uprawnienia',
      model: 'wniosek-o-uprawnienia',
      title: 'Uprawnienia',
      icon: 'mdi:account-key-outline',
      description:
        'Wnioski o konto i uprawnienia w systemach z rejestru - akceptacja przełożonego ' +
        'i właściciela systemu, realizacja w IT.',
      newLabel: 'Nowy wniosek',
      titleField: 'operacja',
      defaultStatus: 'running',
      columns: ['operacja', 'osoba', 'system', 'grupa', 'od', 'do', 'data_realizacji'],
      phase: 'IT.4',
    },
  ],
  dictionaries: [
    {
      slug: 'domeny',
      model: 'domeny',
      title: 'Domeny i certyfikaty',
      icon: 'mdi:web',
      description: 'Domeny, rejestratorzy, terminy wygaśnięcia i certyfikaty TLS.',
      newLabel: 'Nowa domena',
      titleField: 'domena',
      defaultStatus: 'running',
      phase: 'IT.1',
    },
    {
      slug: 'katalog-uslug',
      model: 'uslugi-it',
      title: 'Katalog usług IT',
      icon: 'mdi:format-list-checks',
      description: 'Usługi, które można zamówić w IT: akceptacja przełożonego, czas realizacji, wymagane dane.',
      newLabel: 'Nowa usługa',
      titleField: 'nazwa',
      defaultStatus: 'running',
      phase: 'IT.2',
    },
  ],
  reports: [
    {
      slug: 'bez-umowy-powierzenia',
      title: 'Systemy bez umowy powierzenia',
      description: 'Umowa powierzenia „do zawarcia” – lista do uzupełnienia w sekcji Ochrona danych.',
      register: 'systemy',
      filter: { umowa_powierzenia: 'do zawarcia' },
      status: 'running',
      columns: ['nazwa', 'wlasciciel', 'dostawca', 'dane_osobowe'],
      phase: 'IT.1',
    },
    {
      slug: 'dane-poza-eog',
      title: 'Dane poza EOG',
      description: 'Systemy przechowujące dane poza Europejskim Obszarem Gospodarczym.',
      register: 'systemy',
      filter: { lokalizacja_danych: 'poza EOG' },
      status: 'running',
      columns: ['nazwa', 'dostawca', 'model_utrzymania', 'umowa_powierzenia'],
      phase: 'IT.1',
    },
    {
      slug: 'domeny-wg-wygasniecia',
      title: 'Domeny według daty wygaśnięcia',
      description: 'Najbliższe terminy odnowienia na górze.',
      register: 'domeny',
      sort: 'm.data_wygasniecia',
      status: 'running',
      phase: 'IT.1',
    },
    {
      slug: 'zgloszenia-wg-terminu',
      title: 'Otwarte zgłoszenia według terminu',
      description: 'Zgłoszenia w toku - najbliższy termin realizacji na górze.',
      register: 'zgloszenia',
      sort: 'm.termin',
      status: 'running',
      columns: ['tytul', 'rodzaj', 'priorytet', 'wykonawca', 'termin'],
      phase: 'IT.2',
    },
    {
      slug: 'uprawnienia-czasowe',
      title: 'Uprawnienia czasowe według daty końca',
      description: 'Zrealizowane wnioski - najbliższa data „Obowiązuje do” na górze (do odebrania).',
      register: 'uprawnienia',
      sort: 'm.do',
      status: 'completed',
      columns: ['osoba', 'system', 'grupa', 'do'],
      phase: 'IT.4',
    },
  ],
};

export default SECTION_IT;
