import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { PropsWithChildren, ReactElement } from "react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { createAppStore } from "../src/store";
import { setSession } from "../src/store/slices";
import type { AuthState } from "../src/types";

type RenderOptions = {
  authState?: AuthState;
  route?: string;
};

export function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const store = createAppStore();
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false
      },
      mutations: {
        retry: false
      }
    }
  });

  if (options.authState) {
    store.dispatch(setSession(options.authState));
  }

  function Wrapper({ children }: PropsWithChildren) {
    return (
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter initialEntries={[options.route ?? "/"]}>{children}</MemoryRouter>
        </QueryClientProvider>
      </Provider>
    );
  }

  return {
    store,
    queryClient,
    ...render(ui, { wrapper: Wrapper })
  };
}
