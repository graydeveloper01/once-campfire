# React Migration Prompt Library

Use these prompts with Codex to implement the migration plan described in [docs/react-migration-plan.md](react-migration-plan.md) while cross-checking behavior against [docs/backend-api.md](backend-api.md). Each prompt focuses on a discrete migration task so work can be queued, reviewed, and tested incrementally.

## Phase 0 – Prerequisites
1. **Create API namespace scaffolding**
   - *Prompt:* "Add an `api/v1` namespace to `config/routes.rb` and create `Api::V1::BaseController` that defaults to JSON, inherits authentication from `ApplicationController`, and documents how it maps to endpoints listed in `docs/backend-api.md`."
2. **Serializer selection**
   - *Prompt:* "Introduce a serialization layer (e.g., PORO presenters under `app/serializers`) for rooms, messages, memberships, boosts, and users, ensuring each serializer exposes the fields documented in `docs/backend-api.md`."
3. **Client adapter contract**
   - *Prompt:* "Generate a TypeScript client stub (placed under `app/javascript/lib/api`) for every endpoint enumerated in Phase 0 of `docs/react-migration-plan.md`, sourcing request/response fields from `docs/backend-api.md`."

## Phase 1 – Authentication & Session APIs
1. **Session CRUD**
   - *Prompt:* "Implement `Api::V1::SessionsController` with GET/POST/DELETE and update `docs/backend-api.md` to describe the JSON payloads returned for session creation/destruction."
2. **CSRF endpoint**
   - *Prompt:* "Add `/api/v1/csrf` that returns the current CSRF token in JSON and document how React clients should call it before protected requests."
3. **Bot key rotation**
   - *Prompt:* "Expose `PUT /api/v1/bots/:id/key` for administrators, mirroring the behavior in `Accounts::Bots::KeysController`, and update both docs to clarify role requirements."
4. **Transfer/join code viewers**
   - *Prompt:* "Create `Api::V1::SessionTransfersController` and `Api::V1::JoinCodesController` read actions so React can poll transfer/join status without HTML forms."

## Phase 2 – Read APIs
1. **Rooms index**
   - *Prompt:* "Implement `GET /api/v1/rooms` returning grouped rooms with membership metadata (fields listed under Rooms lifecycle in `backend-api.md`)."
2. **Room show with pagination**
   - *Prompt:* "Add `GET /api/v1/rooms/:id` that returns room metadata plus the first 40 messages, matching pagination semantics described in `react-migration-plan.md` Phase 2."
3. **Messages index**
   - *Prompt:* "Expose `GET /api/v1/rooms/:room_id/messages` honoring `before`, `after`, and `since` params, returning serialized messages with attachments/boosts as per `backend-api.md`."
4. **Search endpoints**
   - *Prompt:* "Create `Api::V1::SearchesController` (GET, POST, DELETE recent) mirroring the behavior of `SearchesController`, but responding with JSON defined in `backend-api.md`."
5. **Autocomplete**
   - *Prompt:* "Port `Autocompletable::UsersController#index` to `Api::V1::Users::AutocompleteController` returning the JSON schema already documented."

## Phase 3 – Write APIs
1. **Rooms CRUD**
   - *Prompt:* "Create JSON endpoints for open/closed/direct rooms under `/api/v1/rooms` that reuse the business logic from the existing controllers and document sample payloads in `backend-api.md`."
2. **Messages create/update/delete**
   - *Prompt:* "Implement message create/update/delete JSON actions with Active Storage direct upload support (SGIDs) and broadcast results over Action Cable using the same schema React consumes."
3. **Boosts API**
   - *Prompt:* "Expose `/api/v1/messages/:message_id/boosts` for create/destroy operations and ensure the response includes the refreshed boost list."
4. **Membership involvement**
   - *Prompt:* "Implement `/api/v1/rooms/:room_id/involvement` GET/PUT endpoints that cycle involvement per `Rooms::InvolvementsController` and update documentation accordingly."
5. **Account/profile settings**
   - *Prompt:* "Provide `/api/v1/account` and `/api/v1/users/me/profile` JSON endpoints mirroring the forms listed in Phase 3 of the plan."

## Phase 4 – Real-time & Notifications
1. **RoomChannel payloads**
   - *Prompt:* "Refactor `RoomChannel` broadcasts to serialize messages via the same presenter used by the API, documenting the payload contract in both docs."
2. **Presence and typing payloads**
   - *Prompt:* "Standardize `PresenceChannel` and `TypingNotificationsChannel` payloads so they carry `room_id`, `membership_id`, and `user` objects, then document the JSON structure."
3. **Push subscriptions API**
   - *Prompt:* "Add `/api/v1/push_subscriptions` endpoints so React clients can manage Service Worker registrations without forms."

## Phase 5 – Bots & Integrations
1. **Bots listing**
   - *Prompt:* "Create `/api/v1/bots` index/show endpoints for admins and ensure they expose all fields needed by the React admin UI."
2. **Webhook documentation**
   - *Prompt:* "Audit `Webhook#payload` and add explicit JSON schema tables to both docs so external integrators know nothing changes during the migration."
3. **Unfurl API**
   - *Prompt:* "Expose `/api/v1/unfurl` that wraps `Opengraph::Metadata`, includes rate limiting, and returns the sanitized metadata described in `backend-api.md`."

## Phase 6 – Observability & Rollout
1. **Contract tests & OpenAPI**
   - *Prompt:* "Add request specs asserting every `Api::V1` controller matches the documented schema, and generate an OpenAPI file (`docs/openapi.json`)."
2. **Feature flag plumbing**
   - *Prompt:* "Introduce a feature flag (e.g., `react_frontend_enabled`) selectable per account and add middleware or controller logic to serve the React SPA shell when enabled."
3. **Dual response strategy**
   - *Prompt:* "For controllers shared between Hotwire and React, add conditional responders that return JSON when `Accept: application/json` is set, easing the deprecation path." 
4. **Deprecation communication**
   - *Prompt:* "Update `docs/backend-api.md` with a deprecation timeline and describe how clients should transition from Turbo stream endpoints to JSON equivalents."

## Documentation Maintenance
- *Prompt:* "After each API addition, update `docs/backend-api.md` with request/response examples and tick off the relevant checklist item in `docs/react-migration-plan.md`."

Feed each prompt to Codex individually to generate code, tests, and documentation updates in manageable increments.
