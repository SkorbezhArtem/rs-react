import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router';
import type { RouterHistory } from '@tanstack/react-router';
import { RootLayout } from '../components/RootLayout/RootLayout';
import { CatalogPage } from '../pages/CatalogPage/CatalogPage';
import { ProductDetailsPage } from '../pages/ProductDetailsPage/ProductDetailsPage';
import { NotFoundPage } from '../pages/NotFoundPage/NotFoundPage';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: CatalogPage,
});

const productDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/products/$productId',
  component: ProductDetailsPage,
});

const routeTree = rootRoute.addChildren([indexRoute, productDetailsRoute]);

export const createAppRouter = (history?: RouterHistory) =>
  createRouter({
    routeTree,
    history,
    basepath: import.meta.env.BASE_URL,
    defaultNotFoundComponent: NotFoundPage,
  });

export const router = createAppRouter();

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
