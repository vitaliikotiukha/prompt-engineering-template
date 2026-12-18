import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { aiApi } from '@/store/api/aiApi';
import { f1Api } from '@/store/api/f1Api';
import { itemsApi } from '@/store/api/itemsApi';
import appReducer from '@/store/slices/appSlice';

export const store = configureStore({
  reducer: {
    app: appReducer,
    [itemsApi.reducerPath]: itemsApi.reducer,
    [f1Api.reducerPath]: f1Api.reducer,
    [aiApi.reducerPath]: aiApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(itemsApi.middleware, f1Api.middleware, aiApi.middleware),
});

setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
