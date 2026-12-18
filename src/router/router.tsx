import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router';

import { RootLayout } from '../components/RootLayout/RootLayout';
import { AboutPage } from '../pages/AboutPage/AboutPage';
import { CharacterDetailPage } from '../pages/CharacterDetailPage/CharacterDetailPage';
import { CharactersPage } from '../pages/CharactersPage/CharactersPage';
import { NotFoundPage } from '../pages/NotFoundPage/NotFoundPage';
import { validateCharactersSearch } from './searchParams';

const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFoundPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: (): never => {
    throw redirect({
      to: '/characters',
      search: { page: 1 },
      replace: true,
    });
  },
});

const charactersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/characters',
  component: CharactersPage,
  validateSearch: validateCharactersSearch,
  beforeLoad: ({ location, search }): void => {
    const rawPage = new URLSearchParams(location.searchStr).get('page');

    if (rawPage !== String(search.page)) {
      throw redirect({
        to: location.pathname,
        search,
        replace: true,
      });
    }
  },
});

const characterDetailRoute = createRoute({
  getParentRoute: () => charactersRoute,
  path: '$characterId',
  component: CharacterDetailPage,
});

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  component: AboutPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  charactersRoute.addChildren([characterDetailRoute]),
  aboutRoute,
]);

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    basepath: import.meta.env.BASE_URL,
    ...(history ? { history } : {}),
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
