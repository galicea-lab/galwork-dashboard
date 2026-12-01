// rejestry sekcji (custom_dashboard2.md §4) - generyczne API
// huba: kolumny listy (metadata-fields), lista spraw z wyszukiwaniem,
// filtrami metadanych i sortowaniem (H2) oraz karta obiektu (H4).
import { apiClient } from './client';
import { type PageProcessInstanceRead, type ProcessInstanceFilterParams } from '@galicea-lab/wf-ui';
import type {
  MetadataField,
  ProcessInstanceRecordRead,
  RecordSaveRequest,
  RecordSaveResult,
} from '@/types/sections';

/** Maksymalna strona przy eksporcie zestawienia do CSV. */
export const EXPORT_LIMIT = 1000;

export const registersApi = {
  /** Kolumny listy modelu z tytułem, typem, formatem i enum z formularzy. */
  async metadataFields(processModelKey: string): Promise<MetadataField[]> {
    const response = await apiClient.get<MetadataField[]>(
      `/process-models/${encodeURIComponent(processModelKey)}/metadata-fields`
    );
    return response.data;
  },

  /** Sprawy rejestru: `q`, `sort`, `status` i filtry `m.<klucz>`. */
  async list(params: ProcessInstanceFilterParams): Promise<PageProcessInstanceRead> {
    const response = await apiClient.get<PageProcessInstanceRead>('/process-instances', { params });
    return response.data;
  },

  /** Karta obiektu: formularz kroku karty tylko do odczytu, bieżące dane, edycja. */
  async record(instanceId: string): Promise<ProcessInstanceRecordRead> {
    const response = await apiClient.get<ProcessInstanceRecordRead>(
      `/process-instances/${encodeURIComponent(instanceId)}/record`
    );
    return response.data;
  },

  /**
   * 2026-11-30: zapis karty kartoteki (tryb edycji) - hub wykonuje zadanie kroku
   * edycji wybraną akcją; zapis bez zmian zwraca `unchanged` i niczego nie zmienia.
   */
  async saveRecord(instanceId: string, request: RecordSaveRequest): Promise<RecordSaveResult> {
    const response = await apiClient.post<RecordSaveResult>(
      `/process-instances/${encodeURIComponent(instanceId)}/record`,
      request
    );
    return response.data;
  },
};

export default registersApi;
