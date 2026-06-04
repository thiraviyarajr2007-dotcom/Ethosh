# Ethosh AI — Production Readiness Checklist

## 1. Environment & Secrets

- [x] Set `GROQ_API_KEY` in Vercel dashboard — production-grade key from https://console.groq.com
- [x] Verify `.env` is in `.gitignore` (it is) — do NOT commit real keys
- [x] `.env.example` cleaned — stale `GEMINI_API_KEY` and `VITE_GOOGLE_CLIENT_ID` removed
- [ ] Optionally rotate any exposed keys if they appeared in public repos or logs

## 2. Vercel Deployment

- [x] `vercel.json` updated with SPA rewrite rules (`"rewrites": [{"source": "/(.*)", "destination": "/index.html"}]`)
- [ ] Verify Vercel project is linked (`vercel link`) and has correct `NODE_ENV=production`
- [ ] Run `vercel --prod` to deploy
- [ ] Test live SPA route reload (e.g., navigate to any tab and refresh — must serve `index.html`)
- [ ] Confirm `/api/chat` responds `200` with streaming text on POST

## 3. Build & CI

- [x] `npm run lint` → 0 errors
- [x] `npm run build` → 0 errors
- [x] `@types/react` added as devDependency (was missing, causing 7+ TS errors in ErrorBoundary)
- [x] Unused deps removed: `express`, `dotenv`, `@types/express`
- [x] `groq-sdk` added as dependency for `/api/chat` serverless function

## 4. Security

- [x] `GROQ_API_KEY` only exists on Vercel (server-side), never in client bundle
- [x] `GEMINI_API_KEY` removed from `.env.example` — previously hardcoded
- [ ] Add Firestore Security Rules:
  - Allow read/write **only** to authenticated user's own documents: `request.auth.uid == resource.data.userId`
  - Deny all anonymous access
- [ ] Rate-limit `/api/chat` (Vercel Pro or middleware) to prevent abuse
- [ ] Add input length validation to `/api/chat` — prevent oversized requests

## 5. Performance

- [x] Code-split `InsightsPanel` and `ProfileSettings` with `React.lazy()`
- [x] Extracted `firebase/app`, `firebase/auth`, `firebase/firestore` into separate chunk via `manualChunks`
- [x] Main bundle reduced from ~1.7 MB → 699 kB (firebase split to 607 kB separate chunk)
- [ ] Further optimize `InsightsPanel` chunk (438 kB) — it includes Recharts; lazy that too if not immediately visible

## 6. Monitoring & Error Handling

- [x] `ErrorBoundary` component created and wrapping `<App />` in `main.tsx`
- [x] `handleFirestoreError` no longer throws (logs only) — prevents unhandled rejections
- [ ] Add a production error logger (Sentry, Datadog, or Vercel Logs)
- [ ] Monitor `/api/chat` failure rate via Vercel Analytics

## 7. SEO & Meta

- [x] `index.html` title: "Ethosh AI"
- [x] `<meta name="description">` added
- [x] OG meta tags added (`og:title`, `og:description`, `og:type`)

## 8. UX Edge Cases

- [x] Offline banner in App (`navigator.onLine` listener) — yellow bar when disconnected
- [x] WellnessChat button disabled while loading — prevents double-submit
- [ ] Test with **no habits created** — InsightsPanel should handle empty state gracefully
- [ ] Test **Firestore offline** — no user-facing offline banner specific to Firestore; general network banner exists
- [ ] Test **long message** in WellnessChat — input has no `maxLength` (consider adding one)
- [ ] Test **logout + login as different user** — verify Firestore listeners don't leak stale data

## 9. Accessibility

- [ ] `SidebarItem` buttons use `<button>` with `id` — good
- [ ] `IntegrationCard` uses `role="button"` — but missing `tabIndex` and `onKeyDown` for keyboard users
- [ ] `AlertItem` in InsightsPanel is a clickable `<div>` without `role="button"` / `tabIndex` / `onKeyDown`
- [ ] Add `aria-label` to icon-only buttons (e.g., ActivityLogger FAB)

## 10. Pre-Launch Verification

- [ ] `npm ci` clean install from lockfile
- [ ] `npm run lint` → 0 errors
- [ ] `npm run build` → 0 errors
- [ ] Deploy to Vercel preview URL: test every button, tab, auth flow, AI chat
- [ ] Test on **mobile** viewport (375px width)
- [ ] Test on **slow 3G** network

## 11. Post-Launch

- [ ] Check Vercel Logs for serverless function cold starts or crashes
- [ ] Check Firebase Console for unexpected read/write volume
- [ ] Set real `GROQ_API_KEY` in Vercel production environment (both preview and production)
