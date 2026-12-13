# Render Split Deployment Guide (Free Plan)

This project deploys as **two free services** on Render:
1. **Backend (`pgrs-backend`)** — Render **Web Service** (Node, Free instance type)
2. **Frontend (`pgrs-frontend`)** — Render **Static Site** (Free, always on, never sleeps)

---

## 1. Exact Render Service Settings

### Service 1: Backend (Web Service)
| Setting | Value |
| --- | --- |
| **Service Type** | Web Service |
| **Name** | `pgrs-backend` |
| **Runtime** | `Node` |
| **Instance Type** | `Free` |
| **Build Command** | `npm install` |
| **Start Command** | `npm start` |
| **Health Check Path** | `/health` |

### Service 2: Frontend (Static Site)
| Setting | Value |
| --- | --- |
| **Service Type** | Static Site |
| **Name** | `pgrs-frontend` |
| **Instance Type** | `Free` (Static Sites are always free) |
| **Build Command** | `cd client && npm install && npm run build` |
| **Publish Directory** | `client/dist` |
| **Rewrite Rule** | Source: `/*` → Destination: `/index.html` (Action: `Rewrite`) |

*(Both services are also pre-configured in `render.yaml` if deploying via Render Blueprint.)*

---

## 2. Environment Variables

### Backend (`pgrs-backend`)
| Variable | Required? | What to enter |
| --- | --- | --- |
| `NODE_ENV` | Required | `production` |
| `NODE_OPTIONS` | Recommended | `--max-old-space-size=460` |
| `MONGODB_URI` | Required | MongoDB Atlas connection string (`mongodb+srv://...`) |
| `JWT_SECRET` | Required | A long random secret string for signing login tokens |
| `FRONTEND_URL` | Required | Exact Render Static Site URL, **no trailing slash** (e.g. `https://pgrs-frontend.onrender.com`) |
| `ADMIN_EMAIL` | Recommended | Email address for auto-creating the initial Admin account |
| `ADMIN_PASSWORD` | Recommended | Strong password (12+ chars) for the initial Admin account |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth Client ID ending in `.apps.googleusercontent.com` (needed for Google Sign-In) |
| `OPENAI_API_KEY` | Optional | OpenAI API key for AI complaint classification |
| `DEEPSEEK_API_KEY` | Optional | DeepSeek API key for AI complaint classification |
| `BREVO_API_KEY` | Required (Render Free) | Brevo transactional email API key (HTTPS port 443; SMTP ports 25/465/587 are blocked on Render's free plan) |
| `EMAIL_FROM` | Required with Brevo | Verified sender address in Brevo (e.g. `noreply@yourdomain.com` or `"PGRS <noreply@yourdomain.com>"`) |
| `EMAIL_USER` | Local dev only | Gmail address for local SMTP fallback when `BREVO_API_KEY` is unset (does **not** work on Render free tier) |
| `EMAIL_PASS` | Local dev only | 16-character Gmail App Password for local SMTP fallback (`EMAIL_USER`) |

### Frontend (`pgrs-frontend`)
| Variable | Required? | What to enter |
| --- | --- | --- |
| `VITE_API_URL` | Required | Exact Render Backend URL, **no trailing slash and no `/api`** (e.g. `https://pgrs-backend.onrender.com`) |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Same Google OAuth Client ID ending in `.apps.googleusercontent.com` as `GOOGLE_CLIENT_ID` |

---

## 3. Recommended Setup Order

1. **Create the backend (`pgrs-backend`) first:**
   - Create the Web Service using the settings above and fill in `NODE_ENV`, `NODE_OPTIONS`, `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and any optional keys.
   - Leave `FRONTEND_URL` temporary (or blank) for now and deploy.
2. **Copy the backend URL:**
   - Once created, copy the backend URL from the top of `pgrs-backend` (e.g. `https://pgrs-backend.onrender.com`).
3. **Create the frontend (`pgrs-frontend`):**
   - Create the Static Site with the settings above, add the `/* -> /index.html` Rewrite rule under **Redirects/Rewrites**, and set `VITE_API_URL` to the backend URL you just copied (plus `VITE_GOOGLE_CLIENT_ID` if using Google Login).
   - Deploy and copy the new frontend URL (e.g. `https://pgrs-frontend.onrender.com`).
4. **Set `FRONTEND_URL` on the backend:**
   - Open `pgrs-backend` → **Environment** → set `FRONTEND_URL` to the frontend URL → **Save Changes**.
5. **Redeploy the frontend:**
   - Open `pgrs-frontend` → **Manual Deploy** → **Deploy latest commit** (if you added/updated any `VITE_*` variable after the first build).

---

## 4. Important Notes

- **Email on Render Free Plan (Use Brevo HTTPS API):** Render's free tier blocks outbound SMTP ports (`25`, `465`, `587`), so `nodemailer` + Gmail SMTP will fail on Render. Set `BREVO_API_KEY` and a Brevo-verified `EMAIL_FROM` on `pgrs-backend` to send OTP and password-reset emails over HTTPS (`443`).
- **No trailing slashes:** Neither `FRONTEND_URL` nor `VITE_API_URL` should end with `/`, and `VITE_API_URL` must **not** include `/api`.
- **`VITE_*` variables require a rebuild:** Vite embeds `VITE_*` variables at build time. Anytime you add or change `VITE_API_URL` or `VITE_GOOGLE_CLIENT_ID`, trigger **Manual Deploy → Deploy latest commit** on `pgrs-frontend`.
- **MongoDB Atlas Network Access:** Render free servers use dynamic IPs. In MongoDB Atlas → **Network Access**, allow **`0.0.0.0/0`** so `pgrs-backend` can connect.
- **Google OAuth Authorized JavaScript origins:** In Google Cloud Console → **APIs & Services → Credentials** → your OAuth 2.0 Client ID, add your Render Static Site URL (e.g. `https://pgrs-frontend.onrender.com`) under **Authorized JavaScript origins**.

---

## 5. Keep the Free Backend Awake

Render free Web Services sleep after 15 minutes with no traffic. Prevent cold starts with a free external pinger:

1. Create a free account at [UptimeRobot](https://uptimerobot.com).
2. Click **+ Add New Monitor**:
   - **Monitor Type:** `HTTP(s)`
   - **URL:** `https://<backend>/health` (for example `https://pgrs-backend.onrender.com/health`)
   - **Monitoring Interval:** **5 minutes**
3. Save the monitor. A healthy backend returns HTTP `200` with `{"status":"UP","database":"CONNECTED"}`.
