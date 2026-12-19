# Decision log — Character Catalog (Task 2)

## 2026-12-16 — Router choice

- **Did:** Decided on the client-side routing library for the Character Catalog SPA (no implementation code written yet).
- **Options considered:** React Router vs TanStack Router. Criteria: API for nested layouts, path params, and search params; TypeScript typing; learning curve and setup cost; pairing with future course modules (state management & data queries); testability with Vitest + RTL. Reading: `docs/router.md` (_Getting Started_, _API Reference_) and TanStack Router official docs.
- **Decision & justification:** TanStack Router — "I want to understand how to store app state in the URL and work with it in TypeScript. In this task, search and page number must be reflected in the address, so I want to try validating params at the route level and receiving `page` in components already as a number."
- **Concepts explained:** How SPA client-side routing works, nested layouts with `<Outlet />`, path params vs search params, and conceptual differences between React Router and TanStack Router.
- **TODO:** Confirm the API (e.g. Rick & Morty API); decide URL schema for pagination, search, and master-detail; decide route definition style in TanStack Router; decide unit and Playwright E2E testing strategy.

## 2026-12-16 — URL schema (URL as source of truth)

- **Did:** Decided on the URL structure for the paginated list, search filter, and master-detail view (no implementation code written yet).
- **Options considered:** (1) Search params for list state + nested path param for detail (`/characters?page=2&search=rick` and `/characters/42?page=2&search=rick`); (2) Path params for page & detail + search param for search (`/page/2/42?search=rick`); (3) Everything in search params (`/?page=2&search=rick&details=42`). Criteria: compatibility with nested `<Outlet />` + route param requirement, shareable/bookmarkable links, browser back/forward behavior, preserving `page` and `search` when opening/closing details. Reading: `docs/router.md` (_Basic Routing_, _Navigation and Outlet_), TanStack Router docs (_Search Params_, _Path Params_).
- **Decision & justification:** `/characters?page=2&search=rick` for the list and `/characters/42?page=2&search=rick` for the open detail card — "`page` (even `page=1`) and `search` describe the list state and stay preserved when opening and closing the detail card, while the character ID in the path opens a nested route and displays details beside the list via `<Outlet />`."
- **Concepts explained:** URL as single source of truth, separation between list state in search params and nested detail route in path params.
- **TODO:** Confirm API (Rick & Morty API); choose TanStack Router route definition style (code-based vs file-based); sketch component & data-flow plan; decide unit (Vitest/RTL) and E2E (Playwright) testing strategy.

## 2026-12-16 — API choice, code-based routing, and architecture plan

- **Did:** Finalized the data source, TanStack Router route configuration style, and high-level component/data-flow plan before writing implementation code.
- **Options considered:**
  - Data source: Rick & Morty API vs another key-free paginated API.
  - Route definition in TanStack Router: code-based routing (`createRootRoute` / `createRoute`) vs file-based routing (`@tanstack/router-plugin`). Criteria: setup overhead (Vite/linter/generated files), clarity for a 4–5 route tree, and ease of testing with in-memory history in Vitest. Reading: TanStack Router docs (_File-Based Routing_, _Code-Based Routing_).
- **Decision & justification:**
  - **API:** Rick & Morty API — "It fits the catalog task out of the box: name search, pagination, and single-character fetch by ID, with no API key needed so I can focus on syncing list, search, and detail card with the browser URL."
  - **Routing style:** Code-based routing — "There are few routes, and I want to describe them in TypeScript so I can see how the tree is built and why the detail card renders inside the catalog. `createRootRoute` and `createRoute` are enough, and in tests I can reuse the same route tree with an in-memory history."
- **Concepts explained:** Code-based vs file-based route trees in TanStack Router; separating list and detail fetch/loading/error lifecycles.
- **TODO:** Install `@tanstack/react-router`; build Step 1 (root layout, navigation, `/` redirect to `/characters?page=1`, `/about`, and 404); decide unit testing strategy (Vitest/RTL + network mocking) and Playwright E2E scope/structure.

## 2026-12-17 — Router skeleton, layout, About, and 404 pages

- **Did:** Installed `@tanstack/react-router`; implemented `RootLayout` (`<Outlet />` + nav links), `AboutPage`, `NotFoundPage`, `validateCharactersSearch` (`src/router/searchParams.ts`), placeholder `CharactersPage`, code-based route tree with `/` → `/characters?page=1` redirect and `page` URL normalization (`src/router/router.tsx`), and connected `<RouterProvider />` in `src/App.tsx`. Verified `pnpm build`, `pnpm lint`, and `pnpm format`.
- **Options considered:** Implemented the code-based TanStack Router architecture and URL schema decided above.
- **Decision & justification:** Followed the logged TanStack Router + `/characters?page=1` URL schema decisions.
- **Concepts explained:** Why `<Link>` is used instead of `<a>` in SPAs; how `<Outlet />` renders matched child routes inside `RootLayout`; why `replace: true` is used for redirects; why `beforeLoad` enforces `?page=1` in the URL; TypeScript module augmentation (`Register`) for type-safe routes; why `App.test.tsx` needs async queries and `createMemoryHistory` with TanStack Router.
- **TODO:** Decide unit testing strategy (Vitest/RTL + network mocking) and update/add router unit tests; implement Rick & Morty API client, character list + pagination, search, master-detail via nested `<Outlet />`, and Playwright E2E tests.

## 2026-12-17 — Unit testing strategy (Vitest + RTL + MSW)

- **Did:** Decided on the unit/RTL vs E2E testing boundary and network mocking tool; added unit tests for `validateCharactersSearch` (`src/router/searchParams.test.ts`) and routing behavior with `createMemoryHistory` (`src/App.test.tsx`). Verified `pnpm test` (8/8 passed), `pnpm lint`, and `pnpm format`.
- **Options considered:**
  - Network mocking for unit tests: MSW (`msw`) vs built-in Vitest mocks (`vi.spyOn(globalThis, 'fetch')` / `vi.mock`).
  - Unit/RTL vs Playwright E2E split. Criteria: realism of HTTP testing, test speed, setup/maintenance cost, and keeping unit tests free of real network calls. Reading: `docs/README.md` (Vitest, React Testing Library, Playwright links).
- **Decision & justification:**
  - **Network mocking:** MSW — "When API requests appear, I'll use MSW. I already used it in the previous task and can verify requests and responses while the app calls `fetch` as usual."
  - **Unit/RTL vs E2E split:** "In Vitest I'll test `validateCharactersSearch` directly, and with RTL I'll verify the `/` redirect, About page, and 404 (plus list/pagination/detail states later). In Playwright I'll cover browser user journeys: search resetting to page 1, pagination, opening/closing a detail card while preserving search & page, and direct navigation to an unknown URL."
- **Concepts explained:** Why TanStack Router tests need async RTL queries (`findBy*`) and isolated `createMemoryHistory`.
- **TODO:** Build the Rick & Morty API client (`src/api/`) and install/configure MSW for API tests; implement character list + URL-synced pagination, search, master-detail via nested `<Outlet />`; decide Playwright E2E spec structure and write E2E tests.

## 2026-12-17 — Rick & Morty API client and MSW test setup

- **Did:** Implemented the typed Rick & Morty API client (`src/api/rickAndMorty.ts`) with `fetchCharacters` (pagination, name filter, `AbortSignal`, and mapping HTTP 404 to an empty result list) and `fetchCharacterById` (404 → `Character not found`, `AbortSignal`). Installed `msw`, created the shared test server (`src/test/server.ts`), wired MSW lifecycle hooks and a jsdom `window.scrollTo` stub in `vitest.setup.ts`, and wrote 6 MSW-backed API unit tests (`src/api/rickAndMorty.test.ts`). Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, and `pnpm test` (14/14 passed).
- **Options considered:** Followed the previously logged Rick & Morty API and MSW decisions.
- **Decision & justification:** Implemented the API layer cleanly separated from UI/router and mocked HTTP via MSW with strict unhandled-request checks so unit tests never hit the real network.
- **Concepts explained:** Rick & Morty API response shape and its HTTP 404 behavior on empty search results; passing `AbortSignal` into `fetch` for request cancellation; MSW v3 server lifecycle (`beforeAll` / `afterEach` / `afterAll`) and `onUnhandledFrame: 'error'`.
- **TODO:** Implement the character list and URL-synced pagination on `CharactersPage`, then search in URL (resetting page to 1), master-detail via nested `<Outlet />`, styling, and Playwright E2E tests.

## 2026-12-17 — Character list and URL-synced pagination

- **Did:** Implemented the `useCharacters` data-fetching hook (`src/hooks/useCharacters.ts`) with `AbortController` cleanup and derived loading state (avoiding synchronous `setState` in `useEffect`), presentational `CharacterList` (`src/components/CharacterList.tsx`) and `Pagination` (`src/components/Pagination.tsx`) components, and connected them in `CharactersPage` (`src/pages/CharactersPage.tsx`) using TanStack Router `useSearch` and `useNavigate`. Updated `src/App.test.tsx` with MSW handlers and added 4 catalog/pagination tests in `src/pages/CharactersPage.test.tsx`. Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, and `pnpm test` (18/18 passed).
- **Options considered:** Followed the logged URL schema (`/characters?page=N`) and code-based TanStack Router architecture.
- **Decision & justification:** Kept `Pagination` router-agnostic via `onPageChange`, updated `page` through functional `navigate({ search: (prev) => ({ ...prev, page }) })` so existing `search` params stay intact, and derived `isLoading` from the memoized request object (`state?.request !== request`) to satisfy React 19's `set-state-in-effect` rule cleanly.
- **Concepts explained:** Derived loading state vs synchronous `setState` in `useEffect` (React 19 `set-state-in-effect`), `AbortController` request cancellation in effects, semantic `<output>` element for loading status (`jsx-a11y/prefer-tag-over-role`), functional search param updates in TanStack Router.
- **TODO:** Implement search input reflected in URL (resetting `page` to 1), master-detail route (`/characters/$id`) via nested `<Outlet />`, CSS Modules styling, and Playwright E2E tests.

## 2026-12-17 — URL-synced search with page reset

- **Did:** Created the controlled `SearchBar` component (`src/components/SearchBar.tsx`) with submit and `Clear` controls, connected it in `CharactersPage` (`src/pages/CharactersPage.tsx`) using `key={search ?? ''}` to stay synced with URL changes (including back/forward navigation) without `setState` in `useEffect`, and ensured every new search or clear resets `page` to `1` in the URL. Added 2 search/clear tests in `src/pages/CharactersPage.test.tsx`. Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, and `pnpm test` (20/20 passed).
- **Options considered:** Followed the logged `/characters?page=1&search=...` URL schema and Feature 3/5 requirements.
- **Decision & justification:** Submitted searches via form submit (avoiding extra requests on every keystroke), trimmed whitespace, omitted empty `search` from the URL, and synced input state with URL changes via React `key={search ?? ''}`.
- **Concepts explained:** Synchronizing controlled input state with URL changes using React's `key` prop instead of `setState` inside `useEffect`; resetting pagination (`page: 1`) when search filters change.
- **TODO:** Implement the nested master-detail route (`/characters/$characterId`) rendered beside the list via `<Outlet />`, decide Playwright E2E spec structure and write E2E tests, add CSS Modules styling, and verify SPA deployment.

## 2026-12-17 — Master-detail character panel via nested Outlet

- **Did:** Implemented the `useCharacterDetail` hook (`src/hooks/useCharacterDetail.ts`) with `AbortController` cleanup and derived loading state, `CharacterDetailPage` (`src/pages/CharacterDetailPage.tsx`) rendered inside `<aside aria-label="Character details">` with `Close` button, `<output>` loading status, and error state, registered the nested `$characterId` child route under `charactersRoute` in `src/router/router.tsx` (updating `beforeLoad` to redirect to `location.pathname` so direct visits like `/characters/1` preserve the ID while adding `?page=1`), and turned items in `CharacterList` into TanStack Router `<Link>` elements preserving current `page` and `search`. Added 3 master-detail tests in `src/pages/CharacterDetailPage.test.tsx`. Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, and `pnpm coverage` (23/23 tests passed; 97.36% statements, 89.04% branches, 97.43% functions, 97.29% lines).
- **Options considered:** Followed the logged `/characters/$characterId?page=N&search=...` master-detail URL schema.
- **Decision & justification:** Kept the character list mounted while rendering details via `<Outlet />`, preserved `page` and `search` on both opening (`<Link search={search}>`) and closing (`navigate({ to: '/characters', search })`), and preserved `location.pathname` in `charactersRoute.beforeLoad` for direct detail URL visits.
- **Concepts explained:** Nested child routes (`charactersRoute.addChildren([characterDetailRoute])`), reading path params via `useParams` alongside parent search params via `useSearch`, preserving pathname on `beforeLoad` redirects, scoping RTL assertions with `within(panel)`.
- **TODO:** Decide Playwright E2E scope & spec structure (page-object helper vs inline selectors) and write E2E tests in `e2e/`; style the app with CSS Modules; verify SPA fallback and deployment.

## 2026-12-18 — Playwright E2E scope and structure

- **Did:** Decided on the Playwright E2E spec organization and API mocking strategy; replaced `e2e/example.spec.ts` with 5 user-journey specs in `e2e/catalog.spec.ts` covering `/` redirect + pagination, search resetting to page 1 + `Clear`, opening/closing character details while preserving `page` and `search`, navigating to About, and direct visits to a 404 route. Verified `pnpm lint` (0 warnings), `pnpm format`, and `pnpm e2e` against `pnpm build && pnpm preview` (5/5 passed in Chromium).
- **Options considered:**
  - Spec structure: Page Object helper vs inline role/label locators directly in test files.
  - Network in E2E: intercepting Rick & Morty API with `page.route()` vs calling the live external API. Criteria: number of user journeys (4–5), readability and maintenance cost, keeping tests focused on user-visible behavior (`getByRole`, `getByLabel`, `toHaveURL`), and deterministic CI runs. Reading: `docs/README.md` (Playwright docs — _Writing tests_, _Locators_, _Page object models_, _Mock APIs_).
- **Decision & justification:** Inline role/label locators + `page.route()` interception — "I choose inline locators (`getByRole`, `getByLabel`) because there are few scenarios and it's easier to read tests when user actions and assertions are right next to each other. I'll intercept Rick & Morty API requests with `page.route()` so every CI run gets deterministic data for search, pagination, and detail cards."
- **Concepts explained:** Role/label-based locators in Playwright, deterministic E2E testing with `page.route()` (including inline data-URI images and CORS headers), running E2E against the production preview build (`pnpm build && pnpm preview`).
- **TODO:** Style the application with CSS Modules (including side-by-side master-detail layout and responsive design); verify SPA fallback on GitHub Pages deployment.

## 2026-12-18 — Component and page folder structure refactor

- **Did:** Organized all UI components (`CharacterList`, `Pagination`, `RootLayout`, `SearchBar`) and pages (`AboutPage`, `CharacterDetailPage`, `CharactersPage`, `NotFoundPage`) into dedicated folders alongside their tests using `git mv`, and updated relative imports across `src/`. Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, and `pnpm test` (23/23 passed).
- **Options considered:** Flat `src/components/` & `src/pages/` with sibling `.module.css` files vs dedicated per-component/per-page folders. Visual theme selection.
- **Decision & justification:** Dedicated folders per component and page — "To avoid clutter before adding styles, each component and page gets its own folder so its code, CSS Module, and tests live cleanly together." Visual theme: Deferred by student — will pick the theme before writing the CSS Modules.
- **Concepts explained:** Colocating component code, CSS Modules, and tests in per-component folders while keeping cross-component style boundaries strict.
- **TODO:** Choose visual theme and style the app with CSS Modules (including side-by-side master-detail layout); configure/verify SPA fallback for GitHub Pages deployment and run final checks.

## 2026-12-18 — Visual theme and CSS Modules styling

- **Did:** Decided on the Laboratory Notebook / Sketchbook visual theme based on the student's mockup and styled all components and pages using scoped CSS Modules alongside their components (`src/index.css`, `RootLayout`, `SearchBar`, `CharacterList`, `Pagination`, `CharactersPage`, `CharacterDetailPage`, `AboutPage`, `NotFoundPage`). Compressed the custom 404 illustration (`2.52 MB` PNG → `71 KB` WebP) into `src/assets/not-found-portal.webp`, expanded `AboutPage` with key features, GitHub author link, and API link, aligned vertical centering on `About` and `404`, refined the aged paper background, mobile header layout, and 3-column character cards, and verified production build with `--base=/rs-react/routing/` for GitHub Pages SPA fallback (`pages.yml` automatically copies `site/routing/index.html` to `site/404.html`, and `createAppRouter` uses `basepath: import.meta.env.BASE_URL`). Verified `pnpm build`, `pnpm lint` (0 warnings), `pnpm format`, `pnpm test` (23/23 passed), and `pnpm e2e` (5/5 passed).
- **Options considered:** Dark sci-fi theme vs clean light theme vs Laboratory Notebook / Sketchbook theme; desktop master-detail side panel vs centered modal; mobile detail placement (above vs below the list); keeping existing controls vs adding extra status/species filter chips.
- **Decision & justification:** Laboratory Notebook / Sketchbook theme with CSS Modules — student chose a warm graph-paper notebook aesthetic with CSS tape/paperclip accents and a compressed custom WebP illustration on 404 (cropped & converted from 2.52 MB PNG to 71 KB WebP), sticky right-hand detail panel on desktop (full-width list when closed), detail panel ordered above the list on mobile right under search so it's easy to spot with 20 items, four real-stack badges on About (`React 19`, `TypeScript`, `TanStack Router`, `CSS Modules`), and preserving all existing controls and accessible names tested by Vitest and Playwright.
- **Concepts explained:** CSS Modules scoping per component folder, `:has(> aside)` for adaptive master-detail grid columns, `order: -1` for mobile-first detail visibility without changing DOM order, TanStack Router `[data-status="active"]` link styling, WCAG-friendly contrast and `focus-visible` states.
- **TODO:** Configure/verify SPA fallback for GitHub Pages deployment, run full verification (`build`, `lint`, `format`, `coverage`, `e2e`), and open PR into `routing`.

## 2026-12-19 — Portal SVG favicon and final verification

- **Did:** Added a custom portal SVG favicon (`public/favicon.svg`) matching the notebook theme and linked it in `index.html`. Ran the full pre-PR verification suite: `pnpm verify:harness`, `pnpm format`, `pnpm lint` (0 warnings, 0 errors), `pnpm build --base=/rs-react/routing/` (confirmed `/rs-react/routing/favicon.svg` and asset paths), `pnpm coverage` (23/23 tests passed; 95.23% statements, 85.71% branches, 97.77% functions, 95.12% lines), and `pnpm e2e` (5/5 passed against `pnpm build && pnpm preview`).
- **Options considered:** Inline SVG favicon in `public/favicon.svg` rewritten by Vite `base` vs static PNG icon.
- **Decision & justification:** Used a lightweight SVG favicon in `public/favicon.svg` so it stays crisp at all DPIs and automatically resolves under `/rs-react/routing/favicon.svg` on GitHub Pages.
- **Concepts explained:** How Vite rewrites `public/` asset URLs in `index.html` when building with `--base`.
- **TODO:** Push `routing_SkorbezhArtem`, confirm the live GitHub Pages deployment at `https://skorbezhartem.github.io/rs-react/routing/`, and open the Pull Request into `routing`.

## 2026-12-19 — Out-of-range page redirect handling

- **Did:** Handled out-of-range catalog page numbers (e.g. `/characters?page=999`) in `CharactersPage` (`src/pages/CharactersPage/CharactersPage.tsx`) via `useResetOutOfRangePage`: when a list request completes without a network error, returns 0 items, and `page > 1`, the router replaces the URL with `page: 1` while preserving `search` and any open detail `characterId`. Added 2 regression tests in `src/pages/CharactersPage/CharactersPage.test.tsx`.
- **Options considered:** Showing `No characters found.` on out-of-range pages vs redirecting back to `page=1` with `replace: true` while preserving search and selected character ID.
- **Decision & justification:** Redirect to `page=1` with `replace: true` — "I reproduced the issue on `/characters?page=999`: the app showed `No characters found.` even though the catalog exists and only that page number is out of range. Returning to `page=1` while preserving `search` and the open character ID, replacing the invalid history entry so Back doesn't return to it, and keeping `No characters found.` when page 1 is genuinely empty gives much better UX."
- **Concepts explained:** Distinguishing out-of-range pagination (`page > 1` + empty results) from genuinely empty search results (`page === 1` + empty results), and using `replace: true` so browser Back skips invalid URLs.
- **TODO:** Commit and push the out-of-range page fix, and confirm CI passes on PR #2.

## 2026-12-19 — Manual Retry button and lazy-loaded avatars

- **Did:** Added `loading="lazy"` to character card avatars (`src/components/CharacterList/CharacterList.tsx`) to reduce burst requests to the public Rick & Morty API during rapid pagination, added a manual `retry()` trigger to `useCharacters` (`src/hooks/useCharacters.ts`), rendered a styled `Retry` button inside the catalog error alert (`src/pages/CharactersPage/CharactersPage.tsx` and `CharactersPage.module.css`), and added a unit test verifying recovery after a transient 500 error (`src/pages/CharactersPage/CharactersPage.test.tsx`).
- **Options considered:** Automatic retry loop vs manual `Retry` button + `loading="lazy"` on avatar images.
- **Decision & justification:** Manual `Retry` button + lazy-loaded avatars — rapid page flipping can trigger Rick & Morty API rate limits (`429`); automatic retries would worsen throttling, whereas lazy-loading reduces burst traffic and a manual `Retry` button lets the user recover cleanly without reloading the tab.
- **Concepts explained:** Why automatic retry loops backfire on HTTP `429` rate limits, using an incrementing `attempt` counter inside a memoized request object to trigger `useEffect` without violating React 19's `set-state-in-effect` rule, and native `loading="lazy"` on `<img>`.
- **TODO:** Commit and push, confirm CI passes on PR #2, and submit PR #2.

## 2026-12-19 — Keep Characters nav link active across pages and filters

- **Did:** Added `activeOptions={{ includeSearch: false }}` to the `Characters` `<Link>` in `src/components/RootLayout/RootLayout.tsx` so the nav item stays highlighted (`data-status="active"` and `aria-current="page"`) on any catalog page, search query, or open detail route while still navigating to `/characters?page=1` on click. Added an `aria-current="page"` regression assertion on `page=2` in `e2e/catalog.spec.ts`.
- **Options considered:** Default TanStack Router active matching (`includeSearch: true`, matching only `?page=1`) vs path-based active matching (`includeSearch: false`).
- **Decision & justification:** `activeOptions={{ includeSearch: false }}` — the user is still inside the Characters section when paginating, searching, or viewing a character dossier, so active navigation styling should follow the route path rather than resetting on `page=2`.
- **Concepts explained:** How TanStack Router `<Link>` `activeOptions.includeSearch` affects `data-status="active"` and `aria-current="page"` without changing the link's target `search` on click.
- **TODO:** Commit and push, confirm CI passes on PR #2.
