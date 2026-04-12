import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { removeToast } from "../store/slices";

const TOAST_DURATION_MS = 3200;

const TOAST_META = {
  success: {
    icon: "\u2713"
  },
  error: {
    icon: "!"
  },
  info: {
    icon: "i"
  }
} as const;

export function ToastViewport() {
  const dispatch = useAppDispatch();
  const items = useAppSelector((state) => state.toast.items);

  useEffect(() => {
    if (!items.length) {
      return;
    }

    const timers = items.map((item) =>
      window.setTimeout(() => {
        dispatch(removeToast(item.id));
      }, TOAST_DURATION_MS)
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [dispatch, items]);

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="true">
      {items.map((item) => (
        <div
          key={item.id}
          className={`toast toast-${item.tone}`}
          role={item.tone === "error" ? "alert" : "status"}
        >
          <span aria-hidden="true" className={`toast-icon toast-icon-${item.tone}`}>
            {TOAST_META[item.tone].icon}
          </span>

          <div className="toast-content">
            <span className="toast-message">{item.message}</span>
          </div>

          {item.tone === "error" ? (
            <button
              aria-label="Dismiss notification"
              className="toast-close"
              onClick={() => dispatch(removeToast(item.id))}
              type="button"
            >
              <span aria-hidden="true">x</span>
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
