// Zadania użytkownika w jednej sprawie - karta obiektu rejestru
// (`RegisterRecord`) pokazuje na niej formularz bieżącego kroku z wyborem
// ścieżki, żeby nie trzeba było przechodzić do skrzynki `/tasks`.
// Hub: `GET /tasks/my?process_instance_id=…` (ten sam zbiór zadań co skrzynka).
import { apiClient } from './client';
import type { MyTaskItem } from '@galicea-lab/wf-ui';

/** 2026-11-30: skutek wykonania zadania - `GET /tasks/{id}/outcome` (galwork-hub). */
export interface TaskOutcome {
  task_id: string;
  task_name: string;
  process_instance_id: string;
  instance_title: string;
  instance_status: string;
  decision?: string | null;
  finished: boolean;
  waiting_system: boolean;
  next_steps: { name: string; assigned: string[] }[];
  started: { title: string; process_model_key: string; instance_id?: string | null }[];
  failed: { process_model_key: string; error: string }[];
  /** Gotowe zdanie do komunikatu, np. „Wybrano: „Do realizacji”. Sprawa przeszła do: …”. */
  summary: string;
}

export const instanceTasksApi = {
  /** Co się stało po wykonaniu zadania: dokąd przeszła sprawa, co uruchomiono. */
  async outcome(taskId: string): Promise<TaskOutcome> {
    const response = await apiClient.get<TaskOutcome>(`/tasks/${encodeURIComponent(taskId)}/outcome`);
    return response.data;
  },

  async listForInstance(instanceId: string, limit = 20): Promise<MyTaskItem[]> {
    const response = await apiClient.get<{ items: MyTaskItem[]; total: number }>('/tasks/my', {
      params: { process_instance_id: instanceId, limit },
    });
    return response.data.items;
  },
};

export default instanceTasksApi;
