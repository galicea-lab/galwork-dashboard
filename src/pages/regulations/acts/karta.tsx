/**
 * KARTA AKTU (/regulations/acts/karta?id=...) - karta obiektu rejestru jak
 * /it/systemy/karta: dane aktu z kroku „Repozytorium dokumentów” (tylko do
 * odczytu), a pod nimi to, co jest specyficzne dla aktu:
 *
 *  - dowiązanie do projektu wdrożenia (pole „Projekt wdrożenia”, na razie
 *    wpisywane ręcznie - docelowo podproces obiegu projektu),
 *  - dokumenty sprawy: wersje treści, skróty sha256, a dla dokumentu
 *    zarejestrowanego jako akt - status prawny na wybrany dzień (ActStatus:
 *    redakcje, akty zmieniające i uchylające). Akt bez PDF po prostu nie ma
 *    tej sekcji; jego status prawny widać w polu „Status” formularza.
 *
 * „Edytuj” i „Przebieg sprawy” obsługuje RegisterRecord.
 */
import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import type { NextPage } from 'next';
import { Icon } from '@iconify/react';
import { RegisterRecord } from '@/components/registers';
import { linkTarget } from '@/components/registers/format';
import { InstanceDocuments } from '@/components/documents';
import { ACT_PROJECT_FIELD, ACTS_REGISTER, REGULATIONS_SECTION } from '@/configs/regulations';
import SectionLayout from '@/layouts/SectionLayout';
import type { ProcessInstanceRecordRead } from '@/types/sections';

/** Dowiązanie aktu do sprawy projektu wdrożenia (link ręczny). */
const ProjectLink: React.FC<{ record: ProcessInstanceRecordRead }> = ({ record }) => {
  const link = linkTarget(record.form_data?.[ACT_PROJECT_FIELD]);

  return (
    <section className="gw-frame p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Icon icon="mdi:briefcase-outline" className="h-4 w-4 text-slate-400" />
        <span className="font-semibold text-slate-700">Projekt wdrożenia</span>
        {link ? (
          link.internal ? (
            <Link href={link.href} className="font-medium text-blue-600 hover:underline">
              {link.label}
            </Link>
          ) : (
            <a
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
            >
              <span className="max-w-[28rem] truncate">{link.label}</span>
              <Icon icon="mdi:open-in-new" className="h-3 w-3 shrink-0" />
            </a>
          )
        ) : (
          <span className="text-slate-500">
            brak dowiązania - wpisz adres albo identyfikator sprawy projektu przy edycji aktu
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[11px] text-slate-400">
        Dowiązanie ręczne. Docelowo wdrożenie aktu uruchomi obieg projektu (projekty/projekt)
        jako podproces.
      </p>
    </section>
  );
};

const ActCardPage: NextPage = () => {
  const router = useRouter();
  const rawId = router.query.id;
  const instanceId = Array.isArray(rawId) ? rawId[0] : rawId;

  return (
    <>
      <Head>
        <title>Karta aktu | Regulacje i wdrożenia</title>
      </Head>

      {!instanceId ? (
        <div className="space-y-3">
          <Link
            href="/regulations/acts"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600"
          >
            <Icon icon="mdi:arrow-left" className="h-4 w-4" />
            {ACTS_REGISTER.title}
          </Link>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Adres karty wymaga identyfikatora sprawy: /regulations/acts/karta?id=...
          </p>
        </div>
      ) : (
        <RegisterRecord
          section={REGULATIONS_SECTION}
          register={ACTS_REGISTER}
          instanceId={instanceId}
          detail={(record) => (
            <div className="space-y-4">
              <ProjectLink record={record} />
              <InstanceDocuments instanceId={record.instance_id} />
            </div>
          )}
        />
      )}
    </>
  );
};

ActCardPage.getLayout = (page: React.ReactElement) => <SectionLayout>{page}</SectionLayout>;

export default ActCardPage;
