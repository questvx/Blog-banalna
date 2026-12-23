# Personal blog

**Banalna i tyle** is a full-stack editorial blog with a dedicated author dashboard. Visitors can browse and search published articles, while the author can manage content and upload images through a protected interface.

## What it does

- Presents published articles with categories, featured content, and individual article pages.
- Provides an author area for creating, editing, filtering, and deleting posts.
- Lets the author edit the hormone mood names, short descriptions, and full text shown to visitors.
- Provides public “O mnie” and “Kontakt” pages; the author can edit the “O mnie” text from the dashboard.
- Supports draft and published post statuses and image uploads.
- Lets the author embed interactive quizzes in posts, with optional images, feedback, and scored personality results.
- Lets the author freely crop source images or save separate, non-destructive crops for large and small post cards; full post pages keep the complete image.
- Keeps public content separate from authenticated editorial operations.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, Vitest, Testing Library, Oxlint |
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Security, Spring Data JPA |
| Database | MySQL, Flyway migrations |
| Authentication | Server-side sessions, CSRF protection |

## Repository structure

```text
backend/   Spring Boot REST API and database migrations
frontend/  React and TypeScript web application
deploy/    VPS deployment and initial-data import script
```

## Deploy to OVHcloud

The production setup uses Docker Compose, Caddy for automatic HTTPS, and GitHub Actions to test and deploy pushes to `main`. The frontend is bound to the VPS loopback interface; only Caddy publishes ports 80 and 443.

### Prepare the VPS and DNS

Install Docker Engine and the Docker Compose plugin on the VPS. Create the application and one-time import directories, owned by the SSH user used by Actions:

```sh
sudo install -d -o "$USER" -g "$USER" /opt/banalna/app /opt/banalna/initial-data
```

The SSH user must also be able to run Docker Compose without an interactive password prompt (for example, add it to the `docker` group and start a new login session).

In the OVH DNS zone, point the `A` records for `banalnaityle.pl` and `www.banalnaityle.pl` to the VPS IPv4 address. Add `AAAA` records only if the VPS has working IPv6. Allow inbound SSH, TCP ports 80 and 443, and optionally UDP 443 in the VPS firewall.

Before the first deployment, create `/opt/banalna/app/.env` on the VPS from `.env.example` and replace every placeholder with strong production values. Set `ACME_EMAIL` to an email address for TLS certificate notices. Keep this file on the VPS; it is excluded from GitHub uploads. Use the same `ADMIN_USERNAME` and `ADMIN_PASSWORD` as the existing author setup if the author should keep the same login.

### Transfer the existing author data before the first deployment

Bootstrap the server `.env` directly from PowerShell before the first deployment:

```powershell
$server = 'YOUR_SSH_USER@YOUR_VPS_IP'
scp .env.example "${server}:/opt/banalna/app/.env.example"
ssh $server 'cp /opt/banalna/app/.env.example /opt/banalna/app/.env && chmod 600 /opt/banalna/app/.env'
ssh -t $server 'nano /opt/banalna/app/.env'
```

Set strong values and save the file. The SQL dump and 46 uploaded images in `pliki autorki/` are intentionally excluded from Git and GitHub Actions. Transfer them directly from the project folder to the VPS over SSH before the first deployment:

```powershell
$source = Join-Path (Get-Location) 'pliki autorki\banalna 10\banalna 10'
scp "$source\banalna.sql" "${server}:/opt/banalna/initial-data/banalna.sql"
scp -r "$source\uploads" "${server}:/opt/banalna/initial-data/"
```

The first deployment imports the dump only when the MySQL database is empty, then copies the images into the persistent uploads volume. It records completion markers outside the application directory. If the database already contains tables, deployment stops rather than overwriting them. Do not remove `/opt/banalna/initial-data` until both import markers exist and the site has been checked.

Public post images and author-dashboard previews are served as cached WebP variants sized for thumbnails (up to 480 px on the longest edge), cards (up to 800 px), or article content (up to 1440 px). Variants are generated on first use in the persistent `uploads/optimized/` subdirectory; originals remain unchanged, and replacing or deleting an original also removes its variants. Bundled hormone illustrations are kept as 400 px WebP assets.

### Configure GitHub Actions

Generate a dedicated SSH key pair for GitHub Actions, add its public key to the VPS user's `~/.ssh/authorized_keys`, and save the private key as a repository secret. Add these repository Actions secrets:

| Secret | Value |
| --- | --- |
| `OVH_HOST` | VPS IP address or SSH hostname |
| `OVH_USER` | SSH user that owns `/opt/banalna/` |
| `SSH_PRIVATE_KEY` | Dedicated private SSH key for Actions |
| `SSH_KNOWN_HOSTS` | Verified SSH host-key line for `OVH_HOST` |

Verify the VPS SSH host-key fingerprint using the OVH console before saving it as `SSH_KNOWN_HOSTS`. Merge the changes into `main` to run tests and deploy. Later pushes to `main` automatically rebuild and update the app; the database and uploaded images remain in Docker volumes. Do not run `docker compose down -v`, which deletes those volumes.

The site will be available at `https://banalnaityle.pl`; `www.banalnaityle.pl` redirects to the main domain. Back up the MySQL database and uploaded files separately on a regular schedule; Docker volumes protect against container rebuilds, not VPS or disk failure.

## Run locally

### Run with Docker Compose

Install and start Docker Desktop, then open PowerShell in the repository root:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and replace all placeholder passwords. Compose builds the backend and frontend from the source files included in the extracted ZIP. An internet connection is required to download Docker base images and application dependencies if they are not already available locally. Start or update the blog with:

```powershell
docker compose up --build -d
```

Open `http://localhost:8088`; the author dashboard is at `http://localhost:8088/autorka`. Sign in using `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `.env`. MySQL and the backend are private to the Compose network; only the frontend is published to the host.

Stop the containers without removing saved posts or uploaded images:

```powershell
docker compose down
```

The database and uploaded images are kept in Docker volumes. Rebuilding the application containers does not remove or overwrite those volumes. The Compose project name is fixed so extracting this branch's ZIP under a different folder name won't silently create a new database or uploads volume. To keep using an author's existing posts and images, keep the same `.env` and use the default project name with `docker compose up --build -d`; do not pass a different `-p` name or use `docker compose down -v`.

### Run a separate version without replacing the existing one

To test a new version alongside the current one, start it with a different Compose project name and host port in PowerShell:

```powershell
$env:APP_PORT = '8089'
docker compose -p blog-banalna-v2 up --build -d
Remove-Item Env:APP_PORT
```

Open `http://localhost:8089`. The different project name gives this version its own containers, database volume, and uploads volume; the existing version and its data are left in place. The new database starts empty: copying existing posts or uploads requires a separate backup and restore. Stop only this version with:

```powershell
docker compose -p blog-banalna-v2 down
```

Do not add `-v` if you want to keep its data. To update the existing version instead, continue using `docker compose up --build -d` without `-p`; it will keep using the existing project's volumes.

If this version was originally started with a custom project name such as `blog-banalna-v2`, keep using that same name when updating from a new ZIP:

```powershell
$env:APP_PORT = '8089'
docker compose -p blog-banalna-v2 up --build -d
Remove-Item Env:APP_PORT
```

Changing the project name does not delete the old volumes, but Compose will attach a different (possibly empty) database and uploads volume.

### Prerequisites

- JDK 21 and Maven
- Node.js and npm
- MySQL with a database named `banalna`

### 1. Start the backend

Create the database and a MySQL user with access to it, then open a PowerShell terminal in `backend/`:

```powershell
$env:DB_URL = 'jdbc:mysql://localhost:3306/banalna'
$env:DB_USERNAME = 'banalna'
$env:DB_PASSWORD = 'your_database_password'
$env:ADMIN_USERNAME = 'author'
$env:ADMIN_PASSWORD = 'choose_a_strong_password'
$env:SESSION_COOKIE_SECURE = 'false'
mvn spring-boot:run
```

Flyway applies the database migrations on startup. The API is available at `http://localhost:8080`; check `http://localhost:8080/api/health` to verify it is running.

### 2. Start the frontend

Open another PowerShell terminal in `frontend/`:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite (by default `http://localhost:5173`). The Vite development server proxies `/api` and `/uploads` to the backend at `http://localhost:8080`. The author dashboard is available at `/autorka` and uses the credentials configured for the backend.

## Useful commands

Run these from their respective directories:

```powershell
# backend/
mvn test
```

```powershell
# frontend/
npm run lint
npm run build
npm test
npm run test:watch
npm run test:coverage
npm run preview
```

Frontend tests run in jsdom and cover key visitor flows, author login, post CRUD and filtering, hero-message and horoscope editors, safe post content, image uploads/scaling/cropping, and teaser behavior. `npm run test:coverage` prints a coverage summary and creates an HTML report in `frontend/coverage/`.

### Ankiety we wpisach

W edytorze wpisu wybierz „Stwórz ankietę”. Dodaj pytania i odpowiedzi, opcjonalny wstęp, zdjęcia oraz reakcje po odpowiedziach. Adresy zdjęć można skopiować z zakładki „Wgrane zdjęcia”. Opcjonalnie dodaj wyniki końcowe i przypisz każdą odpowiedź do jednego z nich: każda wybrana odpowiedź daje punkt, a w razie remisu wygrywa wynik wskazany najpóźniej. Skopiuj znacznik ankiety i wklej go w treść wpisu; podgląd wpisu pozwala ją przetestować przed publikacją.

## Configuration

The backend reads configuration from environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_URL` | `jdbc:mysql://localhost:3306/banalna` | MySQL connection URL |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | empty | MySQL password |
| `ADMIN_USERNAME` | unset | Required author account username |
| `ADMIN_PASSWORD` | unset | Required author account password |
| `PORT` | `8080` | Backend HTTP port |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed frontend origin for CORS |
| `SESSION_COOKIE_SECURE` | `false` | Enables the secure session-cookie flag |
| `UPLOAD_DIR` | `uploads` | Directory for uploaded images |

For production, use HTTPS, set `SESSION_COOKIE_SECURE=true`, provide secrets through the deployment environment, and store uploads on persistent storage. The frontend can target a custom API base URL with `VITE_API_URL`.

## Preview photos: User interface
<img width="1899" height="923" alt="image" src="https://github.com/user-attachments/assets/69cd9478-424c-4a39-9fee-cb6ec6a6f165" />
<img width="1901" height="941" alt="image" src="https://github.com/user-attachments/assets/930e1e55-9ea0-497e-9d5e-577d92c3d7de" />

## Preview photos: Author interface
<img width="1913" height="940" alt="image" src="https://github.com/user-attachments/assets/601a359f-9c1b-4230-99b3-1d1361bb9bec" />
<img width="1915" height="939" alt="image" src="https://github.com/user-attachments/assets/cc86ce6b-baba-43b0-b29f-c495fd405a25" />
