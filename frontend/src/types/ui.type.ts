import type { CSSProperties, ReactNode } from "react";
import type { CampaignRecipient, CampaignStatus } from "./api.type";

export type ErrorBannerProps = {
  message: string;
};

export type ProtectedRouteProps = {
  children: ReactNode;
};

export type RecipientRowProps = {
  recipient: CampaignRecipient;
  style?: CSSProperties;
};

export type StatMeterProps = {
  label: string;
  value: number;
  helper: string;
  tone?: "blue" | "green";
};

export type StatusBadgeProps = {
  status: CampaignStatus;
};

export type LoginLocationState = {
  from?: string;
};

export type CampaignFormErrors = {
  name?: string;
  subject?: string;
  body?: string;
  recipientEmails?: string;
};
