import type { ErrorBannerProps } from "../types";

export function ErrorBanner({ message }: ErrorBannerProps) {
  return <div className="error-banner">{message}</div>;
}
