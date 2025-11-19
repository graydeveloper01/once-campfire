# Rails Backend Rebuild Guide

This guide explains how to rebuild Campfire's backend from scratch using Ruby on Rails while preserving the current data model semantics for user signup/login, direct messages, and chat rooms. Use it alongside `docs/backend-api.md` for exact endpoint references and data contracts.

## 1. Architecture overview
- **Framework:** Rails 7+ with PostgreSQL or SQLite for persistence, Redis for Action Cable/pub-sub, and Active Storage for attachments.
- **Key models:**
  - `User`: includes authentication (BCrypt passwords), avatar attachments, bot flags, and profile metadata.
  - `Room`: STI subclasses (`Rooms::Open`, `Rooms::Closed`, `Rooms::Direct`) representing shared rooms, restricted rooms, and direct messages.
  - `Membership`: join table between users and rooms with notification preferences (`involvement` enum) and presence tracking (`connected_at`, `connections`).
  - `Message`: ActionText-backed content with attachments, mention tracking, pagination helpers, and broadcast callbacks.
  - `Session`: persistent login tokens for web clients.
- **Critical concerns:** Authentication (`Authentication` concern), authorization (`User::Role#can_administer?`), room scoping, and Action Cable connection setup.

## 2. Project setup
1. Create a new Rails app (`rails new campfire --database=postgresql --skip-jbuilder --skip-action-mailbox`).
2. Add required gems from `Gemfile` (ActiveStorage, importmap/turbo/stimulus, redis, bcrypt, web-push, geared_pagination, etc.).
3. Configure database, Redis, and credentials (VAPID keys, secret key base).
4. Run `bin/rails active_storage:install`, create initial migrations for users, rooms, memberships, messages, sessions, boosts if needed.

## 3. Data model migrations
- **Users:** fields `name`, `email_address` (unique), `password_digest`, `role`, `bot_token`, `avatar attachments`, `bio`, `active`, timestamps.
- **Rooms:** STI with columns `name`, `type`, `creator_id`, `updated_at`, `created_at`.
- **Memberships:** `user_id`, `room_id`, `involvement` enum default `mentions`, `unread_at`, `connected_at`, `connections`.
- **Messages:** `room_id`, `creator_id`, `client_message_id`, `created_at`, `updated_at`; ActionText handles rich body, ActiveStorage for attachments; add `t.references :sound` if needed.
- **Sessions:** `user_id`, `token`, `user_agent`, `ip_address`, `expires_at`.
- **Indexes:** Add unique constraints on `client_message_id` scoped to room, `memberships` composite, `sessions.token` unique, etc.

## 4. Authentication and user flows
- Implement `Authentication` concern for session restore (cookies) and optional bot key auth.
- `SessionsController`:
  - `new`, `create`, `destroy` actions using `has_secure_password`.
  - Rate limit login requests (via Rack Attack or custom `rate_limit`).
- `UsersController` for signup via join codes: `new`, `create` verifying `Account.join_code`.
- `FirstRunsController` to bootstrap the first admin account when `Account.none?`.
- `Session` model with `start!`, `resume`, and `signed_id` logic for QR transfer.

## 5. Direct messages and chat rooms
- **RoomsController**: `show`, `destroy`, `index` (redirect to last visited room).
- **Rooms::OpensController / Closeds / Directs**: manage creation/edit flows, membership assignment, and broadcast updates.
- **Rooms::InvolvementsController**: toggle notification settings (cycle involvement, broadcast to sidebar).
- **MessagesController**: create messages, paginate (last_page/before/after), deliver bot webhooks, broadcast via Turbo Streams/Action Cable.
- **Messages::ByBotsController**: allow bots to post by reading raw request bodies or attachments.
- **Autocompletable::UsersController**: search for mentionable users.

## 6. Action Cable and real-time updates
- `RoomChannel`, `PresenceChannel`, `TypingNotificationsChannel`, `ReadRoomsChannel`, `UnreadRoomsChannel`, `HeartbeatChannel` reflect existing behavior.
- `ApplicationCable::Connection` authenticates using sessions.
- Broadcast helpers in `Message::Broadcasts` and membership callbacks keep clients in sync.

## 7. API endpoints to support React
Even when rebuilding the backend, align endpoints with the JSON contracts defined in `docs/backend-api.md`:
- `/api/v1/session`, `/api/v1/csrf`, `/api/v1/rooms`, `/api/v1/messages`, `/api/v1/users/...` etc.
- Provide both HTML (for legacy Hotwire) and JSON responders initially; eventually default to JSON for SPA clients.

## 8. Testing strategy
- Model specs for validations, associations, pagination scopes.
- Request specs for signup/login, room creation, direct message flows, ensuring responses match documented schema.
- System tests (optional) for Hotwire fallback.
- Action Cable channel tests verifying subscription authorization and broadcast payloads.

## 9. Deployment checklist
- Configure environment variables (database URLs, Redis, VAPID keys, SENTRY_DSN).
- Run migrations, Active Storage setup, and asset precompilation.
- Seed data for demo accounts/rooms.
- Set up Procfile (web, worker, cable) similar to original project.
