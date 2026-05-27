# Planify Backend

NestJS backend for Planify.

## Responsibilities

- Verify Google ID tokens from the Flutter app
- Verify Firebase Auth ID tokens for Google/Firebase sign-in
- Support backend phone/password registration and login
- Issue backend JWT access and refresh tokens
- Store app data in PostgreSQL with Prisma
- Enforce plan owner/member permissions
- Manage plans, tasks, notes, invites, members, activity, uploads, and notifications
- Broadcast realtime plan updates over Socket.IO
- Send scheduled reminder notifications through Firebase Cloud Messaging
- Upload cover/avatar images to Cloudflare R2
- Record uploaded file metadata in PostgreSQL

## Setup

### Docker

Recommended for local backend testing:

```bash
cp .env.docker.example .env.docker
docker compose up --build
```

This starts:

- PostgreSQL on `localhost:5432`
- Planify API on `localhost:3000`

Swagger:

```text
http://localhost:3000/docs
```

The API container runs `prisma migrate deploy` before starting. For first-time
development before you have migrations, run:

```bash
npm run prisma:migrate
```

Then restart Docker.

### Local Node

```bash
cp .env.example .env
npm install
npm run prisma:migrate
npm run start:dev
```

When running Prisma from Windows/host Node, `.env` must use `localhost`:

```text
DATABASE_URL=postgresql://postgres:password@localhost:5432/planify?schema=public
```

When running Prisma inside Docker, use:

```bash
npm run prisma:migrate:docker
```

Docker uses `.env.docker`, where `DATABASE_URL` must use the Compose service
name `postgres`.

The API is served under `/api/v1`.

Swagger is available at `/docs` when `SWAGGER_ENABLED=true`.

## Authentication

Firebase Auth login:

```text
POST /api/v1/auth/firebase
{
  "idToken": "<firebase-auth-id-token>"
}
```

`POST /api/v1/auth/google` is kept as an alias for clients still using the old
route name, but it now expects a Firebase Auth ID token too.

Phone/password auth:

```text
POST /api/v1/auth/phone/register
{
  "phone": "+84901234567",
  "password": "password123",
  "name": "Planify User"
}

POST /api/v1/auth/phone/login
{
  "phone": "+84901234567",
  "password": "password123"
}
```

Auth responses are shaped through DTOs and return only safe user fields:

```text
id, name, email, phone, avatarUrl, createdAt
```

To verify Firebase Auth tokens, set `FIREBASE_SERVICE_ACCOUNT_JSON` in `.env`.

For IIS local hosting, see [iis/README.md](iis/README.md). The recommended
setup is IIS as a reverse proxy to the Node process so REST, Swagger, uploads,
and Socket.IO all work through the IIS URL.

## Cloudflare R2 Uploads

R2 is the default upload target for app images.

Set these values in `.env`:

```text
STORAGE_DRIVER=r2
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ACCESS_KEY_ID=your-r2-access-key-id
R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
R2_BUCKET=planify-uploads
R2_PUBLIC_BASE_URL=https://pub-your-public-r2-domain.r2.dev
R2_ENDPOINT=
```

Where to get them:

- `R2_ACCOUNT_ID`: Cloudflare Dashboard -> R2 -> Overview, or the account URL.
- `R2_BUCKET`: the bucket name you create in R2.
- `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`: Cloudflare Dashboard -> R2 -> Manage R2 API Tokens -> Create API token.
- `R2_PUBLIC_BASE_URL`: the bucket public `r2.dev` URL or your custom domain.
- `R2_ENDPOINT`: optional; leave empty unless you need to override the default `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`.

Then upload through:

```text
POST /api/v1/uploads/r2
Content-Type: multipart/form-data
Authorization: Bearer <access-token>

file=<image>
kind=PLAN_COVER
planId=<plan-id>
```

Use `kind=AVATAR` for user avatars.

## Local IIS Uploads

For local app testing without R2, configure IIS to serve a folder such as:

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
