# Backend Rebuild Prompt Library

Feed these prompts to Codex to implement the Rails backend described in `docs/backend-rebuild-guide.md` while matching the contracts in `docs/backend-api.md`. Each item includes validation guidance so you can confirm the change.

## 1. Environment & dependencies
- **Prompt:** "Initialize a new Rails app (or update the existing one) with the gem versions listed in `docs/backend-rebuild-guide.md` Phase 2, ensuring Active Storage, Turbo, and Redis support are configured."
- **Validate:** Run `bundle install`, `bin/rails db:prepare`, and confirm `config/storage.yml`, `config/cable.yml`, and `Procfile` entries exist for web/worker/cable.

## 2. Data model migrations
- **Prompt:** "Create migrations for users, rooms (with STI), memberships, messages, and sessions as specified in Section 3 of `docs/backend-rebuild-guide.md`, including indexes and foreign keys."
- **Validate:** Execute `bin/rails db:migrate` and inspect `db/schema.rb` to ensure enums/defaults align with the guide.

## 3. Authentication stack
- **Prompt:** "Implement the `Authentication` concern, `Session` model, and `SessionsController` (new/create/destroy) following Section 4 of the backend rebuild guide, including rate limiting and cookie handling."
- **Validate:** Use `bin/rails test test/controllers/sessions_controller_test.rb` (or request specs) to verify login/logout flows and cookie issuance.

## 4. User signup with join codes
- **Prompt:** "Build `UsersController` and `FirstRunsController` that handle join-code validation, first-account bootstrap, and start new sessions for created users."
- **Validate:** Add request specs ensuring `/join/:code` rejects invalid codes, `/first_run` only works when no account exists, and newly created users are auto-logged in.

## 5. Room and membership controllers
- **Prompt:** "Implement `RoomsController`, `Rooms::OpensController`, `Rooms::ClosedsController`, `Rooms::DirectsController`, and `Rooms::InvolvementsController` with the behaviors listed in Section 5 of the guide (membership grants, direct room deduplication, notification toggles)."
- **Validate:** Write controller tests covering room creation/update/destroy and membership involvement transitions; confirm broadcasts are invoked by stubbing ActionCable.

## 6. Messaging endpoints
- **Prompt:** "Create `MessagesController`, `Messages::ByBotsController`, and any needed concerns (pagination, broadcasts, mentionees) so that message creation, pagination (`before`/`after`), and bot posting match `docs/backend-api.md`."
- **Validate:** Add request specs for `/rooms/:room_id/messages` and `/rooms/:room_id/:bot_key/messages`; ensure `client_message_id` dedupe works and Turbo Stream broadcasts fire.

## 7. Real-time channels
- **Prompt:** "Set up Action Cable channels (Room, Presence, Typing, ReadRooms, UnreadRooms, Heartbeat) according to Section 6, including authentication in `ApplicationCable::Connection`."
- **Validate:** Write channel tests confirming unauthorized users are rejected and that broadcasting to `RoomChannel` reaches subscribed streams.

## 8. API namespace
- **Prompt:** "Add `Api::V1` controllers for sessions, rooms, messages, and users so React can consume JSON responses defined in `docs/backend-api.md` and referenced in Section 7."
- **Validate:** Use request specs comparing JSON payloads against serializer snapshots; optionally generate/update `docs/openapi.json`.

## 9. Testing + deployment
- **Prompt:** "Backfill model/request/channel tests and document deployment steps (env vars, Procfile) per Section 8–9 of the guide."
- **Validate:** Run the full test suite, confirm CI passes, and verify `README` or `docs/backend-rebuild-guide.md` includes the deployment checklist.
