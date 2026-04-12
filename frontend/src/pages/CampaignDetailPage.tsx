import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ErrorBanner,
  LoadingCard,
  RecipientRow,
  StatMeter,
  StatusBadge
} from "../components";
import { useAuth } from "../hooks";
import { api, ApiError, formatDateTime } from "../lib";
import { useAppDispatch } from "../store/hooks";
import { addToast } from "../store/slices";

const RECIPIENT_ROW_HEIGHT = 57;
const RECIPIENT_LIST_MAX_HEIGHT = 420;
const RECIPIENT_OVERSCAN = 8;

export function CampaignDetailPage() {
  const { id = "" } = useParams();
  const { token } = useAuth();
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [scrollTop, setScrollTop] = useState(0);
  const [useVirtualizedRecipients, setUseVirtualizedRecipients] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth > 720
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const mediaQuery = window.matchMedia("(max-width: 720px)");
    const updateVirtualizationMode = (event?: MediaQueryList | MediaQueryListEvent) => {
      const matches = "matches" in (event ?? mediaQuery) ? (event ?? mediaQuery).matches : false;
      setUseVirtualizedRecipients(!matches);
    };

    updateVirtualizationMode(mediaQuery);

    const listener = (event: MediaQueryListEvent) => updateVirtualizationMode(event);
    mediaQuery.addEventListener("change", listener);

    return () => {
      mediaQuery.removeEventListener("change", listener);
    };
  }, []);

  const campaignQuery = useQuery({
    queryKey: ["campaign", id, token],
    queryFn: () => api.getCampaign(token!, id),
    enabled: Boolean(token && id),
    staleTime: 30_000
  });

  const campaignData = campaignQuery.data;
  const recipients = campaignData?.recipients ?? [];
  const totalRows = recipients.length;
  const visibleRowCount = Math.ceil(RECIPIENT_LIST_MAX_HEIGHT / RECIPIENT_ROW_HEIGHT);
  const startIndex = Math.max(
    0,
    Math.floor(scrollTop / RECIPIENT_ROW_HEIGHT) - RECIPIENT_OVERSCAN
  );
  const endIndex = Math.min(
    totalRows,
    startIndex + visibleRowCount + RECIPIENT_OVERSCAN * 2
  );
  const visibleRecipients = useMemo(
    () => recipients.slice(startIndex, endIndex),
    [endIndex, recipients, startIndex]
  );
  const totalHeight = totalRows * RECIPIENT_ROW_HEIGHT;
  const listHeight = Math.min(
    RECIPIENT_LIST_MAX_HEIGHT,
    totalHeight || RECIPIENT_LIST_MAX_HEIGHT
  );

  const invalidateCampaign = async () => {
    await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    await queryClient.invalidateQueries({ queryKey: ["campaign", id, token] });
    await queryClient.invalidateQueries({ queryKey: ["stats", id, token] });
  };

  const scheduleMutation = useMutation({
    mutationFn: () => api.scheduleCampaign(token!, id, new Date(Date.now() + 60 * 60 * 1000).toISOString()),
    onSuccess: async () => {
      dispatch(addToast({ message: "Campaign scheduled", tone: "success" }));
      await invalidateCampaign();
    },
    onError: (error) => {
      dispatch(
        addToast({
          message: error instanceof ApiError ? error.message : "Could not schedule campaign.",
          tone: "error"
        })
      );
    }
  });

  const sendMutation = useMutation({
    mutationFn: () => api.sendCampaign(token!, id),
    onSuccess: async () => {
      dispatch(addToast({ message: "Campaign sent", tone: "success" }));
      await invalidateCampaign();
    },
    onError: (error) => {
      dispatch(
        addToast({
          message: error instanceof ApiError ? error.message : "Could not send campaign.",
          tone: "error"
        })
      );
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteCampaign(token!, id),
    onSuccess: async () => {
      dispatch(addToast({ message: "Draft deleted", tone: "success" }));
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      navigate("/campaigns");
    },
    onError: (error) => {
      dispatch(
        addToast({
          message: error instanceof ApiError ? error.message : "Could not delete campaign.",
          tone: "error"
        })
      );
    }
  });

  if (campaignQuery.isLoading) {
    return (
      <section className="page-section">
        <LoadingCard />
      </section>
    );
  }

  if (campaignQuery.isError || !campaignData) {
    return (
      <section className="page-section">
        <ErrorBanner message="Campaign details could not be loaded." />
      </section>
    );
  }

  const campaign = campaignData;

  return (
    <section className="page-section">
      <div className="detail-hero card">
        <div className="card-row">
          <div className="detail-title-meta">
            <StatusBadge status={campaign.status} />
            <span className="schedule-meta">
              {campaign.scheduled_at
                ? `Scheduled ${formatDateTime(campaign.scheduled_at)}`
                : "Unscheduled"}
            </span>
          </div>
          <div className="detail-meta-actions">
            {campaign.status === "draft" ? (
              <Link
                aria-label="Edit Campaign"
                className="compact-edit-button"
                to={`/campaigns/${campaign.id}/edit`}
                title="Edit Campaign"
              >
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <path
                    d="M4 20h4l10-10-4-4L4 16v4Z"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                  <path
                    d="m12 6 4 4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
                <span>Edit</span>
              </Link>
            ) : null}
          </div>
        </div>
        <h2>{campaign.name}</h2>
        <p className="subject-line">{campaign.subject}</p>
        <p className="body-preview full">{campaign.body}</p>

        <div className="action-row">
          <div className="action-group">
            {campaign.status === "draft" ? (
              <>
                <button
                  className="primary-button"
                  disabled={scheduleMutation.isPending}
                  onClick={() => scheduleMutation.mutate()}
                >
                  {scheduleMutation.isPending ? "Scheduling..." : "Schedule"}
                </button>
                <button
                  className="secondary-button"
                  disabled={sendMutation.isPending}
                  onClick={() => sendMutation.mutate()}
                >
                  {sendMutation.isPending ? "Sending..." : "Send now"}
                </button>
                <button
                  className="danger-button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate()}
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </button>
              </>
            ) : null}

            {campaign.status === "scheduled" ? (
              <button
                className="primary-button"
                disabled={sendMutation.isPending}
                onClick={() => sendMutation.mutate()}
              >
                {sendMutation.isPending ? "Sending..." : "Send now"}
              </button>
            ) : null}
          </div>

          <Link className="back-link-button" to="/campaigns">
            Back to campaigns
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatMeter
          label="Open rate"
          value={campaign.stats.open_rate}
          helper={`${campaign.stats.opened} opened out of ${campaign.stats.sent} sent`}
          tone="green"
        />
        <StatMeter
          label="Send rate"
          value={campaign.stats.send_rate}
          helper={`${campaign.stats.sent} sent out of ${campaign.stats.total} total recipients`}
        />
        <div className="stat-summary card">
          <h3>Delivery summary</h3>
          <div className="summary-row">
            <span>Total</span>
            <strong>{campaign.stats.total}</strong>
          </div>
          <div className="summary-row">
            <span>Sent</span>
            <strong>{campaign.stats.sent}</strong>
          </div>
          <div className="summary-row">
            <span>Failed</span>
            <strong>{campaign.stats.failed}</strong>
          </div>
          <div className="summary-row">
            <span>Opened</span>
            <strong>{campaign.stats.opened}</strong>
          </div>
        </div>
      </div>

      <div className="card recipients-card">
        <div className="section-header compact">
          <div>
            <p className="eyebrow">Recipients</p>
            <h3>Audience list</h3>
          </div>
        </div>

        <div className="recipient-table">
          <div className="recipient-table-head">
            <span>Name</span>
            <span>Email</span>
            <span>Status</span>
            <span>Opened</span>
          </div>
          {useVirtualizedRecipients ? (
            <div
              className="recipient-virtual-list"
              onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
              style={{ height: `${listHeight}px` }}
            >
              <div className="recipient-virtual-inner" style={{ height: `${totalHeight}px` }}>
                {visibleRecipients.map((recipient, index) => (
                  <RecipientRow
                    key={recipient.email}
                    recipient={recipient}
                    style={{
                      top: `${(startIndex + index) * RECIPIENT_ROW_HEIGHT}px`,
                      height: `${RECIPIENT_ROW_HEIGHT}px`
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="recipient-mobile-list">
              {recipients.map((recipient) => (
                <RecipientRow key={recipient.email} recipient={recipient} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
