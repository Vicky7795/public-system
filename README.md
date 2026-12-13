# AI Public Grievance Auto-Classification System (PGRS)

A full-stack public grievance portal with AI-powered complaint classification, SLA monitoring, and real-time updates via Socket.io.

## Architecture (Split Free-Tier Deployment)

To avoid Render's free web-service sleep screen when visitors open the app, the project is split into two free Render services (configured in `render.yaml`):

- **Static Frontend (`pgrs-frontend`)**: React + Vite SPA deployed as a Render **Static Site** (always on, never sleeps), with a rewrite rule (`/* -> /index.html`) for client-side routing (`BrowserRouter`).
- **Backend API (`pgrs-backend`)**: Express 5 + Mongoose 9 + Socket.io API deployed as a Render **Free Web Service**, kept warm with an external `/health` monitor.

---

## Local Development

### Prerequisites
- **Node.js** (v18 or higher)
- **MongoDB** (local instance or MongoDB Atlas connection string)

### Setup
1. Install root (backend) and client dependencies:
   ```bash
   npm install
   npm install --prefix client
   ```
2. Configure environment variables:
   - Copy `server/.env.example` to `server/.env` and fill in `MONGODB_URI`, `JWT_SECRET`, etc.
   - Copy `client/.env.example` to `client/.env` (optional in local dev since Vite proxies `/api` and `/socket.io` to `http://127.0.0.1:5000`, or set `VITE_API_URL=http://localhost:5000` and `VITE_GOOGLE_CLIENT_ID`).
3. Start both frontend and backend concurrently from the repo root:
   ```bash
   npm run dev
   ```
   - **Frontend (Vite):** `http://localhost:3000`
   - **Backend API & Socket.io:** `http://localhost:5000`
   - **Health Check:** `http://localhost:5000/health`

---

## Deployment on Render (Free Plan Only)

### 1. Deploy via Blueprint (`render.yaml`)
1. Push this repository to GitHub.
2. In the Render Dashboard, click **New +** → **Blueprint** and connect your repository.
3. Render will detect `render.yaml` and create two free services:
   - `pgrs-backend` (Node Web Service, `plan: free`, `buildCommand: npm install`, `startCommand: npm start`)
   - `pgrs-frontend` (Static Site, `buildCommand: cd client && npm install && npm run build`, `staticPublishPath: client/dist`)

*(Alternatively, create the two services manually in Render using the same commands and publish path.)*

### 2. Required Environment Variables

#### Backend (`pgrs-backend`)
| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` (set in `render.yaml`) |
| `NODE_OPTIONS` | Yes | `--max-old-space-size=460` (set in `render.yaml` for free tier RAM) |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret key for signing JWT auth tokens |
| `FRONTEND_URL` | Yes | Exact URL of `pgrs-frontend` (e.g. `https://pgrs-frontend.onrender.com`, no trailing slash) for CORS and password-reset links |
| `ADMIN_EMAIL` | Recommended | Email for auto-creating the initial Admin account if none exists |
| `ADMIN_PASSWORD` | Recommended | Password for the initial Admin account (never logged) |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID (required if Google Sign-In is enabled) |
| `OPENAI_API_KEY` | Optional | OpenAI API key for AI complaint routing |
| `DEEPSEEK_API_KEY` | Optional | DeepSeek API key for AI complaint routing |
| `BREVO_API_KEY` | Required (Render Free) | Brevo transactional API key (HTTPS; outbound SMTP ports 25/465/587 do not work on Render's free plan) |
| `EMAIL_FROM` | Required with Brevo | Brevo-verified sender email (e.g. `noreply@yourdomain.com` or `"PGRS <noreply@yourdomain.com>"`) |
| `EMAIL_USER` | Local dev only | Gmail address for local SMTP fallback when `BREVO_API_KEY` is unset (blocked on Render free tier) |
| `EMAIL_PASS` | Local dev only | Gmail App Password for local SMTP fallback (`EMAIL_USER`) |
| `SERVE_CLIENT` | No | Leave unset (only set `'true'` for monolithic single-service deploys) |

#### Frontend (`pgrs-frontend`)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes | Exact URL of `pgrs-backend` (e.g. `https://pgrs-backend.onrender.com`, **no trailing slash**) |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID for citizen Google Sign-In |

> **Note:** After updating `VITE_*` variables on a Render Static Site, trigger a manual redeploy of `pgrs-frontend` so Vite bakes the updated values into `client/dist`.

### 3. Google OAuth Configuration
If using Google Sign-In:
1. Open **Google Cloud Console** → **APIs & Services** → **Credentials**.
2. Edit your OAuth 2.0 Client ID.
3. Add your Render Static Site URL (e.g. `https://pgrs-frontend.onrender.com`) to **Authorized JavaScript origins**.

---

## Keeping the free backend awake

Render free Web Services spin down after 15 minutes of inactivity. To prevent cold starts on the API:

1. Create a free account on **UptimeRobot** (or **cron-job.org**).
2. Add an **HTTP(s)** monitor pointing to your backend's health endpoint:
   ```text
   https://<backend>.onrender.com/health
   ```
3. Set the monitoring interval to **5 minutes** (must be under 15 minutes).
4. Verify `/health` responds with HTTP `200`:
   ```json
   {"status":"UP","database":"CONNECTED"}
   ```
