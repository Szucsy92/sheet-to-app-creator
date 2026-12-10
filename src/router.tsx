// ============================================================================
// router.tsx – TanStack útválasztó létrehozása
// ----------------------------------------------------------------------------
// Az útvonalfát (routeTree.gen.ts) és a React Query klienst köti össze.
// ============================================================================
import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
