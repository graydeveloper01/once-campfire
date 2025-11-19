# Campfire

Campfire is a web-based chat application. It supports many of the features you'd
expect, including:

- Multiple rooms, with access controls
- Direct messages
- File attachments with previews
- Search
- Notifications (via Web Push)
- @mentions
- API, with support for bot integrations

## Deploying with Docker

Campfire's Docker image contains everything needed for a fully-functional,
single-machine deployment. This includes the web app, background jobs, caching,
file serving, and SSL.

To persist storage of the database and file attachments, map a volume to `/rails/storage`.

To configure additional features, you can set the following environment variables:

- `SSL_DOMAIN` - enable automatic SSL via Let's Encrypt for the given domain name
- `DISABLE_SSL` - alternatively, set `DISABLE_SSL` to serve over plain HTTP
- `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` - set these to a valid keypair to
  allow sending Web Push notifications. You can generate a new keypair by running
  `/script/admin/create-vapid-key`
- `SENTRY_DSN` - to enable error reporting to sentry in production, supply your
  DSN here

For example:

    docker build -t campfire .

    docker run \
      --publish 80:80 --publish 443:443 \
      --restart unless-stopped \
      --volume campfire:/rails/storage \
      --env SECRET_KEY_BASE=$YOUR_SECRET_KEY_BASE \
      --env VAPID_PUBLIC_KEY=$YOUR_PUBLIC_KEY \
      --env VAPID_PRIVATE_KEY=$YOUR_PRIVATE_KEY \
      --env TLS_DOMAIN=chat.example.com \
      campfire

## Running in development

    bin/setup
    bin/rails server

## Documentation

- [Rails backend rebuild guide](docs/backend-rebuild-guide.md) – step-by-step instructions for recreating the core backend (auth, rooms, DMs).
- [Backend rebuild prompts](docs/backend-rebuild-prompts.md) – Codex prompts and validation steps for the backend rebuild.
- [React frontend build guide](docs/frontend-react-guide.md) – how to construct the SPA targeting the rebuilt backend.
- [Frontend React prompts](docs/frontend-react-prompts.md) – task-by-task prompts for the React implementation.
- [Backend API guide](docs/backend-api.md) – authentication flows, endpoints, and webhook behavior for integrations.
- [React migration plan](docs/react-migration-plan.md) – phased roadmap to expose JSON APIs for a React SPA.
- [React migration prompts](docs/react-migration-prompts.md) – ready-to-run Codex prompts for completing each migration task.

## Worth Noting

When you start Campfire for the first time, you’ll be guided through
creating an admin account.
The email address of this admin account will be shown on the login page
so that people who forget their password know who to contact for help.
(You can change this email later in the settings)

Campfire is single-tenant: any rooms designated "public" will be accessible by
all users in the system. To support entirely distinct groups of customers, you
would deploy multiple instances of the application.
