import { configureStore } from "@reduxjs/toolkit";
import { authReducer, toastReducer } from "./slices";

export function createAppStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      toast: toastReducer
    }
  });
}

export const store = createAppStore();

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
