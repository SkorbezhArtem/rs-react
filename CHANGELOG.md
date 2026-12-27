# Decision log — Mini-shop (Task 3)

## 2026-12-23 — State library choice (Zustand)

- **Did:** Chose the global state management library before installing packages or writing store code.
- **Options considered:** Redux Toolkit vs Zustand (criteria: structure vs boilerplate, selective subscriptions, immutability model, DevTools/middleware, testing/resetting, and pairing with Task 4; reading: `docs/state-management.md`).
- **Decision & justification:** Zustand — just starting to learn global state management and want to grasp the core principles first without heavy boilerplate or complex setup; its capabilities are enough for a small shop, and it pairs well with exploring TanStack Query in Task 4 after already learning TanStack Router in Task 2.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Install `zustand` once the remaining initial architecture decisions are logged.

## 2026-12-23 — Product data source (FakeStore API)

- **Did:** Chose the product catalog data source for the Mini-shop.
- **Options considered:** FakeStore API (`https://fakestoreapi.com/products`) vs local `products.json` (criteria: async loading/error practice, reliability/availability, unit & E2E mocking, data control; reading: `docs/TASK.md`).
- **Decision & justification:** FakeStore API — want a more realistic online store with real catalog items, images, prices, and categories; already practiced external APIs, loading/error states, and MSW mocks in previous tasks and want to reinforce that alongside Zustand, handling network errors and using mocks in tests to mitigate external API risks.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Define the product TypeScript types and API fetch layer after deciding on routing and store shape.

## 2026-12-23 — Routing choice (TanStack Router)

- **Did:** Chose the client-side routing solution for navigation across the Mini-shop.
- **Options considered:** React Router vs TanStack Router vs no router (criteria: what "persists across navigation" in Feature 4/9 requires, setup cost vs prior experience from Task 2, stack consistency; reading: `docs/router.md`, `docs/TASK.md`).
- **Decision & justification:** TanStack Router — already used it in Task 2 and want to reinforce that knowledge instead of learning another router while the main focus is Zustand and React Context; real URLs enable proper store navigation and verifying cart persistence across page transitions in E2E tests.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Install `@tanstack/react-router` and define routes (e.g., catalog, product/cart/about pages) once store and context decisions are complete.

## 2026-12-23 — Store shape, slices, and selectors (Zustand)

- **Did:** Defined the Zustand store architecture, cart item shape, derived state approach, and selector strategy.
- **Options considered:**
  - Products vs cart placement: two slices/stores (`products` + `cart`) vs `cart`-only store with local product fetching.
  - Cart item shape: `{ productId, quantity }` reference vs storing product snapshot fields (`id`, `title`, `price`, `image`, `quantity`).
  - Totals: derived via selectors vs stored and updated on every action.
  - Criteria: single source of truth, reload/rehydration before catalog fetch, selective subscriptions/partial updates, store isolation; reading: `docs/state-management.md` (Zustand Path).
- **Decision & justification:**
  - Two independent Zustand stores (`productsStore` and `cartStore`) — separates responsibility between API product fetching and cart management, allows independent testing, and lets `localStorage` persistence be attached only to the cart.
  - Cart item stores `id`, `title`, `price`, `image`, and `quantity` — allows restoring and rendering the cart after a page reload independently of catalog loading.
  - Derive `totalCount` and `totalPrice` via selectors from cart items — avoids duplicating data and prevents state desynchronization, while components subscribe only to the exact slices they need to avoid unnecessary re-renders.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Define exact TypeScript interfaces, actions, and selectors when implementing `productsStore` and `cartStore`.

## 2026-12-23 — Context vs store (theme vs cart)

- **Did:** Decided how to split theme and cart state between React Context and Zustand, how theme is applied to the DOM, and where the written rationale will live.
- **Options considered:** Theme in Context + cart in Zustand vs everything in Context vs everything in Zustand (criteria: update frequency, consumer scope, selective subscriptions vs all-consumer re-renders in Context; reading: `docs/context-api.md`, `docs/TASK.md`).
- **Decision & justification:** Store theme in React Context and cart in Zustand — theme is a global UI setting that changes rarely and affects styling across the whole app, whereas cart changes more frequently and benefits from Zustand's selective subscriptions so components only read what they need and avoid unnecessary re-renders. Theme will be applied via a `data-theme` attribute on `<html>` inside `useEffect` with CSS variables and persisted in `localStorage`. The architectural decision lives in `CHANGELOG.md`, and a concise Context-vs-store rationale summary will also be added to `README.md` for cross-check convenience.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Implement `ThemeContext` / `ThemeProvider` and add the concise Context-vs-store rationale section to `README.md`.

## 2026-12-24 — Cart persistence approach (Zustand persist middleware)

- **Did:** Chose how to persist `cartStore` state to `localStorage` across page reloads.
- **Options considered:** Zustand built-in `persist` middleware vs manual store subscription (`subscribe`) or custom hook (criteria: where sync logic lives, rehydration and corrupted/stale data handling, partial serialization, testability/resetting; reading: `docs/state-management.md` — Zustand Path).
- **Decision & justification:** Zustand built-in `persist` middleware — already provides state saving and rehydration out of the box, avoiding custom `localStorage` sync boilerplate. Will use `partialize` to persist only cart `items` (excluding actions, temporary UI state, and derived values), handle corrupted/stale `localStorage` data safely, and isolate/reset both store state and `localStorage` between tests.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Configure `persist` with `partialize` and safe storage/rehydration handling when implementing `cartStore`.

## 2026-12-24 — Unit and component testing strategy (Vitest + RTL + MSW)

- **Did:** Defined the unit/component testing split and API mocking approach for Vitest and React Testing Library.
- **Options considered:** MSW (Mock Service Worker) vs built-in Vitest mocks (`vi.spyOn(globalThis, 'fetch')` / `vi.mock`) for API mocking; store-level vs component-level test boundaries (criteria: network-layer realism vs setup simplicity, store isolation, ThemeContext verification, behavior-focused RTL tests, coverage thresholds; reading: `docs/README.md` — Vitest/RTL links, `docs/state-management.md` — Zustand Testing).
- **Decision & justification:**
  - Use MSW for mocking FakeStore API — already used it in previous tasks and want to reinforce that experience; tests real network requests without stubbing `fetch` directly and lets handlers be reused across tests.
  - Test `cartStore` and `productsStore` in isolation (actions, selectors, state transitions, product fetching, API errors, persistence).
  - Test components with RTL focusing on user-visible behavior (catalog & cart rendering, button interactions, quantity updates, totals, loading/error states) rather than internal implementation details.
  - Test `ThemeContext` for theme toggling, `data-theme` attribute updates, and `localStorage` save/restore.
  - Co-locate tests next to their modules/components, isolate/reset state between tests, and meet all configured coverage thresholds.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Install `msw` as a devDependency and configure the MSW test server in `vitest.setup.ts` when setting up the test layer.

## 2026-12-24 — E2E scope and structure (Playwright)

- **Did:** Defined the Playwright E2E test journeys, locator style, network handling, test isolation, and `e2e/` folder structure.
- **Options considered:**
  - Spec organization: Page Object / helper class vs inline role-based locators (`getByRole`, `getByLabel`, `getByText`).
  - Network handling: stubbing FakeStore API with `page.route` vs hitting the real FakeStore API.
  - Criteria: key user journeys, `localStorage` isolation between tests, readability vs duplication, CI determinism; reading: `docs/README.md` (Playwright & Mock APIs), `docs/TASK.md` (Feature 9).
- **Decision & justification:**
  - Use inline locators (`getByRole`, `getByLabel`, `getByText`) — with a small number of scenarios there is no need for a full Page Object upfront; repeated actions can be extracted into small helper functions if needed.
  - Stub FakeStore API via `page.route` with fixture data — keeps tests deterministic and independent of external API availability.
  - Cover adding/removing items, changing quantities, totals accuracy, cart persistence across navigation and reloads, and theme toggling/persistence.
  - Run each test in an isolated browser context with clean initial state against the production build, organized by feature (`e2e/fixtures/products.ts`, `cart.spec.ts`, `theme.spec.ts`, `navigation.spec.ts`).
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Replace `e2e/example.spec.ts` with the planned specs once the app features are built.

## 2026-12-24 — App layout, route structure, and cart quantity edge-case rules

- **Did:** Finalized the route layout, cart drawer placement, local-vs-global UI state boundary, and minimum cart quantity behavior before starting store implementation.
- **Options considered:**
  - Separate `/cart` route vs `CartDrawer` mounted in `RootLayout` across all routes.
  - Drawer open/closed state in Zustand vs local React UI state.
  - Decrementing quantity from `1` to `0` auto-removing the item vs clamping minimum quantity at `1` with an explicit remove action.
- **Decision & justification:**
  - Use code-based TanStack Router with `/`, `/products/$productId`, and a 404 route; skip a separate `/cart` route and render `CartDrawer` inside `RootLayout` so cart functionality is available everywhere without duplication.
  - Keep ephemeral UI state (such as `CartDrawer` open/closed) in local React state rather than Zustand.
  - Keep minimum item quantity at `1` with the decrement button disabled at `1` and a separate remove button to prevent accidental deletion; ignore invalid quantities (`<= 0`, non-integer, `NaN`, `Infinity`) and non-existent item updates without mutating state.
- **Concepts explained:** Zustand `persist` handling of syntactically invalid JSON (`onRehydrateStorage`) vs structurally invalid persisted state (`merge` with type guards), `Number.isInteger` validation, and reference preservation on no-op/partial updates.
- **Skills used:** /log-decision
- **TODO:** Implement `src/types/product.ts`, `src/types/cart.ts`, and `src/stores/cartStore.ts`, then run `/state-review`.

## 2026-12-25 — Product/cart types, cartStore with persistence, and unit tests

- **Did:** Created `src/types/product.ts`, `src/types/cart.ts`, and `src/stores/cartStore.ts` (Zustand store with immutable actions, derived selectors, and `persist` middleware with `partialize`, `merge`, and `onRehydrateStorage`), plus unit test suites `src/stores/cartStore.test.ts` and `src/stores/cartStore.persistence.test.ts` (31 tests, 100% statements/lines coverage on `cartStore.ts`).
- **Options considered:**
  - Rounding total price inside `selectCartTotalPrice` vs keeping raw numeric sum and formatting at display time.
  - Exporting `initialCartState` vs resetting via Zustand's `getInitialState()` in tests.
  - Keeping persisted duplicate IDs / extra properties vs deduplicating with a `Set` and explicitly projecting `CartItem` fields during `merge`.
  - Keeping all store tests in one file vs splitting actions/edge cases and persistence tests across two files.
- **Decision & justification:**
  - Keep `selectCartTotalPrice` unrounded and format prices via `Intl.NumberFormat` in the UI (using `toBeCloseTo` in tests).
  - Use `useCartStore.getInitialState()` to reset store state between tests and export `CART_STORAGE_KEY` for storage isolation.
  - Deduplicate persisted items by `id` using a `Set` (keeping the first valid entry) and construct clean `CartItem` objects to strip unexpected properties; keep `SyntaxError`-scoped cleanup in `onRehydrateStorage` and verify it in unit tests.
  - Split tests into `cartStore.test.ts` and `cartStore.persistence.test.ts` with compact `describe` blocks to stay readable and Oxlint-clean.
- **Concepts explained:** `import type` (`verbatimModuleSyntax`), `Pick` utility type, curried `create<T>()(persist(...))` in Zustand v5, shallow merge in `set`, `Object.is` selective subscriptions, `unknown` narrowing with type guards in `merge`, and `onRehydrateStorage` for `SyntaxError` handling.
- **Skills used:** /review, /state-review, /test-ideas, /log-decision
- **TODO:** Move to Stage 3 — FakeStore API client, `productsStore`, MSW test server setup, and unit tests.

## 2026-12-25 — Products loading model and single-product fetching strategy

- **Did:** Decided how `productsStore` models loading/error states and fetches single product details before implementing the API client and store.
- **Options considered:**
  - Loading state model: explicit union status (`'idle' | 'loading' | 'success' | 'error'`) vs boolean `isLoading` flag (+ optional `hasLoaded`).
  - Single-product fetching (`/products/$productId`): check already-loaded catalog items first and fall back to `GET /products/:id` vs always requesting `GET /products/:id`; shared vs separate loading/error state for catalog and product details.
- **Decision & justification:**
  - Use an explicit union status (`'idle' | 'loading' | 'success' | 'error'`) — describes loading phases more clearly and avoids extra boolean flags.
  - Separate loading and error states for the catalog and the product details page so requesting a single product does not overwrite catalog state.
  - On product details, look up the product in already-loaded `productsStore` items first and only call `GET /products/:id` on a cache miss — avoids redundant requests while keeping direct URL navigation working. Handle missing products, network/HTTP errors, empty response bodies, and invalid response shapes in the API layer.
- **Concepts explained:** FakeStore API edge case (returning `200 OK` with an empty body or `null` for non-existent product IDs).
- **Skills used:** /log-decision
- **TODO:** Implement `src/api/productsApi.ts`, then `src/stores/productsStore.ts`, MSW setup, and unit tests.

## 2026-12-26 — FakeStore API client, productsStore, MSW setup, and unit tests

- **Did:** Implemented `src/api/productsApi.ts` (`fetchProducts`, `fetchProductById` with runtime type guards and invalid-ID/empty-body handling) and `src/stores/productsStore.ts` (independent Zustand store with separate catalog/detail states, cache-first lookup, and request-ID race-condition guard), configured MSW in `src/test/` + `vitest.setup.ts`, and added unit test suites `productsApi.test.ts`, `productsStore.test.ts`, and `productsStore.race.test.ts` (55 new tests; 100% statements/lines coverage).
- **Options considered:**
  - Returning `null` early in `fetchProductById` for invalid IDs vs sending the request and handling it later.
  - Testing race conditions with timer delays vs a deterministic Promise gate (`createRequestGate`).
- **Decision & justification:**
  - Return `null` early in `fetchProductById` for non-positive or non-integer IDs to avoid pointless HTTP requests.
  - Use a deterministic Promise gate in `productsStore.race.test.ts` to test outdated request handling (success, error, and cached product) reliably without timer flakiness.
- **Concepts explained:** `fetch` HTTP status checks (`response.ok`), FakeStore empty-body `200 OK` handling via `response.text()`, runtime `unknown` validation with type guards, Zustand async actions without thunks, cache-first lookup, and request-ID race-condition protection.
- **Skills used:** /review, /state-review, /test-ideas, /log-decision
- **TODO:** Move to Stage 4 — `ThemeContext` / `ThemeProvider` (`data-theme` on `<html>` via `useEffect`, `localStorage` persistence), base CSS theme variables, and unit tests.

## 2026-12-26 — ThemeContext, ThemeProvider, and unit tests

- **Did:** Decided on the default theme fallback and implemented `src/context/ThemeContext.tsx` (`ThemeProvider`, `useTheme`, `THEME_STORAGE_KEY`, `data-theme` DOM sync in `useEffect`, safe `localStorage` persistence) along with 5 focused unit tests in `src/context/ThemeContext.test.tsx` (96.15% statements, 100% branches/functions on `ThemeContext.tsx`; 92 tests total).
- **Options considered:**
  - Default theme fallback: always `'light'` vs OS `window.matchMedia('(prefers-color-scheme: dark)')` when no saved theme exists.
  - Test scope: focused behavioral tests covering key contract scenarios vs chasing 100% coverage on defensive storage `catch` paths.
- **Decision & justification:**
  - Default to `'light'` whenever `localStorage` has no saved theme, an invalid value, or is unavailable (restoring `'light'` or `'dark'` when valid) — `matchMedia` is not required by the task and adds unnecessary complexity to implementation and testing.
  - Use `createContext<ThemeContextValue | null>(null)` with a throwing `useTheme` hook (`useContext`), lazy `useState` initialization, memoized `toggleTheme` (`useCallback`) and context value (`useMemo`), `data-theme` sync on `<html>` inside `useEffect`, and `try/catch` around `localStorage`.
  - Keep `ThemeContext.test.tsx` focused on 5 meaningful user/contract scenarios rather than adding artificial tests solely to chase 100% coverage.
- **Concepts explained:** React Context (`createContext` + `useContext`), strict `null` context typing with a throwing consumer hook, `useMemo` and `useCallback` for Context value stability, lazy `useState` initializer, and scoping direct DOM updates to `useEffect`.
- **Skills used:** /state-review, /test-ideas, /review, /log-decision
- **TODO:** Move to Stage 5 — base light/dark CSS variables, `RootLayout`, `Header` (`ThemeToggle`, `CartButton`), and code-based TanStack Router (`/`, `/products/$productId`, 404, `basepath`).

## 2026-12-26 — Styling architecture and visual direction (CSS Modules + Neo-brutalism)

- **Did:** Decided on component styling organization, global theme stylesheet structure, and the Neo-brutalism / Retro Catalog visual system before building the UI.
- **Options considered:** CSS Modules (`*.module.css`) vs plain global CSS (`*.css` with BEM/prefixes) alongside global CSS theme variables.
- **Decision & justification:**
  - Use CSS Modules for component styles with co-located component folders (`Component.tsx`, `Component.module.css`, `Component.test.tsx`) — provides automatic class scoping without name collisions, short readable class names without verbose BEM, built-in Vite support with no extra dependencies, and clean co-location.
  - Keep global light/dark theme tokens in `src/styles/theme.css` and base reset/document/grid-background styles in `src/styles/global.css`, without duplicating theme colors inside components.
  - Adopt a Neo-brutalism / Retro Catalog visual style with a Cherry & Mint light/dark palette, CSS grid-paper background, 1.5px borders, hard offset shadows, white product image backgrounds in both themes (for FakeStore API product photos), and a receipt-style `CartDrawer` with icon-based delete (`aria-label`), mint total highlight, and scrollable item list — maintaining visual consistency with previous portfolio tasks without adding unnecessary UI features.
- **Concepts explained:** None yet (decision phase).
- **Skills used:** /options, /log-decision
- **TODO:** Create `src/styles/theme.css` and `src/styles/global.css`, import them in `src/main.tsx`, then build `ThemeToggle`, `CartButton`, `Header`, `RootLayout`, and TanStack Router.

## 2026-12-26 — Theme tokens, RootLayout/Header, TanStack Router, and integration tests

- **Did:** Created `src/styles/theme.css` (Cherry & Mint light/dark tokens) and `src/styles/global.css` (reset, grid-paper background, `:focus-visible`, reduced motion), built `ThemeToggle`, `CartButton`, `Header`, `Footer`, and `RootLayout`, configured code-based TanStack Router (`src/router/router.tsx` with `/`, `/products/$productId`, 404, `basepath`, and `createAppRouter`), composed `ThemeProvider` + `RouterProvider` in `src/App.tsx`, and added 8 component/integration tests (`ThemeToggle.test.tsx`, `CartButton.test.tsx`, `App.test.tsx`; 100 tests total).
- **Options considered:** Updating `App.test.tsx` later vs keeping the smoke test green immediately alongside the router commit.
- **Decision & justification:** Keep `App.test.tsx` green on the router commit and expand with focused component/integration tests (`ThemeToggle`, `CartButton`, routing, 404 recovery, and state persistence across navigation) using `createMemoryHistory` and role-based queries.
- **Concepts explained:** Semantic CSS custom properties (`color-scheme`, high-contrast text tokens for light/dark themes), selective Zustand subscriptions in `CartButton` (`selectCartTotalCount`), accessible button labels and landmarks (`aria-expanded`, `aria-haspopup`, `banner`, `contentinfo`), and code-based TanStack Router with `createAppRouter(history)` for deterministic RTL testing.
- **Skills used:** /review, /a11y-review, /test-ideas, /log-decision
- **TODO:** Move to Stage 6 — Catalog page (`ProductGrid`, `ProductCard`), Product details page (`ProductDetails`), shared `Loading`/`Error`/`Empty` states, and component tests.

## 2026-12-27 — Catalog and product details pages, responsive fixes, and component tests

- **Did:** Implemented `src/utils/formatPrice.ts` (`Intl.NumberFormat`), `ProductCard`, `ProductGrid`, `ProductDetails`, `CatalogPage`, and `ProductDetailsPage` (loading `<output>`, error `role="alert"` with `Try again`, empty/not-found states, and strict numeric URL param validation), added `requestedProductId` in `productsStore` to prevent flashing a previously viewed product during route transitions, refined responsive `Header` and `ProductGrid` CSS layout, and added 8 focused component tests in `CatalogPage.test.tsx` and `ProductDetailsPage.test.tsx` (108 tests total; 99.26% statements / 99.15% lines coverage), plus stubbed `window.scrollTo` in `vitest.setup.ts` for jsdom.
- **Options considered:**
  - Keeping separate reusable `LoadingState`/`ErrorState`/`EmptyState` wrapper components vs keeping concise inline semantic elements (`<output>`, `<p role="alert">`, `ProductNotFound`) per YAGNI.
  - Subscribing `ProductCard` to cart items vs subscribing only to the stable `addItem` action.
- **Decision & justification:**
  - Keep loading/error/empty UI concise and semantic directly inside `CatalogPage` and `ProductDetailsPage` (YAGNI, avoiding wrapper components without real reuse pressure).
  - Subscribe `ProductCard` and `ProductDetails` only to `state.addItem` so adding items to the cart does not re-render catalog cards.
  - Track `requestedProductId` in `productsStore` so navigating between `/products/$productId` routes immediately shows the loading state rather than stale previous product data.
- **Concepts explained:** Singleton `Intl.NumberFormat` currency formatter, action-only Zustand selectors for zero-rerender catalog cards, `<output>` implicit `role="status"`, `alt=""` inside linked cards to avoid duplicated link names, stale-detail flash prevention via `requestedProductId`, and stubbing unimplemented jsdom `window.scrollTo` in `vitest.setup.ts`.
- **Skills used:** /review, /state-review, /a11y-review, /test-ideas, /log-decision
- **TODO:** Move to Stage 7 — `CartDrawer`, `CartItem`, `QuantityControl`, `CartSummary`, `CartEmptyState`, focus/Escape/backdrop handling, and component tests.

## 2026-12-27 — CartDrawer implementation, accessibility, and component tests

- **Did:** Decided on a declarative dialog approach and implemented `QuantityControl`, `CartItem`, `CartSummary`, `CartEmptyState`, and `CartDrawer`, wired `CartDrawer` into `RootLayout` with focus restoration (`cartButtonRef`) and React 19 `inert` on background content, stabilized effect callbacks with `useCallback`, and added 9 focused integration/component tests in `src/components/CartDrawer/CartDrawer.test.tsx` (117 tests total; 98.88% statements / 100% functions / 99.05% lines coverage).
- **Options considered:** Declarative dialog (`role="dialog"` / `<dialog open>` without `showModal()`/`close()`) with React 19 `inert` and ref-based focus management vs imperative native `<dialog>` with `showModal()` and `close()` (criteria: Vitest/jsdom compatibility without polyfills, manual a11y/focus logic vs imperative API sync, clarity under Task 3 direct-DOM constraints).
- **Decision & justification:**
  - Use a declarative `<dialog open aria-modal="true" aria-labelledby={titleId}>` — keeps the React code declarative and consistent with the planned architecture, avoids imperative `showModal()`/`close()` calls and extra jsdom mocks, provides native `dialog` semantics, and keeps drawer open state local in `RootLayout`.
  - Add smooth open/close transitions (`data-closing`, respecting `prefers-reduced-motion: reduce`), `scrollbar-gutter: stable` and `overflow: clip` to prevent layout shift without touching `document.body.style`, `focus({ preventScroll: true })` for focus entry/trapping, and `useCallback` for handlers used inside `useEffect` (`handleCloseCart`, `requestClose`) so keydown listeners and close timers stay stable.
- **Concepts explained:** React 19 native `inert` prop and `ref`-as-prop, declarative `<dialog open>` vs imperative `showModal()`, avoiding `document.body.style` mutations, Oxlint `jsx-a11y` compatible backdrop (`<button type="button" tabIndex={-1}>`), `focus({ preventScroll: true })`, `scrollbar-gutter: stable`, `overflow: clip`, and `useCallback` stability for `useEffect` dependencies.
- **Skills used:** /options, /review, /state-review, /a11y-review, /test-ideas, /log-decision
- **TODO:** Move to Stage 8 — Playwright E2E specs (`e2e/`), Context-vs-store rationale in `README.md`, deploy, and final `/defend` review.

## 2026-12-27 — Playwright E2E test suite (Stage 8.1)

- **Did:** Replaced `e2e/example.spec.ts` with 5 headless Playwright E2E tests across `e2e/cart.spec.ts`, `e2e/navigation.spec.ts`, and `e2e/theme.spec.ts`, plus a shared `e2e/helpers/mockProductsApi.ts` helper reusing `mockProducts` and `PRODUCTS_API_URL` with exact FakeStore URL interception via `page.route`. All 5 E2E specs pass in 6.0s against the production build (`pnpm build && pnpm preview`).
- **Options considered:**
  - Duplicating product fixtures inside `e2e/fixtures/` vs reusing `src/test/fixtures/products.ts` directly.
  - Using wildcard `**/products/*` vs exact FakeStore URLs (`PRODUCTS_API_URL` and `${PRODUCTS_API_URL}/*`) in `page.route`.
- **Decision & justification:**
  - Reuse `src/test/fixtures/products.ts` and `PRODUCTS_API_URL` in `e2e/helpers/mockProductsApi.ts` (mapping images to an inline 1x1 GIF data URI to avoid 404 noise in Chromium) — avoids fixture duplication while keeping the browser console clean.
  - Match exact FakeStore API URLs in `page.route` so client-side navigation to `/products/$productId` is never accidentally intercepted.
  - Cover the 5 core user journeys (cart management + totals, cart reload persistence, cart across navigation + focus restoration, 404 recovery, and theme toggle + reload persistence) using inline role-based locators and web-first assertions without redundant overlap with the 117 unit/component tests.
- **Concepts explained:** Exact URL matching in Playwright `page.route` vs app route collisions, web-first assertions without fixed timeouts, and isolated browser contexts per E2E test.
- **Skills used:** /e2e-review, /log-decision
- **TODO:** Complete Stage 8.2 (Context-vs-store rationale and project overview in `README.md`), deploy the app, run final `/defend` review, and open the PR into `state-management`.

## 2026-12-27 — Context vs store rationale finalized in README.md and CHANGELOG.md (Stage 8.2)

- **Did:** Added a concise `Context vs Store Rationale` section to `README.md` (preserving the starter documentation) and finalized the written rationale in `CHANGELOG.md` for Feature 6.
- **Options considered:** Keeping the rationale only in `CHANGELOG.md` vs adding a dedicated `Context vs Store Rationale` section in `README.md` as well for cross-check visibility.
- **Decision & justification:** Keep the full decision history in `CHANGELOG.md` and surface the concise rationale in `README.md`: theme lives in `ThemeContext` because it changes rarely and affects the whole app, whereas cart lives in `useCartStore` (Zustand) because React Context lacks selective subscriptions (re-rendering every consumer on any value change) while Zustand selectors (`Object.is`) let `CartButton`, `CartSummary`, and `ProductCard` subscribe only to the slices or actions they need, alongside built-in `persist` + `partialize`.
- **Concepts explained:** None (documentation consolidation).
- **Skills used:** /log-decision
- **TODO:** Deploy the app (Stage 8.3), run final verification (`lint`, `format`, `coverage`, `e2e`, `build`), complete `/defend` review, and open the PR into `state-management`.
