// kontrakt dodania aktu do repozytorium (ekran /regulations/acts/nowy).
export interface ActCreateInput {
  form_data: Record<string, unknown>;
  /** Finalny PDF - opcjonalny; brak = akt bez treści (dokument dogrywa się później). */
  file?: File | null;
  title: string;
  business_key?: string | null;
}

export interface ActCreateResult {
  instance_id: string;
  /** Dokument główny sprawy; `null`, gdy aktu nie wgrano od razu jako PDF. */
  document_id: string | null;
}
