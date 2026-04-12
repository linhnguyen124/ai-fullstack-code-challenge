import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AppShell, ProtectedRoute, ToastViewport } from "./components";
import { setUnauthorizedHandler } from "./lib";
import { useAppDispatch } from "./store/hooks";
import { clearSession } from "./store/slices";
import { CampaignDetailPage } from "./pages/CampaignDetailPage";
import { CampaignListPage } from "./pages/CampaignListPage";
import { NewCampaignPage } from "./pages/NewCampaignPage";
import { LoginPage } from "./pages/LoginPage";

export function App() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      dispatch(clearSession());
      navigate("/login", {
        replace: true,
        state: { from: location.pathname }
      });
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [dispatch, location.pathname, navigate]);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/campaigns"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<CampaignListPage />} />
          <Route path="new" element={<NewCampaignPage />} />
          <Route path=":id/edit" element={<NewCampaignPage />} />
          <Route path=":id" element={<CampaignDetailPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/campaigns" replace />} />
      </Routes>
      <ToastViewport />
    </>
  );
}
