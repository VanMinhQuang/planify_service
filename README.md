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

Logging/performance notes live in
[PERFORMANCE_AND_LOGGING_README.md](PERFORMANCE_AND_LOGGING_README.md).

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

## Demo Dump Data

Migration `20260530090000_add_plan_likes_and_demo_data` inserts local demo data
for feed, comments, likes, members, and calendar testing.

Apply migrations:

```bash
npx prisma migrate deploy
```

or with Docker:

```bash
docker compose up --build
```

Seeded users:

| ID                | Name           | Phone        | Password      | Note                             |
| ----------------- | -------------- | ------------ | ------------- | -------------------------------- |
| `demo-user-alice` | Alice Planner  | `0919123124` | `password123` | Owns public Da Lat plan.         |
| `demo-user-bob`   | Bob Traveler   | `0919123125` | `password123` | Owns friends-only birthday plan. |
| `demo-user-cara`  | Cara Organizer | `0919123126` | `password123` | Owns private weekly plan.        |

Login through Swagger/mobile:

```text
POST /api/v1/auth/phone/login
{
  "phone": "0919123124",
  "password": "password123"
}
```

Use Alice to test public feed + Bob friendship. Use Bob to test editor access on
Alice's Da Lat plan. Use Cara to test private plan/calendar behavior.

Seeded plans:

| ID                   | Plan            | Owner | Visibility | Feed | Likes | Comments |
| -------------------- | --------------- | ----- | ---------- | ---- | ----: | -------: |
| `demo-plan-dalat`    | Da Lat Weekend  | Alice | `PUBLIC`   | yes  |     2 |        1 |
| `demo-plan-birthday` | Birthday Picnic | Bob   | `FRIENDS`  | yes  |     1 |        1 |
| `demo-plan-weekly`   | Weekly Reset    | Cara  | `PRIVATE`  | no   |     0 |        0 |

Seeded relationships:

- Alice and Bob are accepted friends.
- Bob sent Cara a pending friend request.
- Bob is `EDITOR` on Da Lat Weekend.
- Alice is `VIEWER` on Birthday Picnic.

Alternative: if you want to test with your own registered phone user, copy the
returned `user.id`, then attach that user to demo data.

Example local SQL:

```sql
-- Replace <your-user-id> with the logged-in user id from auth response.

INSERT INTO plan_members (id, plan_id, user_id, role, joined_at)
VALUES (
  'local-member-dalat-<your-user-id>',
  'demo-plan-dalat',
  '<your-user-id>',
  'EDITOR',
  CURRENT_TIMESTAMP
)
ON CONFLICT (plan_id, user_id) DO NOTHING;

INSERT INTO friendships (
  id,
  requester_id,
  addressee_id,
  status,
  created_at,
  updated_at
)
VALUES (
  'local-friend-bob-<your-user-id>',
  '<your-user-id>',
  'demo-user-bob',
  'ACCEPTED',
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
)
ON CONFLICT (requester_id, addressee_id) DO NOTHING;
```

After that:

- `GET /api/v1/plans` shows joined Da Lat plan.
- `GET /api/v1/feed` shows Da Lat and Bob's friends-only birthday plan.
- `POST /api/v1/plans/demo-plan-dalat/likes` lets current user like Da Lat.
- `POST /api/v1/plans/demo-plan-dalat/comments` lets current user comment.
- Calendar uses `GET /plans`, so it shows joined plans only.

## API Reference

Base URL:

```text
http://localhost:3000/api/v1
```

All endpoints below need `Authorization: Bearer <access-token>` unless marked
public.

### Cursor Paging

List endpoints return cursor-paged data:

```json
{
  "items": [],
  "pageInfo": {
    "limit": 20,
    "nextCursor": "last-item-id",
    "hasNextPage": true,
    "totalCount": 128
  }
}
```

First page:

```text
GET /api/v1/feed?limit=20
```

Next page:

```text
GET /api/v1/feed?limit=20&cursor=last-item-id
```

Rules:

- `limit` defaults to `20`.
- `limit` must be between `1` and `50`.
- `cursor` is the last item `id` from the previous response.
- Use `pageInfo.nextCursor` only when `pageInfo.hasNextPage=true`.
- `pageInfo.totalCount` is the total matching rows for the current filters,
  not just current page size.

Paged endpoints:

```text
GET /feed
GET /plans
GET /notifications
GET /plans/:planId/tasks
GET /plans/:planId/notes
GET /plans/:planId/comments
GET /plans/:planId/activity
```

Cursor paging is different from `page/pageSize`: it continues after a known
item id, so feed/notifications/comments avoid missing or duplicated rows when
new rows are added while the user scrolls.

### Auth

| Method  | Path                   | Purpose                                                               |
| ------- | ---------------------- | --------------------------------------------------------------------- |
| `POST`  | `/auth/firebase`       | Login/register with Firebase Auth ID token. Backend returns JWT pair. |
| `POST`  | `/auth/google`         | Legacy alias for Firebase Auth token login.                           |
| `POST`  | `/auth/phone/register` | Create user with phone + password.                                    |
| `POST`  | `/auth/phone/login`    | Login with phone + password.                                          |
| `POST`  | `/auth/refresh`        | Exchange refresh token for new access token.                          |
| `POST`  | `/auth/logout`         | Clear stored refresh token.                                           |
| `GET`   | `/me`                  | Get current user profile.                                             |
| `PATCH` | `/me`                  | Update current user name/avatar.                                      |

### Plans

| Method   | Path                     | Purpose                                                                        |
| -------- | ------------------------ | ------------------------------------------------------------------------------ | ------- | --------------------------- | ----- | ---- | ---------- |
| `GET`    | `/plans`                 | Cursor-paged list of own + joined plans. Supports `status=upcoming             | past    | archived`, `category=TRAVEL | EVENT | WORK | PERSONAL`. |
| `POST`   | `/plans`                 | Create plan. Supports `visibility=PRIVATE                                      | FRIENDS | PUBLIC`and`isSharedToFeed`. |
| `GET`    | `/plans/:planId`         | Get plan detail if user can view it.                                           |
| `PATCH`  | `/plans/:planId`         | Update plan. Owner can change privacy/archive/feed; editor can update content. |
| `DELETE` | `/plans/:planId`         | Soft-delete plan. Owner only.                                                  |
| `POST`   | `/plans/:planId/archive` | Archive plan. Owner only.                                                      |
| `POST`   | `/plans/:planId/restore` | Restore archived plan. Owner only.                                             |

Plan privacy:

| Visibility | Who can view                                 |
| ---------- | -------------------------------------------- |
| `PRIVATE`  | Owner + members only.                        |
| `FRIENDS`  | Owner + members + accepted friends of owner. |
| `PUBLIC`   | Any authenticated user.                      |

Plan member roles:

| Role     | Power                                                             |
| -------- | ----------------------------------------------------------------- |
| `OWNER`  | Full control: delete, archive, privacy, feed share, member roles. |
| `EDITOR` | Edit plan content, tasks, notes.                                  |
| `VIEWER` | View and comment only.                                            |

### Tasks

| Method   | Path                           | Purpose                                                      |
| -------- | ------------------------------ | ------------------------------------------------------------ |
| `GET`    | `/plans/:planId/tasks`         | Cursor-paged list of tasks if user can view plan.            |
| `POST`   | `/plans/:planId/tasks`         | Create task. Editor/owner only.                              |
| `PATCH`  | `/plans/:planId/tasks/:taskId` | Update task title/done/assignee/due date. Editor/owner only. |
| `DELETE` | `/plans/:planId/tasks/:taskId` | Delete task. Editor/owner only.                              |

### Notes

| Method   | Path                           | Purpose                                           |
| -------- | ------------------------------ | ------------------------------------------------- |
| `GET`    | `/plans/:planId/notes`         | Cursor-paged list of notes if user can view plan. |
| `POST`   | `/plans/:planId/notes`         | Create note. Editor/owner only.                   |
| `PATCH`  | `/plans/:planId/notes/:noteId` | Update note. Editor/owner only.                   |
| `DELETE` | `/plans/:planId/notes/:noteId` | Delete note. Editor/owner only.                   |

### Members + Invites

| Method   | Path                                  | Purpose                                                 |
| -------- | ------------------------------------- | ------------------------------------------------------- |
| `GET`    | `/plans/:planId/members`              | List plan members. Members only.                        |
| `DELETE` | `/plans/:planId/members/:userId`      | Remove member. Owner only.                              |
| `PATCH`  | `/plans/:planId/members/:userId/role` | Change member role to `EDITOR` or `VIEWER`. Owner only. |
| `POST`   | `/plans/:planId/leave`                | Leave joined plan. Owner cannot leave own plan.         |
| `POST`   | `/plans/:planId/invites`              | Create invite link/code. Owner only.                    |
| `GET`    | `/invites/:code`                      | Preview invite target.                                  |
| `POST`   | `/invites/:code/join`                 | Join plan from invite.                                  |

### Social Feed

| Method | Path    | Purpose                                                                               |
| ------ | ------- | ------------------------------------------------------------------------------------- |
| `GET`  | `/feed` | Cursor-paged list of shared feed plans from self, joined plans, and accepted friends. |

Feed only returns plans where `isSharedToFeed=true`. Calendar/my-plans should use
`GET /plans`, not `/feed`.

### Friends

| Method  | Path                           | Purpose                                                       |
| ------- | ------------------------------ | ------------------------------------------------------------- |
| `GET`   | `/friends`                     | List current user's friend requests and accepted friendships. |
| `POST`  | `/friends/requests`            | Send friend request to `addresseeId`.                         |
| `PATCH` | `/friends/requests/:id/accept` | Accept incoming friend request.                               |
| `PATCH` | `/friends/requests/:id/reject` | Reject incoming friend request.                               |

### Profiles + Search

| Method | Path                     | Purpose                                                    |
| ------ | ------------------------ | ---------------------------------------------------------- |
| `GET`  | `/users/search?q=term`   | Search users by name, email, or phone.                     |
| `GET`  | `/users/:userId/profile` | Get safe profile, friend status, and visible shared plans. |

### Comments

| Method   | Path                                       | Purpose                                                                                                                         |
| -------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/plans/:planId/comments`                  | Cursor-paged list of top-level comments with nested one-level replies, like counts, reply counts, and current-user liked state. |
| `POST`   | `/plans/:planId/comments`                  | Add text comment, or reply with `parentCommentId`.                                                                              |
| `DELETE` | `/plans/:planId/comments/:commentId`       | Delete own comment, or owner deletes any comment on own plan.                                                                   |
| `POST`   | `/plans/:planId/comments/:commentId/likes` | Like a comment or reply.                                                                                                        |
| `DELETE` | `/plans/:planId/comments/:commentId/likes` | Unlike a comment or reply.                                                                                                      |

Replies are one level deep. A reply cannot be replied to.

### Likes

| Method   | Path                   | Purpose                                               |
| -------- | ---------------------- | ----------------------------------------------------- |
| `GET`    | `/plans/:planId/likes` | Get `{ likedByMe, likeCount }` if user can view plan. |
| `POST`   | `/plans/:planId/likes` | Like plan from feed/detail.                           |
| `DELETE` | `/plans/:planId/likes` | Remove current user's like.                           |

Feed/profile/detail responses include `_count.comments` and `_count.likes`.
Feed/detail also include filtered `likes`; if array has one row, current user
liked that plan.

### Activity + Notifications

| Method  | Path                                  | Purpose                                                    |
| ------- | ------------------------------------- | ---------------------------------------------------------- |
| `GET`   | `/plans/:planId/activity`             | Cursor-paged plan activity timeline if user can view plan. |
| `GET`   | `/notifications`                      | Cursor-paged list of current user's notifications.         |
| `PATCH` | `/notifications/:notificationId/read` | Mark notification as read.                                 |
| `GET`   | `/notification-preferences`           | Get notification settings.                                 |
| `PATCH` | `/notification-preferences`           | Update notification settings.                              |
| `POST`  | `/device-tokens`                      | Register FCM/APNs device token for push.                   |

### Uploads

| Method | Path           | Purpose                          |
| ------ | -------------- | -------------------------------- |
| `POST` | `/uploads/r2`  | Upload file to Cloudflare R2.    |
| `POST` | `/uploads/iis` | Upload file to local IIS folder. |

Multipart fields:

```text
file=<image>
kind=PLAN_COVER|AVATAR
planId=<plan-id>    # needed for PLAN_COVER
```

### Realtime Events

Socket.IO auth uses backend JWT:

```text
auth: { token: "<access-token>" }
```

Client joins plan room:

```text
emit "plan:join" { "planId": "<plan-id>" }
```

Server emits:

```text
plan:updated
plan:liked
plan:unliked
task:created
task:updated
task:deleted
note:created
note:updated
note:deleted
member:joined
member:removed
member:updated
activity:created
feed:plan_shared
comment:created
comment:reply_created
comment:deleted
comment:liked
comment:unliked
friend:request_created
friend:request_accepted
```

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

To verify Firebase Auth tokens and send FCM notifications, configure Firebase
Admin with one of these options:

```text
FIREBASE_SERVICE_ACCOUNT_PATH=C:\path\to\firebase-service-account.json
```

or paste the service-account JSON into one line:

```text
FIREBASE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"..."}
```

For Docker, either set `FIREBASE_SERVICE_ACCOUNT_JSON` in `.env.docker`, or
mount the JSON file into the container and set `FIREBASE_SERVICE_ACCOUNT_PATH`
to that container path.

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
