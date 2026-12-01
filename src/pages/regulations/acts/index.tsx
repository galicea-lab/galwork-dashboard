/**
 * AKTY PRAWNE - repozytorium regulacji wewnętrznych: rejestr spraw modelu
 * `dokumenty` (galwork-models/regulacje/dokumenty).
 *
 * Widok jest ten sam co w rejestrach sekcji (/it/systemy): kolumny z
 * `metadata_extraction_paths` modelu, wyszukiwanie, filtry, sortowanie,
 * eksport CSV i karta obiektu. Nie ma już okna modalnego ze statusem aktu -
 * status prawny (redakcje, akty zmieniające i uchylające) pokazuje karta aktu
 * (`/regulations/acts/karta`) w sekcji dokumentów.
 *
 * 2026-11-28: nowy akt powstaje na ekranie /regulations/acts/nowy (jak
 * /it/systemy/nowy); plik PDF nie jest wymagany - akt może być wyłącznie
 * wpisem metadanych. Widoczność przycisku wynika z GET /v1/wf/me/permissions
 * (grupy z [wf] act_editor_groups / act_editor).
 */
import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import type { NextPage } from 'next';
import { Icon } from '@iconify/react';
import { RegisterList } from '@/components/registers';
import { ACTS_REGISTER, REGULATIONS_SECTION } from '@/configs/regulations';
import { registerPath } from '@/configs/sections';
import { useCanCreateActState } from '@/hooks/useCanCreateAct';
import SectionLayout from '@/layouts/SectionLayout';
import type { RegisterConfig } from '@/types/sections';

const ActsPage: NextPage = () => {
  const { canCreateAct } = useCanCreateActState();

  // Brak uprawnienia chowa też odnośnik „Dodaj akt” w pustej liście rejestru.
  const register: RegisterConfig = { ...ACTS_REGISTER, canCreate: canCreateAct ? undefined : false };

  return (
    <>
      <Head>
        <title>Akty prawne | Regulacje i wdrożenia</title>
      </Head>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{ACTS_REGISTER.title}</h1>
            <p className="mt-1 text-xs text-slate-500">{ACTS_REGISTER.description}</p>
          </div>
          {canCreateAct && (
            <Link
              href={`${registerPath(REGULATIONS_SECTION, ACTS_REGISTER)}/nowy`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              <Icon icon="mdi:plus" className="h-4 w-4" />
              {ACTS_REGISTER.newLabel ?? 'Nowy akt'}
            </Link>
          )}
        </div>

        <RegisterList section={REGULATIONS_SECTION} register={register} />
      </div>
    </>
  );
};

ActsPage.getLayout = (page: React.ReactElement) => <SectionLayout>{page}</SectionLayout>;

export default ActsPage;
