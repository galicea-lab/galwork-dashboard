/**
 * NOWY AKT (/regulations/acts/nowy) - ekran jak /it/systemy/nowy: formularz
 * startowy modelu `dokumenty` i zapis sprawy w repozytorium aktów.
 *
 * Plik PDF jest opcjonalny (2026-11-28) - akt może być na razie wyłącznie
 * wpisem metadanych; treść dogrywa się później w sprawie (karta aktu).
 * Po zapisie przechodzimy do karty aktu, nie do przebiegu sprawy.
 */
import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { NextPage } from 'next';
import { Icon } from '@iconify/react';
import ActCreateForm from '@/components/regulations/ActCreateForm';
import { LoadingSpinner } from '@/components/common';
import { ACTS_REGISTER } from '@/configs/regulations';
import { useCanCreateActState } from '@/hooks/useCanCreateAct';
import SectionLayout from '@/layouts/SectionLayout';
import type { ActCreateResult } from '@/types/acts';

const NewActPage: NextPage = () => {
  const router = useRouter();
  const { canCreateAct, loading } = useCanCreateActState();

  const openCard = (result: ActCreateResult) => {
    void router.push(`/regulations/acts/karta?id=${encodeURIComponent(result.instance_id)}`);
  };

  return (
    <>
      <Head>
        <title>Nowy akt | Regulacje i wdrożenia</title>
      </Head>

      <div className="max-w-4xl space-y-4">
        <div>
          <Link
            href="/regulations/acts"
            className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition-colors hover:text-blue-600"
          >
            <Icon icon="mdi:arrow-left" className="h-4 w-4" />
            {ACTS_REGISTER.title}
          </Link>
          <h1 className="text-xl font-bold text-slate-900">Nowy akt</h1>
          <p className="mt-1 text-xs text-slate-500">
            Rejestracja aktu w repozytorium regulacji: dane aktu, data wejścia w życie i -
            opcjonalnie - plik PDF oraz dowiązanie do projektu wdrożenia.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner message="Sprawdzanie uprawnień..." />
        ) : !canCreateAct ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800"
          >
            Nie masz uprawnienia do dodawania aktów w repozytorium regulacji.
          </div>
        ) : (
          <div className="gw-frame p-5">
            <ActCreateForm
              onCreated={openCard}
              onCancel={() => void router.push('/regulations/acts')}
            />
          </div>
        )}
      </div>
    </>
  );
};

NewActPage.getLayout = (page: React.ReactElement) => <SectionLayout>{page}</SectionLayout>;

export default NewActPage;
