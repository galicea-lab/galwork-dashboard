import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';

import { configureWfUi, wfReducers } from '@galicea-lab/wf-ui';
import { apiClient } from '@/api/client';

// 2026-11-28: UI obiegów (zadania, instancje, modele) z @galicea-lab/wf-ui -
// pakiet wysyła żądania klientem aplikacji (adres huba, token).
configureWfUi({ apiClient });

// ** Slices
import comments from './comments';
import notifications from './notifications';
import events from './events';
import calendar from './calendar';

export const store = configureStore({
  reducer: {
    ...wfReducers,
    comments,
    notifications,
    events,
    calendar,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;

// Use throughout app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;
