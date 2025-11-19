# Frontend React Prompt Library

Use these prompts to implement the React SPA described in `docs/frontend-react-guide.md`, coordinating with the Rails backend/API documentation.

## 1. Project bootstrap
- **Prompt:** "Create a Vite React+TypeScript project named `campfire-react`, install React Router, React Query, Zustand, and configure `.env` variables for API and Action Cable URLs as outlined in Section 2 of the frontend guide."
- **Validate:** Run `npm run dev` to ensure the app boots, and verify `tsconfig.json`, `vite.config.ts`, and `src/api/client.ts` (or equivalent) exist with base URLs set from env vars.

## 2. API client generation
- **Prompt:** "Generate a TypeScript API client (using OpenAPI or handwritten services) that covers authentication, rooms, messages, searches, users, and bots endpoints defined in `docs/backend-api.md`."
- **Validate:** Ensure types compile, add unit tests for the client (mocking fetch), and confirm endpoints map 1:1 with backend routes.

## 3. Authentication flows
- **Prompt:** "Implement an `AuthProvider` with login/signup forms that call `/api/v1/session` and `/api/v1/join/:code`, handling 401/429 responses and persisting session state as described in Section 3."
- **Validate:** Write React Testing Library tests to simulate login/logout; confirm authenticated requests include CSRF headers (if required) and that unauthorized views redirect to `/login`.

## 4. Rooms sidebar
- **Prompt:** "Build a sidebar component that fetches `/api/v1/rooms`, groups data into shared/direct sections, and displays unread counts sourced from membership data."
- **Validate:** Use MSW to mock API responses and confirm the component renders both shared and direct rooms; verify the list updates when React Query cache invalidates.

## 5. Room timeline & pagination
- **Prompt:** "Create a `RoomView` with infinite scrolling message list, hooking into `/api/v1/rooms/:id/messages` with `before`/`after` params, rendering ActionText bodies and attachments safely."
- **Validate:** Write integration tests covering pagination (loading previous/next pages) and ensure message deduplication uses `client_message_id`.

## 6. Message composer
- **Prompt:** "Implement a rich-text composer (TipTap/Slate) that sends messages to `/api/v1/rooms/:id/messages`, supports file uploads via pre-signed URLs, and handles optimistic UI updates."
- **Validate:** Create tests ensuring attachments upload, optimistic messages reconcile after server ack, and error handling shows retry controls.

## 7. Direct messages & room creation
- **Prompt:** "Add UI flows for creating direct rooms and shared rooms using the JSON endpoints detailed in Sections 4–5 of the frontend guide, including member pickers driven by `/api/v1/users/autocomplete`."
- **Validate:** Test that selecting participants reuses existing direct rooms (per backend response), and that new rooms appear immediately in the sidebar cache.

## 8. Search & mentions
- **Prompt:** "Implement global search and inline mention autocomplete using `/api/v1/searches` and `/api/v1/users/autocomplete`, with cached recent queries."
- **Validate:** Tests should confirm search results render and mention suggestions filter as the user types; verify debouncing reduces API chatter.

## 9. Real-time hooks
- **Prompt:** "Create hooks for Action Cable channels (room updates, presence, typing, unread) and wire them into React Query caches, following Section 6 of the guide."
- **Validate:** Use mocked Action Cable connections in tests to simulate broadcast events and ensure UI state updates without page reloads.

## 10. Settings & bots
- **Prompt:** "Build settings pages for user profile, account admin, and bot management that call `/api/v1/users/me/profile`, `/api/v1/account`, and `/api/v1/bots`."
- **Validate:** Tests should cover editing profile info, rotating bot keys, and verifying role-based access control (hide admin sections for members).

## 11. Notifications onboarding
- **Prompt:** "Implement push notification onboarding that registers service workers, requests Notification permission, and syncs subscriptions via `/api/v1/push_subscriptions`."
- **Validate:** Use Cypress/Playwright to confirm the flow works in browsers supporting Push API; verify tokens unregister when users log out.

## 12. Testing & deployment
- **Prompt:** "Configure Vitest + RTL unit tests, MSW integration tests, and Playwright E2E suites, then set up CI workflows and deployment scripts referenced in Sections 8–9."
- **Validate:** Ensure `npm run test`, `npm run test:e2e`, and `npm run build` pass; review CI logs for lint/test coverage before deploying.
