import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib";
import { useAuth } from "../hooks";
import { useAppDispatch } from "../store/hooks";
import { setSession } from "../store/slices";
import type { LoginLocationState } from "../types";

export function LoginPage() {
  const { isAuthenticated } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("marketer@example.com");
  const [password, setPassword] = useState("password123");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: () => api.login(email, password),
    onSuccess: (response) => {
      dispatch(
        setSession({
          token: response.token,
          user: {
            id: response.user.id,
            email: response.user.email,
            name: response.user.name
          }
        })
      );

      const nextPath = (location.state as LoginLocationState | null)?.from ?? "/campaigns";
      navigate(nextPath, { replace: true });
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof ApiError ? error.message : "Login failed. Please try again."
      );
    }
  });

  if (isAuthenticated) {
    return <Navigate to="/campaigns" replace />;
  }

  return (
    <div className="login-page">
      <div className="login-panel">
        <div className="login-copy">
          <p className="eyebrow">AI Full-Stack Challenge</p>
          <h1>Sign in to Campaign Desk</h1>
          <p>
            Use your API account to review campaign health, schedule sends, and keep delivery on
            track.
          </p>
        </div>

        <form
          className="card form-card"
          onSubmit={(event) => {
            event.preventDefault();
            setErrorMessage(null);
            loginMutation.mutate();
          }}
        >
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" />
          </label>

          <label>
            Password
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
            />
          </label>

          {errorMessage ? (
            <p className="login-error-text" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <button className="primary-button" disabled={loginMutation.isPending} type="submit">
            {loginMutation.isPending ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>
    </div>
  );
}
