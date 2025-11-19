# React Frontend Build Guide

This document outlines how to build a React single-page application on top of the rebuilt Campfire backend described in `docs/backend-rebuild-guide.md` and the APIs cataloged in `docs/backend-api.md`.

## 1. Technology stack
- **React 18+** with functional components.
- **TypeScript** for type safety aligned with the backend serializers/OpenAPI spec.
- **State management:** React Query (TanStack Query) for server state + Zustand or Redux Toolkit for UI state (sidebar filters, composer drafts).
- **Routing:** React Router for `rooms/:id`, `rooms/:id/messages/:messageId`, `/settings`, `/bots`.
- **Styling:** Tailwind CSS or CSS Modules to replicate Campfire's UI.
- **Realtime:** Action Cable JavaScript client (or `@rails/actioncable` via custom hook) for room, presence, typing channels.

## 2. Project bootstrapping
1. Initialize with `npm create vite@latest campfire-react -- --template react-ts` (or CRA).
2. Install dependencies: `@tanstack/react-query`, `zustand`, `react-router-dom`, `@rails/actioncable`, `@heroicons/react`, `classnames`.
3. Configure `.env` for `VITE_API_URL`, `VITE_ACTION_CABLE_URL`.
4. Generate TypeScript API client from `docs/backend-api.md` or `docs/openapi.json` (when available).

## 3. Authentication experience
- Implement an `AuthProvider` that stores the session token (via cookie) and fetches `/api/v1/session` on load.
- Build login/signup forms hitting `/api/v1/session` and `/api/v1/join/:code` JSON endpoints; handle rate-limit (429) responses with toast notifications.
- Implement QR transfer/Deep link by polling `/api/v1/session/transfers/:id`.

## 4. Room & message views
- **Sidebar:** fetch `/api/v1/rooms` (grouped data) and display open/closed/direct sections with unread badges.
- **Room timeline:**
  - Use `useQuery` + infinite scroll to call `/api/v1/rooms/:id/messages?before=...`.
  - Render ActionText HTML safely (sanitize) and show attachments/previews.
  - Provide `MessageComposer` component with rich-text editor (TipTap/Slate) that posts to `/api/v1/rooms/:id/messages` using `client_message_id` dedupe.
- **Direct messages:** same UI but surface participants in header; allow creation via `/api/v1/rooms` with `type=direct`.

## 5. Search and autocomplete
- Global search modal interacting with `/api/v1/searches` (GET/POST/delete recent queries).
- Mention autocomplete hooking into `/api/v1/users/autocomplete?room_id=...&query=...`.

## 6. Presence, typing, notifications
- Create hooks (`useRoomChannel`, `usePresenceChannel`, `useTypingChannel`) that subscribe to Action Cable channels and update React Query caches.
- Typing indicators display names returned from `TypingNotificationsChannel` payloads.
- Push notification onboarding uses `/api/v1/push_subscriptions` and the service worker from the backend.

## 7. Settings and bots
- Profile settings screen calling `/api/v1/users/me/profile` for GET/PUT.
- Account admin area hitting `/api/v1/account`, `/api/v1/bots`, `/api/v1/bots/:id/key`.

## 8. Testing & QA
- Component/unit tests with Vitest + React Testing Library.
- Integration tests mocking API responses via MSW.
- End-to-end tests with Playwright covering login, room navigation, message posting, direct message creation.
- Contract tests verifying the generated TypeScript types stay in sync with backend schema.

## 9. Deployment
- Build optimized bundle (`npm run build`), serve via CDN or Rails' `public/` if embedding.
- Configure service worker for notifications (reuse backend's `/service-worker`).
- Ensure environment variables point to production API/Cable URLs.
