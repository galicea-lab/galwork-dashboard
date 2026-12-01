import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Icon } from '@iconify/react';
import { useAppDispatch, useAppSelector } from '@/store';
import { processInstancesApi, fetchProcessInstance, cancelProcessInstance, suspendProcessInstance, resumeProcessInstance, ProcessInstanceAction, CommentCreate } from '@galicea-lab/wf-ui';
import { documentsApi } from '@/api/documents';
import type { DocumentLinkRole } from '@/types/documents';
import { fetchComments, createComment } from '@/store/comments';
import {
  ProcessInstanceDetail,
  ProcessInstanceActionModal,
  PrintActions,
  InstanceDocuments,
  InstanceDiscussions,
  InstanceActionType,
  LoadingSpinner,
} from '@/components';

export default function ProcessInstanceDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const dispatch = useAppDispatch();

  const { selectedInstance, loading } = useAppSelector(
    (state) => state.processInstances
  );
  const { byInstanceId, loading: commentsLoading } = useAppSelector(
    (state) => state.comments
  );

  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<InstanceActionType>('cancel');
  // 2026-11-27: odświeżenie listy dokumentów po wgraniu pliku z panelu kroku
  const [documentsKey, setDocumentsKey] = useState(0);

  useEffect(() => {
    if (typeof id === 'string') {
      dispatch(fetchProcessInstance(id));
      dispatch(fetchComments(id));
    }
  }, [dispatch, id]);

  if (loading && !selectedInstance) {
    return <LoadingSpinner message="Wczytywanie szczegółów instancji..." />;
  }

  if (!selectedInstance) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-slate-500">Nie znaleziono instancji procesu o podanym ID.</p>
        <Link
          href="/process-instances"
          className="mt-3 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
        >
          <Icon icon="mdi:arrow-left" className="w-4 h-4" />
          Powrót do listy instancji
        </Link>
      </div>
    );
  }

  const comments = (typeof id === 'string' && byInstanceId[id]) || [];

  const handleActionClick = (type: InstanceActionType) => {
    setActionType(type);
    setActionModalOpen(true);
  };

  const handleConfirmAction = async (instanceId: string, action: ProcessInstanceAction) => {
    if (actionType === 'cancel') {
      await dispatch(cancelProcessInstance({ id: instanceId, action })).unwrap();
    } else if (actionType === 'suspend') {
      await dispatch(suspendProcessInstance({ id: instanceId, action })).unwrap();
    } else if (actionType === 'resume') {
      await dispatch(resumeProcessInstance({ id: instanceId, action })).unwrap();
    }
  };

  const handleAddComment = async (data: CommentCreate) => {
    if (typeof id === 'string') {
      await dispatch(createComment({ instanceId: id, data })).unwrap();
    }
  };

  return (
    <>
      <Head>
        <title>{selectedInstance.title} | Instancja procesu | Galwork Dashboard</title>
      </Head>

      <div className="space-y-6">
        <div>
          <Link
            href="/process-instances"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 mb-2 transition-colors"
          >
            <Icon icon="mdi:arrow-left" className="w-4 h-4" />
            Wróć do listy instancji
          </Link>
        </div>

        <ProcessInstanceDetail
          instance={selectedInstance}
          comments={comments}
          commentsLoading={commentsLoading}
          onAddComment={handleAddComment}
          onActionClick={handleActionClick}
          onWakeClick={async () => {
            // 2026-11-13: kroki systemowe (np. status podpisu w Signius)
            await processInstancesApi.wakeProcessInstance(selectedInstance.id);
            dispatch(fetchProcessInstance(selectedInstance.id));
          }}
          onUploadInputDocument={async (file, document) => {
            // 2026-11-27: plik, na który czeka krok - hub od razu wykonuje krok
            await documentsApi.upload(selectedInstance.id, {
              file,
              role: document.document_id ? undefined : ((document.role || 'main') as DocumentLinkRole),
              documentId: document.document_id ?? undefined,
            });
            setDocumentsKey((key) => key + 1);
            dispatch(fetchProcessInstance(selectedInstance.id));
          }}
          onSupplyInput={async (data) => {
            // 2026-11-27: dane dla kroku czekającego na użytkownika - krok wykonuje się od razu
            await processInstancesApi.supplyProcessInstanceInput(
              selectedInstance.id,
              data,
              selectedInstance.lock_version
            );
            dispatch(fetchProcessInstance(selectedInstance.id));
          }}
        />

        {/*2026-11-17: dokumenty sprawy - wgranie pliku / nowej wersji, historia, sha256.
            Krok czekający na dokument (np. rejestracja w repozytorium regulacji)
            sprawdzany od razu po wgraniu. */}
        <InstanceDocuments
          key={documentsKey}
          instanceId={selectedInstance.id}
          onUploaded={async () => {
            // 2026-11-27: krok czekający na dokument (input_request) wykonuje hub sam
            if (selectedInstance.next_wakeup_at) {
              await processInstancesApi.wakeProcessInstance(selectedInstance.id);
            }
            dispatch(fetchProcessInstance(selectedInstance.id));
          }}
        />

        {/* 2026-11-17: dyskusje o sprawie w komunikatorze (link) */}
        <InstanceDiscussions instanceId={selectedInstance.id} />

        {/* 2026-11-16: wydruki PDF sprawy (szablony obiegu i wydruk standardowy) */}
        <PrintActions instanceId={selectedInstance.id} />

        {/* Action Modal (Cancel / Suspend / Resume) */}
        <ProcessInstanceActionModal
          isOpen={actionModalOpen}
          onClose={() => setActionModalOpen(false)}
          instance={selectedInstance}
          actionType={actionType}
          onConfirm={handleConfirmAction}
        />
      </div>
    </>
  );
}
