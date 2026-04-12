import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ToastItem, ToastState, ToastTone } from "../../types";

const initialState: ToastState = {
  items: []
};

type AddToastPayload = {
  message: string;
  tone?: ToastTone;
};

const toastSlice = createSlice({
  name: "toast",
  initialState,
  reducers: {
    addToast(state, action: PayloadAction<AddToastPayload>) {
      state.items.push({
        id: crypto.randomUUID(),
        message: action.payload.message,
        tone: action.payload.tone ?? "info"
      });
    },
    removeToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    }
  }
});

export const { addToast, removeToast } = toastSlice.actions;
export const toastReducer = toastSlice.reducer;
