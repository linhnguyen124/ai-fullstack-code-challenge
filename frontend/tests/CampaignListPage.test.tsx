import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CampaignListPage } from "../src/pages/CampaignListPage";
import { renderWithProviders } from "./test-utils";

const useAuthMock = vi.fn();
const useCampaignsMock = vi.fn();

vi.mock("../src/hooks", () => ({
  useAuth: () => useAuthMock(),
  useCampaigns: (...args: unknown[]) => useCampaignsMock(...args)
}));

describe("CampaignListPage", () => {
  afterEach(() => {
    useAuthMock.mockReset();
    useCampaignsMock.mockReset();
  });

  it("updates the server-side filter when a status is selected", async () => {
    useAuthMock.mockReturnValue({
      token: "token-123",
      user: {
        id: "user-1",
        email: "marketer@example.com",
        name: "Marketing Owner"
      },
      isAuthenticated: true
    });

    useCampaignsMock.mockReturnValue({
      data: {
        data: [],
        pagination: {
          page: 1,
          page_size: 3,
          total: 0,
          total_pages: 1
        }
      },
      isLoading: false,
      isError: false
    });

    renderWithProviders(<CampaignListPage />);

    expect(useCampaignsMock).toHaveBeenLastCalledWith("token-123", 1, 3, "all");

    await userEvent.click(screen.getByRole("button", { name: "Scheduled" }));

    expect(useCampaignsMock).toHaveBeenLastCalledWith("token-123", 1, 3, "scheduled");
  });
});
