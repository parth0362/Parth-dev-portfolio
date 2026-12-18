# Version 6 verification

## What changed

- The hero scroll cue is in normal layout flow. The project gallery keeps the case-study actions and adds a distinct external link for each project. All four supplied external URLs returned HTTP 200 on December 18, 2026.
- The technology track now gives its six categories a shared 410–690 px scroll range, with a small buffer around category boundaries. The previous responsive rule reduced that range to 175–250 px. Manual selection stays fixed until Follow scroll reads the current position. Short screens, touch and reduced motion use the normal unpinned layout.
- The spotlight interpolates by elapsed time and stays under content. Touch, reduced motion and Performance graphics retain the simpler atmosphere. Native cursors remain available over editable fields.
- Studio WebGL initialization waits for the initial poster and content to paint. The stack renderer pauses when it leaves view and releases its context after a short delay. The optional 3D scenes retain HTML and image fallbacks.

## Local performance sample

Chrome on Windows rendered the production build on loopback with software WebGL, DPR 1, default Auto graphics and no artificial CPU or network throttling. Mobile used touch and a mobile viewport. PerformanceObserver provided the timings. Each row is a single lab sample. The machine and software renderer introduce variance, so the table does not establish a production field percentile or attribute all of the change to one optimization.

| Viewport | Version | LCP | CLS | Sampled interaction | Encoded JS loaded by the measurement |
| --- | --- | ---: | ---: | --- | ---: |
| 1440 × 900 | 5 | 9.70 s | 0.011 | Below the observer’s 16 ms threshold | 482 KiB |
| 1440 × 900 | 6 | 2.86 s | 0.006 | Below the observer’s 16 ms threshold | 484 KiB |
| 390 × 844 | 5 | 2.94 s | 0.008 | 192 ms | 482 KiB |
| 390 × 844 | 6 | 0.32 s | 0.008 | 200 ms | 484 KiB |

The interaction sample covers a menu open and close. It does not measure field INP. Desktop LCP remains above the 2.5 s target in the recorded run. Production Lighthouse scores and real-device graphics and field measurements remain open. [Core Web Vitals measurement guidance](https://web.dev/articles/vitals)

At device pixel ratio 2, the studio canvas measured 1.53 in High and 1.18 in Performance. The desktop studio recorded zero draw calls during an 800 ms off-screen interval. Forcing WebGL context loss displayed the studio preview. Testing covered the homepage and all four case studies at 320, 375, 390, 430, 768, 1024, 1366, 1440, 1920 and 2560 px with no horizontal overflow or clipped case-study titles.

## Accessibility, SEO and security

- axe-core reported zero automated homepage violations at both viewports, with 50 passing checks each. The four case studies each passed 43 checks at the desktop viewport with zero automated violations. Color contrast over complex backgrounds remained a manual-review item. Keyboard checks covered the command palette, workflow tabs, screenshot dialogs, focus return and form errors. This is a scoped review, with Safari, Firefox and physical-device coverage still open.
- The homepage and each project have distinct metadata and semantic content. The share-card endpoint returns the 1200 × 630 image. Canonicals and the public sitemap depend on the approved HTTPS domain. Vercel preview builds retain no-index metadata and response headers. Hosted privacy requires Deployment Protection. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)
- The production dependency audit reported zero advisories with `npm audit --omit=dev`. Response headers include CSP, frame protection, Referrer Policy, Permissions Policy, and `nosniff`. Static Next.js rendering and runtime styles retain inline script and style allowances. Contact credentials are server-side and `.env.local` is ignored.
- Contact tests used mocked Resend and Redis responses. They covered validation, oversized requests, cross-origin rejection, the honeypot, rate-limit responses, duplicate keys, provider errors, and acceptance. Real delivery and hosted Redis behavior need their production configuration and an approved test email. [Contact configuration and Version 7 checklist](README.md#contact-delivery)

## Final checks

TypeScript, ESLint, and `next build --webpack` passed. All 12 Playwright tests passed in one run against the production server. The HTTP smoke test confirmed the four case-study routes, metadata, structured data, preview indexing headers, the 404, and contact responses for both `localhost` and `127.0.0.1`.
