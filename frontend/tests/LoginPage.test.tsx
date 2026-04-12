import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, afterEach } from "vitest";
import { Route, Routes } from "react-router-dom";
import { ApiError, api } from "../src/lib";
import { LoginPage } from "../src/pages/LoginPage";
import { renderWithProviders } from "./test-utils";

vi.mock("../src/lib", async () => {
  const actual = await vi.importActual<typeof import("../src/lib")>("../src/lib");

  return {
    ...actual,
    api: {
      ...actual.api,
      login: vi.fn()
    }
  };
});

describe("LoginPage", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("shows the API error message when login fails", async () => {
    vi.mocked(api.login).mockRejectedValue(new ApiError("Invalid email or password", 401));

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      {
        route: "/login"
      }
    );

    await userEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password");
    });
  });
});
