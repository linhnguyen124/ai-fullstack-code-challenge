import { useQuery } from "@tanstack/react-query";
import { api } from "../lib";
import type { CampaignStatus } from "../types";

export function useCampaigns(
  token: string | null,
  page: number,
  pageSize: number,
  status: CampaignStatus | "all"
) {
  return useQuery({
    queryKey: ["campaigns", token, page, pageSize, status],
    queryFn: () => api.listCampaigns(token!, page, pageSize, status),
    enabled: Boolean(token),
    staleTime: 30_000
  });
}
