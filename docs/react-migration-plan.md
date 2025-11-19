# React Frontend Migration Plan

This plan describes how to evolve the existing Hotwire-driven Campfire UI into a React application without breaking current integrations. Use it together with the [Backend API guide](docs/backend-api.md) when planning implementation details.

## Goals
- Deliver a stable, versioned JSON/REST API that mirrors the capabilities documented in `backend-api.md`.
- Keep Action Cable, job, and webhook infrastructure intact while introducing React-specific data contracts.
- Allow the Hotwire UI and the new React SPA to coexist during the migration window.

## Phase 0 – Prerequisites
1. **Stabilize documentation:** Treat `docs/backend-api.md` as the source of truth for business flows. Keep it updated as new JSON responses are introduced.
2. **Versioned namespace:** Create `app/controllers/api/v1/...` and `namespace :api do namespace :v1 do ... end end` routes. Default responses to JSON.
3. **Serializer strategy:** Choose `ActiveModel::Serializer`, `blueprinter`, or PORO presenters to ensure response parity and testability.
4. **Client adapter:** Build a lightweight TypeScript client (OpenAPI or hand-written) so React components consume a consistent API surface.

## Phase 1 – Authentication & Session APIs
1. **Session endpoints:** Add `/api/v1/session` (POST/DELETE/GET). POST should return `{ user, token }` plus `Set-Cookie` for backwards compatibility. DELETE should revoke the session and respond with 204.
2. **CSRF strategy:** Prefer token-based auth for the SPA (e.g., HTTP-only session cookie + `X-CSRF-Token` header fetched via `/api/v1/csrf`). Document the expectation in `backend-api.md`.
3. **Bot keys:** Expose `/api/v1/bots/:id/key` for admins so React can rotate keys, mirroring the HTML controller.
4. **Transfer links & join codes:** Provide read-only JSON endpoints for QR/session transfer metadata (`/api/v1/session/transfers/:id`) and join code visibility so the React onboarding flows can poll status.

## Phase 2 – Read APIs for Rooms, Messages, Search
1. **Rooms index:** Implement `/api/v1/rooms` returning the same grouping the sidebar shows (direct vs shared). Include `membership` data such as `involvement`, `unread_at`, and `last_message_at`.
2. **Room show:** `/api/v1/rooms/:id` should return room metadata + an initial message page of 40 entries. Support query params `before`, `after`, and `around` similar to the Turbo paginator.
3. **Messages pagination:** Convert `MessagesController#index` logic into JSON (with attachments, boosts, action text bodies). Provide `plain_text_body`, `attachments`, `boosts`, and `creator` objects.
4. **Search:** Add `/api/v1/searches` (GET) to return current results (derived from `Current.user.reachable_messages`) and `/api/v1/searches` (POST) to record a query without performing a redirect. `/api/v1/searches/recent` should list saved searches for quick filters.
5. **Autocomplete:** Reuse `Autocompletable::UsersController` logic but return JSON via `/api/v1/users/autocomplete` to power mentions and DM selection.

## Phase 3 – Write APIs
1. **Rooms CRUD:** Provide JSON POST/PATCH/DELETE endpoints for open, closed, and direct rooms. Maintain membership logic from `Rooms::OpensController`, `Rooms::ClosedsController`, `Rooms::DirectsController`.
2. **Messages:** `/api/v1/rooms/:room_id/messages` accepts JSON payloads `{ body, attachment_sgid?, client_message_id }`. For attachments, use Active Storage direct uploads or a pre-signed URL workflow.
3. **Boosts:** `/api/v1/messages/:message_id/boosts` should allow create/destroy operations, returning the updated boost list for rendering.
4. **Membership involvement:** Add `/api/v1/rooms/:room_id/involvement` (GET/PUT) so the React bell control can cycle between `mentions`, `everything`, `nothing`, and `invisible`.
5. **Accounts & profiles:** Mirror every HTML form (`AccountsController`, `Users::ProfilesController`, `Accounts::BotsController`) with JSON endpoints for React settings screens.

## Phase 4 – Real-time & Notifications
1. **Action Cable bridges:** Keep existing channels but define JSON payload contracts. For example, `RoomChannel` should broadcast serialized messages identical to `/api/v1/messages` responses.
2. **Presence:** Ensure `PresenceChannel` broadcasts include membership IDs and room IDs so the React client can update state without DOM selectors.
3. **Typing notifications:** Standardize payloads (`{ type: "typing", action: "start", room_id, user }`). Document them in `backend-api.md`.
4. **Push subscriptions:** Provide `/api/v1/push_subscriptions` endpoints so the React app can register/unregister Service Worker endpoints without HTML forms.

## Phase 5 – Bots & Integrations
1. **Webhook compatibility:** Keep outbound webhook schemas identical to what `Webhook#payload` currently sends. If fields change, version the webhook or add headers for schema negotiation.
2. **Bot replies:** Ensure `/rooms/:room_id/:bot_key/messages` remains unchanged so bots do not require updates. Add `/api/v1/bots` read endpoints so the React admin UI can list bots without scraping HTML.
3. **Unfurling:** Wrap `POST /unfurl_link` into `/api/v1/unfurl` with JSON input `{ url }` and return the sanitized metadata from `Opengraph::Metadata`.

## Phase 6 – Observability & Rollout
1. **Contract tests:** For every controller pair (HTML vs API), create request specs that assert JSON matches the documented shape. Consider generating an OpenAPI spec from these tests.
2. **Feature flags:** Toggle per-room or per-account whether the React UI should be served. Use Rack middleware or `ApplicationController` to choose between React SPA shell and the legacy views.
3. **Progressive rollout:** Start with read-only React dashboards (rooms/messages) before enabling write operations. Monitor error rates via Sentry and log structured metadata for API requests.
4. **Deprecation policy:** Announce timelines for removing Turbo responses once the React SPA is feature-complete. Provide dual responses (HTML + JSON) long enough for internal clients to migrate.

## Documentation tasks
- Extend `docs/backend-api.md` with JSON response schemas as each endpoint graduates into the API namespace.
- Add changelog entries describing breaking changes (e.g., new authentication headers, pagination adjustments).
- Maintain a checklist (possibly in this file) that tracks completion of each phase and the controllers involved.
