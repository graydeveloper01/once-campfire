# Backend API Guide

Campfire exposes its backend through conventional Rails controllers, Turbo Streams, Action Cable channels, and a small number of JSON endpoints. This guide documents how the web client talks to the server so you can build integrations, alternative clients, or automate administrative tasks without having to spelunk through the controllers.

## Authentication and Sessions

### Session-based authentication (members and admins)
- Sign in with `POST /session` supplying `email_address` and `password` form fields. Successful sign-in issues the `session_token` cookie and redirects to the last room the user visited.
- The login form is rate-limited to 10 attempts every 3 minutes (`SessionsController`, `rate_limit`), so automated clients should back off on HTTP 429.
- Include the `X-CSRF-Token` header (copy it from the `<meta name="csrf-token">` tag) on any non-GET request. Turbo-driven HTML forms do this automatically.
- Destroy a session with `DELETE /session`. You can optionally pass `push_subscription_endpoint` so the server removes the associated push subscription before clearing the cookie.
- QR based session transfer happens through `GET/PATCH /session/transfers/:id`. The signed ID is produced by `User#transfer_id` and expires after 4 hours (`User::Transferable`).

Example (capturing cookies to reuse later):

```sh
curl -c cookies.txt -X POST https://chat.example.com/session \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  --data-urlencode 'email_address=alex@example.com' \
  --data-urlencode 'password=s3cret'
```

### Bot keys (server-to-server senders)
- Administrators can create bots under **Account → Chat bots**. Each bot has a `bot_key` formatted as `<bot_id>-<bot_token>` (`User::Bot#bot_key`).
- Bots authenticate by embedding the key in the request path when posting to `POST /rooms/:room_id/:bot_key/messages`.
- Bots bypass CSRF checks but are blocked from every other controller action (`Authentication#deny_bots`).
- Reset a bot key via `PUT /account/bots/:id/key` to revoke leaked credentials.

Example (bot posting plain text):

```sh
curl -X POST https://chat.example.com/rooms/7/42-AbCdE12345/messages \
  -H 'Content-Type: text/plain; charset=utf-8' \
  --data 'Deploy finished in 5m12s'
```

### Common conventions
- `:room_id`, `:message_id`, and `:user_id` are database IDs unless otherwise noted. Avatar and logo endpoints expect signed tokens instead.
- Message deduplication relies on `message[client_message_id]`. The browser generates UUIDs; automated clients should do the same to avoid double posts if a retry occurs.
- Most read endpoints return HTML or Turbo Stream fragments. JSON is only returned by autocomplete and link-unfurling controllers, so plan to parse HTML unless noted otherwise.
- Incremental refresh endpoints accept `since=<milliseconds since epoch>` and reply with `text/vnd.turbo-stream.html`.
- Membership notification preferences (`Membership#involvement`) accept `everything`, `mentions`, `nothing`, or `invisible` (direct rooms only use `everything`/`nothing`).

## Endpoint reference

### Bootstrapping, sign-in, and onboarding
| Method | Path | Description |
| --- | --- | --- |
| GET `/first_run` | Show the initial setup form when no accounts exist.
| POST `/first_run` | Create the first account + admin (`FirstRunsController#create`).
| GET `/join/:join_code` | Render the sign-up form for the active join code.
| POST `/join/:join_code` | Create a user within the current account; redirects to `/` on success.
| GET `/session/new` | Render the login form (also returned on failed logins with 401/429).
| POST `/session` | Authenticate and start a session.
| DELETE `/session` | Sign out and optionally prune a push subscription.
| GET `/session/transfers/:id` | Display the transfer confirmation UI for a signed user token.
| PATCH `/session/transfers/:id` | Complete a transfer link and sign the visitor in if the token is valid.

### Account and user administration
| Method | Path | Description |
| --- | --- | --- |
| GET `/account/edit` | Account profile (name, logo) and member list. Uses geared pagination for long rosters.
| PUT `/account` | Update account name or upload a new logo (`AccountsController#update`).
| GET `/account/users` | Fetch paginated members without bots. Used by the admin roster overlay.
| PATCH `/account/users/:id` | Change a member’s role between `member` and `administrator`.
| DELETE `/account/users/:id` | Deactivate a user (removes memberships, push subscriptions, and sessions).
| GET `/account/bots` | List active bots (name, avatar, webhook URL, bot key).
| POST `/account/bots` | Create a bot with parameters `user[name]`, optional `user[avatar]`, and optional `user[webhook_url]`.
| PATCH `/account/bots/:id` | Update the bot’s profile or webhook target.
| DELETE `/account/bots/:id` | Deactivate the bot account.
| PUT `/account/bots/:bot_id/key` | Rotate the bot key in place.
| POST `/account/join_code` | Regenerate the join code shown on the invite screen.
| GET `/account/logo` | Stream the current logo (PNG) or stock icon. Append `?size=small` for 192×192.
| DELETE `/account/logo` | Remove the custom logo.
| GET `/account/custom_styles/edit` | Show the custom CSS editor.
| PUT `/account/custom_styles` | Save CSS stored as `account[custom_styles]`.

### Users, profile, and avatars
| Method | Path | Description |
| --- | --- | --- |
| GET `/users/:id` | Public profile card for any account member.
| GET `/users/:token/avatar` | Stream a user avatar. `:token` is obtained from `fresh_user_avatar_url` and resolves via `User.from_avatar_token`.
| DELETE `/users/:user_id/avatar` | Remove the signed-in user’s avatar.
| GET `/users/me/profile` | Render the profile editor (name, email, password, bio, avatar).
| PATCH `/users/me/profile` | Update the signed-in user’s profile attributes.
| GET `/users/me/sidebar` | Returns the left sidebar (rooms list) as HTML/Turbo content.
| GET `/users/me/push_subscriptions` | Manage saved Web Push subscriptions.
| POST `/users/me/push_subscriptions` | Upsert a subscription from `{ "push_subscription": { "endpoint": ..., "p256dh_key": ..., "auth_key": ... } }`. Returns `200 OK` or an error Turbo Stream.
| DELETE `/users/me/push_subscriptions/:id` | Remove a stored subscription.
| POST `/users/me/push_subscriptions/:id/test_notifications` | Send a test push via `Users::PushSubscriptions::TestNotificationsController`.

### Room lifecycle and membership
| Method | Path | Description |
| --- | --- | --- |
| GET `/rooms` | Redirect to the last visited room (or welcome screen if none).
| GET `/rooms/:id` | Render a full room timeline. Use `/rooms/:id/@:message_id` to land on a specific message.
| DELETE `/rooms/:id` | Remove a room and broadcast its removal to everyone.
| GET `/rooms/:room_id/messages` | Return a page of 40 messages as HTML. Support `?before=:message_id` and `?after=:message_id`. Responds `204 No Content` when there are no messages in the requested direction.
| POST `/rooms/:room_id/messages` | Create a message. Accepts `message[body]`, `message[attachment]`, and `message[client_message_id]`. Successful posts broadcast Turbo Streams and enqueue bot webhooks.
| GET `/rooms/:room_id/messages/:id` | Show a single message (used for deep links).
| PATCH `/rooms/:room_id/messages/:id` | Update message body/attachment (creator or admins only).
| DELETE `/rooms/:room_id/messages/:id` | Delete a message (creator or admins only).
| GET `/rooms/:room_id/refresh?since=<ms>` | Turbo Stream response with new and updated messages since the timestamp. Uses `Rooms::RefreshesController`.
| GET `/rooms/:room_id/involvement` | Render the bell control for the current membership. Requires room access.
| PUT `/rooms/:room_id/involvement?involvement=<mode>` | Update notification preference. Admin-only for shared rooms.
| POST `/rooms/:room_id/:bot_key/messages` | Bot-only endpoint. Accepts either raw UTF-8 text in the request body or `multipart/form-data` with an `attachment` part.
| GET `/rooms/opens/new` | New open room form.
| POST `/rooms/opens` | Create an open room. Automatically enrolls every active user.
| GET `/rooms/opens/:id/edit` / `PATCH /rooms/opens/:id` | Edit open-room metadata (name).
| GET `/rooms/closeds/new` | New closed room form with pick-list of users.
| POST `/rooms/closeds` | Create a closed room with `user_ids[]`.
| GET `/rooms/closeds/:id/edit` / `PATCH /rooms/closeds/:id` | Update closed room name and membership; include `user_ids[]` to keep membership.
| GET `/rooms/directs/new` | Form for selecting DM participants.
| POST `/rooms/directs` | Find or create a direct room for the provided `user_ids[]` + current user.
| GET `/rooms/directs/:id/edit` | Rename direct rooms (all members are allowed).

### Message boosts
`resources :messages do ... resources :boosts end` creates `/messages/:message_id/boosts`:

| Method | Path | Description |
| --- | --- | --- |
| GET `/messages/:message_id/boosts` | Show the boost drawer for a message.
| POST `/messages/:message_id/boosts` | Add a boost (`boost[content]`) authored by the current user.
| DELETE `/messages/:message_id/boosts/:id` | Remove one of your boosts.

### Bots, automation, and integrations
| Method | Path | Description |
| --- | --- | --- |
| POST `/rooms/:room_id/:bot_key/messages` | Send text or attachments as a bot (see examples below).
| Webhook (outbound) | Configured per bot. Receives JSON payloads whenever a direct message arrives or the bot is @mentioned in shared rooms. See [Bot webhook lifecycle](#bot-webhook-lifecycle).

### Search, autocomplete, and link metadata
| Method | Path | Description |
| --- | --- | --- |
| GET `/searches?q=term` | Render search UI. When `q` is blank, the page shows recent queries from `Current.user.searches`.
| POST `/searches` | Persist a query and redirect to `/searches?q=...`.
| DELETE `/searches/clear` | Clear the signed-in user’s recent searches.
| GET `/autocompletable/users?query=ann&room_id=12` | JSON response listing up to 20 mentionable users. Response schema: `{ name, value (user id), avatar_url, sgid }`.
| POST `/unfurl_link` | Accepts `url` (form field or JSON) and replies with sanitized Open Graph metadata. Only `text/html` content up to 5 MB is fetched; redirects are limited to 10 and private-network hops are blocked.

### Push notifications, presence, and real-time state
| Method | Path | Description |
| --- | --- | --- |
| POST `/users/me/push_subscriptions` | See table above; saves push endpoints so `Room::MessagePusher` can fan out notifications.
| DELETE `/users/me/push_subscriptions/:id` | Remove stored subscription.
| POST `/users/me/push_subscriptions/:id/test_notifications` | Trigger a test push.
| GET `/qr_code/:base64` | Returns an SVG QR code for the decoded URL (`QrCodeController`). Used for mobile login handoffs.
| GET `/cable` | Action Cable WebSocket endpoint (see [Real-time channels](#real-time-channels)). Requires a valid session cookie.

### Files, avatars, and logos
| Method | Path | Description |
| --- | --- | --- |
| GET `/account/logo` | Returns the account logo or a stock icon (PNG/webp variants behind the scenes).
| DELETE `/account/logo` | Deletes the account logo.
| GET `/users/:token/avatar` | Returns a user’s avatar (WebP) or a generated SVG with initials/default bot art.
| DELETE `/users/:user_id/avatar` | Removes the signed-in user’s avatar.
| Message attachments | Uploaded via `message[attachment]` in `multipart/form-data`. The server generates thumbnails/previews for representable blobs.

### Utility endpoints
| Method | Path | Description |
| --- | --- | --- |
| GET `/webmanifest` | Progressive Web App manifest.
| GET `/service-worker` | Service worker JavaScript used for notifications and offline support.
| GET `/up` | Rails health check endpoint used by container orchestrators.

## Bot webhook lifecycle

When a message is created, `MessagesController#create` calls `deliver_webhooks_to_bots`:
- In direct rooms, every bot member receives a webhook for each message.
- In shared rooms, bots are only notified if they were explicitly mentioned via `@mention` or ActionText mention attachments.

Each webhook POST (`Webhook#payload`) looks like this:

```json
{
  "user":    { "id": 3, "name": "Alice" },
  "room":    { "id": 5, "name": "Ops", "path": "/rooms/5/7-AbCdEf123/messages" },
  "message": {
    "id": 987,
    "body": {
      "html": "<div>Deploying now</div>",
      "plain": "Deploying now"
    },
    "path": "/rooms/5/@987"
  }
}
```

- `room.path` already includes the bot key, so you can `POST` back to that URL to reply in-thread.
- `message.path` is the permalink (`GET /rooms/:room_id/@:message_id`).
- The `plain` body removes mentions of the receiving bot for convenience.

### Responding to webhooks
- Reply with HTTP 200 inside **7 seconds**. Timeouts trigger a fallback message (“Failed to respond within 7 seconds”).
- To send a text reply, respond with `Content-Type: text/plain` (or `text/html`) and put the message body in the response. Campfire will post it as the bot and broadcast it.
- To send a file, respond with any MIME type recognized by Rails (`image/png`, `application/pdf`, etc.) and include the binary body. The server saves the blob through Active Storage and posts it as an attachment.
- Non-200 responses are ignored aside from logging.

## Posting messages as a bot
- **Plain text**: send UTF-8 text with `Content-Type: text/plain`. The server wraps it as Action Text content.
- **Attachments**: submit `multipart/form-data` with field name `attachment`. No additional params are necessary.

Examples:

```sh
# Text reply
curl -X POST https://chat.example.com/rooms/5/7-AbCdEf123/messages \
  -H 'Content-Type: text/plain; charset=utf-8' \
  --data 'PR #1024 merged ✅'

# Attachment reply
curl -X POST https://chat.example.com/rooms/5/7-AbCdEf123/messages \
  -F attachment=@diagram.png
```

A successful request returns `201 Created` with a `Location` header pointing to the message permalink.

## Real-time channels
Action Cable runs at `wss://<host>/cable`. Connections are authenticated via the `session_token` cookie (`ApplicationCable::Connection`). Bot keys are not supported over WebSocket.

| Channel | Subscribe parameters | Server → client payloads | Client → server commands |
| --- | --- | --- | --- |
| `RoomChannel` | `{ room_id }` | Turbo Stream broadcasts for message timelines (`turbo_stream_from @room, :messages`). | None.
| `TypingNotificationsChannel` | `{ room_id }` | `{ action: "start"|"stop", user: { id, name } }` telling clients who is typing. | `start`/`stop` (throttled) emitted by the composer via `channel.send({ action: "start" })`.
| `PresenceChannel` | `{ room_id }` | No direct payloads; presence changes indirectly broadcast read receipts. | `present`, `absent`, `refresh`. These update `Membership#connected_at` and broadcast to `ReadRoomsChannel`.
| `ReadRoomsChannel` | none | `{ room_id: <id> }` letting clients clear badges for rooms marked as read elsewhere.
| `UnreadRoomsChannel` | none | `{ roomId: <id> }` whenever a new message arrives so the sidebar can show badges.
| `HeartbeatChannel` | none | No payloads; used purely to detect disconnections so the UI can trigger `/rooms/:room_id/refresh` when coming back online.

## Link unfurling safeguards
`POST /unfurl_link` delegates to `Opengraph::Metadata`. Requests:
- Only fetch `text/html` documents smaller than 5 MB.
- Limit redirects to 10 and block internal IP ranges via `RestrictedHTTP::PrivateNetworkGuard`.
- Rewrite `twitter.com` and `x.com` URLs to `fxtwitter.com` to obtain OG tags.
- Validate that returned image URLs point to allowed content types (`image/jpeg`, `png`, `gif`, `webp`).

## Error handling and rate limits
- Unauthorized visitors are redirected to `/session/new`. API clients should treat a 302 to `/session/new` as a sign that authentication failed or expired.
- Authenticated users without the necessary role receive `403 Forbidden` (e.g., trying to delete another user’s message).
- `POST /session` is the only controller with a baked-in rate limit (10 attempts per 3 minutes). Implement exponential backoff on 429 to avoid lockouts.
- Bots get `403 Forbidden` from every endpoint except `POST /rooms/:room_id/:bot_key/messages`.
- Most CRUD actions raise `422 Unprocessable Entity` if validations fail (e.g., duplicate room name, oversized attachments).

---
Need another entry point? Add a link to this guide in `README.md` under a “Documentation” section so newcomers can find it quickly.
