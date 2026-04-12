import { useAppSelector } from "../store/hooks";

export function useAuth() {
  const auth = useAppSelector((state) => state.auth);

  return {
    token: auth.token,
    user: auth.user,
    isAuthenticated: Boolean(auth.token)
  };
}
