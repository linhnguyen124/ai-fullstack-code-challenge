import { useState } from "react";
import { Link } from "react-router-dom";
import { ErrorBanner, LoadingCard, StatusBadge } from "../components";
import { useAuth, useCampaigns } from "../hooks";
import { formatDateTime } from "../lib";
import type { CampaignStatus } from "../types";

const PAGE_SIZE = 3;
const STATUS_FILTERS: Array<{ label: string; value: CampaignStatus | "all" }> = [
  { label: "All", value: "all" },
  { label: "Draft", value: "draft" },
  { label: "Scheduled", value: "scheduled" },
  { label: "Sent", value: "sent" }
];

export function CampaignListPage() {
  const { token } = useAuth();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | "all">("all");
  const campaignsQuery = useCampaigns(token, page, PAGE_SIZE, statusFilter);

  const campaigns = campaignsQuery.data?.data ?? [];
  const pagination = campaignsQuery.data?.pagination;
  const totalPages = pagination?.total_pages ?? 1;
  const totalItems = pagination?.total ?? 0;
  const startItem = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(page * PAGE_SIZE, totalItems);
  const paginationWindowStart = Math.max(1, Math.min(page - 2, totalPages - 4));
  const paginationWindowEnd = Math.min(totalPages, paginationWindowStart + 4);
  const visiblePageNumbers = Array.from(
    { length: paginationWindowEnd - paginationWindowStart + 1 },
    (_, index) => paginationWindowStart + index
  );

  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <p className="eyebrow">Campaign Overview</p>
          <h2>All campaigns</h2>
        </div>
        <Link className="primary-button list-header-action" to="/campaigns/new">
          New campaign
        </Link>
      </div>

      <div className="filter-bar" aria-label="Campaign status filter">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            aria-pressed={statusFilter === filter.value}
            className={statusFilter === filter.value ? "filter-chip active" : "filter-chip"}
            onClick={() => {
              setStatusFilter(filter.value);
              setPage(1);
            }}
            type="button"
          >
            {filter.label}
          </button>
        ))}
      </div>

      {campaignsQuery.isLoading ? (
        <div className="campaign-row-list">
          <LoadingCard />
          <LoadingCard />
        </div>
      ) : null}

      {campaignsQuery.isError ? (
        <ErrorBanner message="Could not load campaigns. Please refresh and try again." />
      ) : null}

      {!campaignsQuery.isLoading && !campaignsQuery.isError ? (
        <>
          <div className="campaign-row-list">
            {campaigns.map((campaign) => (
              <Link key={campaign.id} className="card campaign-row-card" to={`/campaigns/${campaign.id}`}>
                <div className="campaign-row-primary">
                  <StatusBadge status={campaign.status} />
                </div>
                <div className="campaign-row-content">
                  <h3>{campaign.name}</h3>
                  <p className="subject-line">{campaign.subject}</p>
                  <p className="body-preview">{campaign.body}</p>
                </div>
                <div className="campaign-row-secondary">
                  {campaign.scheduled_at ? (
                    <span className="timestamp">{`Scheduled ${formatDateTime(campaign.scheduled_at)}`}</span>
                  ) : (
                    <span className="timestamp">Unscheduled</span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {campaigns.length === 0 ? <div className="card empty-state">No campaigns yet.</div> : null}

          {totalItems > 0 ? (
            <div className="pagination-bar">
              <div className="list-meta">
                <span>
                  Showing {startItem}-{endItem} of {totalItems} campaigns
                </span>
                {statusFilter !== "all" ? <span>{`Filtered by ${statusFilter}`}</span> : null}
              </div>

              <nav className="pagination" aria-label="Campaign pagination">
                <button
                  className="pagination-arrow"
                  disabled={page === 1}
                  onClick={() => setPage((current) => current - 1)}
                  type="button"
                >
                  Prev
                </button>
                <div className="pagination-numbers">
                  {visiblePageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      aria-current={pageNumber === page ? "page" : undefined}
                      className={pageNumber === page ? "pagination-number active" : "pagination-number"}
                      onClick={() => setPage(pageNumber)}
                      type="button"
                    >
                      {pageNumber}
                    </button>
                  ))}
                </div>
                <button
                  className="pagination-arrow"
                  disabled={page === totalPages}
                  onClick={() => setPage((current) => current + 1)}
                  type="button"
                >
                  Next
                </button>
              </nav>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
