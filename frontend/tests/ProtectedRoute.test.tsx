import { screen } from "@testing-library/react";
import { Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ProtectedRoute } from "../src/components/ProtectedRoute";
import { renderWithProviders } from "./test-utils";

describe("ProtectedRoute", () => {
  it("redirects unauthenticated users to login", () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/campaigns"
          element={
            <ProtectedRoute>
              <div>Protected content</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login screen</div>} />
      </Routes>,
      {
        route: "/campaigns"
      }
    );

    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });

  it("renders children for authenticated users", () => {
    renderWithProviders(
      <Routes>
        <Route
          path="/campaigns"
          element={
            <ProtectedRoute>
              <div>Protected content</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      {
        route: "/campaigns",
        authState: {
          token: "token-123",
          user: {
            id: "user-1",
            email: "marketer@example.com",
            name: "Marketing Owner"
          }
        }
      }
    );

    expect(screen.getByText("Protected content")).toBeInTheDocument();
  });
});
