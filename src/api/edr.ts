// e-Doręczenia: adresy do doręczeń (baza adresów) i potwierdzenia (UPO)
// sprawy. Wysyłkę z kolejki robi cron huba (`scripts/edr.py send`), więc
// dashboard tylko zakłada sprawę, pokazuje stan i dociąga potwierdzenia.
import { apiClient } from './client';

/** Potwierdzenie adresu w Bazie Adresów Elektronicznych (`GET /edr/ade`). */
export interface EdrAdeEntity {
  ade?: string;
  name?: string;
  legalForm?: string;
  city?: string;
  street?: string;
  buildingNumber?: string;
  postalCode?: string;
  [key: string]: unknown;
}

export const edrApi = {
  /** `GET /edr/ade?ade=...` - dane podmiotu o podanym adresie do doręczeń. */
  async findAde(ade: string): Promise<EdrAdeEntity> {
    const response = await apiClient.get<EdrAdeEntity>('/edr/ade', { params: { ade } });
    return response.data;
  },

  /**
   * `POST /edr/process-instances/{id}/refresh-evidences` - dociąga
   * potwierdzenia (UPO) dla jednej sprawy; to samo robi cron
   * `scripts/edr.py evidences`.
   */
  async refreshEvidences(instanceId: string): Promise<number> {
    const response = await apiClient.post<{ fetched: number }>(
      `/edr/process-instances/${instanceId}/refresh-evidences`
    );
    return response.data.fetched;
  },
};

export default edrApi;
