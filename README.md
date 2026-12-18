# Parth Panchal · Beyond the Code

An interactive developer portfolio with a procedural studio, four case studies, and a Developer Lab.

## Local development

Use Node.js 20.9 or newer. Install the locked dependencies and start Next.js.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Drag across the studio to orbit, choose a camera shot, or use Studio controls to operate the lamp, tower and keyboard. On desktop, the camera follows a scroll-driven path. Dragging or choosing a shot gives you control until you select **Follow scroll**. Studio controls also offers **Auto**, **High**, and **Performance** graphics modes. A manual preference persists in the browser. Performance uses lower rendering detail and the HTML architecture and stack previews. The three monitors lead to Selected work, Technology stack and About. Press Ctrl+K or Command+K to find a section, project or contact action.

## Content and assets

Edit personal details, current roles, project information and skills in [lib/portfolio.ts](lib/portfolio.ts). The expanded case-study copy and conceptual workflow diagrams live in [lib/case-studies.ts](lib/case-studies.ts). Project images live under [public/projects](public/projects). Each project uses an approved public page capture. The project artwork also uses cropped details of those same images. The process overlays are labeled as conceptual. The college image shows the public sign-in screen. Replace it if an approved screenshot containing sanitized demo data becomes available.

The studio geometry, textures, materials, lights and camera controls live in [components/studio](components/studio). The fallback image is a render of the same scene. The studio and desktop technology constellation load when they approach the viewport and draw on demand. Decorative 3D scenes share one visible rendering slot. Engineering includes an interactive six-layer architecture and a conceptual record-request trace. HTML controls and fallbacks expose the same layer details on smaller screens and when WebGL is unavailable.

## Developer Lab

The terrain experiment edits a Three.js height field in real time, has a wireframe view, and offers a 2D cross-section of the same field when WebGL is unavailable. The request inspector sends a real request to `GET /api/lab/requests`, which serves two synthetic records and returns HTTP 200, 404 or 422. The review experiment uses a local state machine to demonstrate changes and approvals and records each action in its event history.

## Contact delivery

The homepage contact form opens a WhatsApp draft with the visitor’s name, email address, inquiry type, and message. The visitor reviews and sends the draft in WhatsApp. This flow requires no provider credentials.

### Optional email API

`POST /api/contact` accepts same-origin JSON for email delivery. It validates the body with Zod, rejects requests above 16 KiB, and uses a honeypot. Upstash Redis enforces a limit of five submissions per client in 15 minutes and 60 submissions per hour across the deployment. Vercel's trusted client IP is keyed with an HMAC before it reaches Redis. Other hosts use a shared client bucket. Redis rate keys expire automatically. The API sends plain text to Resend, uses the verified sender as From, and sets the visitor's validated address as Reply-To. Identical submissions use the same Resend idempotency key. The application does not log inquiry contents.

1. Verify a domain in Resend and create a sending API key. Use an email address on that domain for `CONTACT_FROM_EMAIL`.
2. Create an Upstash Redis database with a read/write REST token. Copy the URL and token to `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Copy [.env.example](.env.example) to `.env.local` for local configuration or set the variables in the Vercel dashboard. Set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_RATE_LIMIT_SECRET`. Generate a stable random secret of at least 32 characters. Set `CONTACT_TO_EMAIL` only to override `parthpanchal.tech@gmail.com`. Use separate secrets and Redis databases for preview and production.

Browser tests intercept the WhatsApp navigation and check the draft contents. Email API tests mock the provider and rate limiter. A successful API response means Resend accepted the request. Inbox delivery can be checked separately once a live send is approved.

## Verification

```sh
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright suite uses the production server on port 3100 and checks ten viewport widths from 320px to 2560px. Desktop, mobile and contact previews are in [preview](preview). Performance measurements and review coverage are in [VERSION-6-VERIFICATION.md](VERSION-6-VERIFICATION.md). Set `CHROME_PATH` to use a local Chrome executable, or `PLAYWRIGHT_BASE_URL` to test an existing instance. The production command uses Next.js’s webpack builder because the Turbopack CSS worker could not bind a local port in this environment.

## Deployment configuration

Use Vercel’s Next.js preset and retain the server runtime for the lab and contact routes. Enable [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection) for previews and staging. Leave `SITE_URL` unset until the public deployment is approved. Preview environments emit no-index metadata and headers, and the public sitemap is empty until the canonical HTTPS origin is configured.

The CSP permits the inline scripts and styles that Next.js and the interactive scenes use with static prerendering. It restricts other content to the app’s own origin and blocks framing and plugins. Production does not allow script evaluation or development WebSocket connections. See [Next.js CSP guidance](https://nextjs.org/docs/app/guides/content-security-policy) for the rendering trade-offs of a stricter nonce-based policy.

### Version 7 deployment checklist

- Enable preview access protection and verify the WhatsApp handoff on the hosted site.
- If the email API is enabled, configure dedicated credentials and verify the sender domain, Redis rate limits, and inbox delivery after approval for a real message.
- Confirm the canonical HTTPS domain and redirect aliases to it before setting `SITE_URL` on the public production target.
- Verify `/robots.txt`, `/sitemap.xml`, `/opengraph-image`, and the contact endpoint on the intended deployment. Confirm that previews retain no-index headers.
- Run a final check on physical mobile devices and representative GPUs, and monitor field performance after launch.

See [ASSET_CREDITS.md](ASSET_CREDITS.md) for asset provenance.
