# IIS Local Hosting

Use IIS as a reverse proxy to the NestJS process. This keeps Swagger, REST, file
uploads, and Socket.IO working through the same IIS URL.

## Prerequisites

- IIS enabled
- IIS URL Rewrite module installed
- IIS Application Request Routing installed
- ARR proxy enabled in IIS Manager
- Node.js installed on the machine
- PostgreSQL reachable from the backend

## Backend Build

From `planify_backend`:

```powershell
npm install
npm run prisma:generate
npm run build
```

Create `.env` from `.env.example` and set at least:

```text
PORT=3000
SWAGGER_ENABLED=true
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/planify?schema=public
JWT_ACCESS_SECRET=change-me-access
JWT_REFRESH_SECRET=change-me-refresh
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
IIS_UPLOAD_ROOT=C:\inetpub\wwwroot\planify_uploads
IIS_UPLOAD_PUBLIC_BASE_URL=http://localhost/planify_uploads
```

Run the app:

```powershell
npm run start:prod
```

For a persistent local service, use a process manager such as `pm2` or Windows
Task Scheduler to run `npm run start:prod` from this folder.

## IIS Site

1. Create a folder for the IIS site, for example:

```text
C:\inetpub\wwwroot\planify_backend
```

2. Copy `iis\web.config` into that folder.
3. In IIS Manager, create a site or application pointing to that folder.
4. Bind it to a local port, for example `http://localhost:8080`.
5. Ensure ARR proxy is enabled.

Requests to IIS will proxy to the Node process on `http://localhost:3000`.

## Swagger

Open:

```text
http://localhost:8080/docs
```

The API itself is under:

```text
http://localhost:8080/api/v1
```

Click **Authorize** in Swagger and paste:

```text
Bearer <access-token>
```

Use the access token returned by `POST /api/v1/auth/google`.

## Flutter Local URLs

Android emulator:

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8080/api/v1 --dart-define=REALTIME_URL=http://10.0.2.2:8080 --dart-define=UPLOAD_MODE=iis
```

Physical device on the same Wi-Fi:

```bash
flutter run --dart-define=API_BASE_URL=http://<your-pc-lan-ip>:8080/api/v1 --dart-define=REALTIME_URL=http://<your-pc-lan-ip>:8080 --dart-define=UPLOAD_MODE=iis
```
