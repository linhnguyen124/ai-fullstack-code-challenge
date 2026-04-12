import type {
  ApiErrorResponse,
  AuthResponse,
  CampaignDetails,
  CampaignListResponse,
  CampaignStatus,
  CampaignStats,
  CreateCampaignPayload,
  RequestOptions,
  UpdateCampaignPayload
} from "../types";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api";
let unauthorizedHandler: (() => void) | null = null;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function getApiErrorMessage(errorBody: ApiErrorResponse | null) {
  if (!errorBody) {
    return "Something went wrong";
  }

  if (errorBody.issues?.length) {
    return errorBody.issues[0].message;
  }

  return errorBody.message ?? "Something went wrong";
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {})
  };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as ApiErrorResponse | null;

    if (response.status === 401 && options.token) {
      unauthorizedHandler?.();
    }

    throw new ApiError(getApiErrorMessage(errorBody), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  login(email: string, password: string) {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email, password }
    });
  },
  listCampaigns(token: string, page: number, pageSize: number, status?: CampaignStatus | "all") {
    const searchParams = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize)
    });

    if (status && status !== "all") {
      searchParams.set("status", status);
    }

    return request<CampaignListResponse>(`/campaigns?${searchParams.toString()}`, {
      token
    });
  },
  getCampaign(token: string, id: string) {
    return request<CampaignDetails>(`/campaigns/${id}`, { token });
  },
  getCampaignStats(token: string, id: string) {
    return request<CampaignStats>(`/campaigns/${id}/stats`, { token });
  },
  createCampaign(
    token: string,
    payload: CreateCampaignPayload
  ) {
    return request<CampaignDetails>("/campaigns", {
      method: "POST",
      token,
      body: payload
    });
  },
  updateCampaign(token: string, id: string, payload: UpdateCampaignPayload) {
    return request<CampaignDetails>(`/campaigns/${id}`, {
      method: "PATCH",
      token,
      body: payload
    });
  },
  deleteCampaign(token: string, id: string) {
    return request<void>(`/campaigns/${id}`, {
      method: "DELETE",
      token
    });
  },
  scheduleCampaign(token: string, id: string, scheduledAt: string) {
    return request<CampaignDetails>(`/campaigns/${id}/schedule`, {
      method: "POST",
      token,
      body: { scheduled_at: scheduledAt }
    });
  },
  sendCampaign(token: string, id: string) {
    return request<CampaignDetails>(`/campaigns/${id}/send`, {
      method: "POST",
      token
    });
  }
};
