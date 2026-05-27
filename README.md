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
