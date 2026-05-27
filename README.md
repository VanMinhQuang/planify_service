# Planify Backend

NestJS backend for Planify.

## Responsibilities

- Verify Google ID tokens from the Flutter app
- Issue backend JWT access and refresh tokens
- Store app data in PostgreSQL with Prisma
- Enforce plan owner/member permissions
- Manage plans, tasks, notes, invites, members, activity, uploads, and notifications
- Broadcast realtime plan updates over Socket.IO
- Send scheduled reminder notifications through Firebase Cloud Messaging
- Record Firebase Storage upload metadata

## Setup

```bash
cp .env.example .env
npm install
npm run prisma:migrate
npm run start:dev
```

The API is served under `/api/v1`.

Swagger is available at `/docs` when `SWAGGER_ENABLED=true`.

For IIS local hosting, see [iis/README.md](iis/README.md). The recommended
setup is IIS as a reverse proxy to the Node process so REST, Swagger, uploads,
and Socket.IO all work through the IIS URL.

## Local IIS Uploads

For local app testing without Firebase Storage, configure IIS to serve a folder
such as:

```text
C:\inetpub\wwwroot\planify_uploads
```

Set these values in `.env`:

```text
IIS_UPLOAD_ROOT=C:\inetpub\wwwroot\planify_uploads
IIS_UPLOAD_PUBLIC_BASE_URL=http://localhost/planify_uploads
```

Then upload through:

```text
POST /api/v1/uploads/iis
Content-Type: multipart/form-data
Authorization: Bearer <access-token>

file=<image>
kind=PLAN_COVER
planId=<plan-id>
```

For Android emulator testing, use a public base URL reachable from the emulator,
for example `http://10.0.2.2/planify_uploads` if IIS is on the host machine.
