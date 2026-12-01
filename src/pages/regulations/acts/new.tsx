/**
 * Dawny adres „pełnego formularza” aktu (/regulations/acts/new).
 *
 * 2026-11-28: formularz aktu jest zwykłym ekranem /regulations/acts/nowy
 * (jak /it/systemy/nowy) - modal zniknął, więc dawny adres tylko przekierowuje.
 * Eksport statyczny nie ma przekierowań serwera, stąd przekierowanie po stronie
 * klienta.
 */
import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import type { NextPage } from 'next';
import { LoadingSpinner } from '@/components/common';
import SectionLayout from '@/layouts/SectionLayout';

const LegacyNewActPage: NextPage = () => {
  const router = useRouter();

  useEffect(() => {
    void router.replace('/regulations/acts/nowy');
  }, [router]);

  return <LoadingSpinner message="Przechodzę do ekranu nowego aktu..." />;
};

LegacyNewActPage.getLayout = (page: React.ReactElement) => <SectionLayout>{page}</SectionLayout>;

export default LegacyNewActPage;
