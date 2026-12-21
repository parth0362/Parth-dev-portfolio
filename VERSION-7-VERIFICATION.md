# Version 7 · Midnight Studio and Daylight Studio

Version 7 is local on `feature/v7-dual-theme`. The working tree started clean. The branch and `origin/main` shared commit `685d885`, which is the Version 6 baseline for this review.

## Implementation

- First visits use Midnight Studio. Dark, Light and System preferences are shared by the navigation and command palette. The document head reads the saved preference before hydration, including on direct case-study URLs. The root theme also sets native control colors and browser theme-color metadata. System follows OS changes, and unavailable storage falls back to the current document.
- Both environments use the same components and semantic CSS tokens. Daylight uses warm porcelain, graphite typography, softer pointer lighting and the original project art in theme-specific frames. Request Inspector has separate syntax colors for strings, keys, numbers and literals.
- The workspace retains its scene, renderer, camera, materials, geometries and reflections cache. A demand-rendered transition blends the existing lights, material properties, LED accents and environmental reflections over 720 ms on High or 480 ms on lighter render tiers. Reduced motion and the explicit Performance setting apply the new appearance directly. The monitor graphics repaint in their existing canvas textures. While the workspace initializes or when WebGL is unavailable, the homepage uses the preloaded still for the active theme. [React Three Fiber demand rendering](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- The contact form validates the draft in the browser and opens WhatsApp for the visitor to review and send. The separate contact API was verified with the existing mocked-provider tests. Live email delivery requires production configuration and a real delivery check.

## Screenshots

| View                      | Midnight Studio                         | Daylight Studio                           |
| ------------------------- | --------------------------------------- | ----------------------------------------- |
| Desktop homepage          | [Dark](preview/v7-dark-desktop.webp)    | [Light](preview/v7-light-desktop.webp)    |
| Mobile homepage           | [Dark](preview/v7-dark-mobile.webp)     | [Light](preview/v7-light-mobile.webp)     |
| AyuManager Pro case study | [Dark](preview/v7-dark-case-study.webp) | [Light](preview/v7-light-case-study.webp) |
| Developer Lab             | [Dark](preview/v7-dark-lab.webp)        | [Light](preview/v7-light-lab.webp)        |
| Contact                   | [Dark](preview/v7-dark-contact.webp)    | [Light](preview/v7-light-contact.webp)    |

## Browser and build checks

| Check                 | Result                                                                                                                                                                |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript            | Passed                                                                                                                                                                |
| ESLint                | Passed with the existing unused directive warning in `app/opengraph-image.tsx`                                                                                        |
| Production build      | Passed with Next.js 16.5.3 and Webpack                                                                                                                                |
| Local HTTP smoke test | Homepage, all four case studies, daylight still, Open Graph image, robots, sitemap, 404, Lab API, contact validation and security headers                             |
| Chrome 159            | 18 Playwright cases passed across the suite and the targeted workspace rerun.                                                                                         |
| Firefox 162           | Theme selection, persistence after navigation to a case study, OS preference changes and command palette on desktop and at 390 px                                     |
| WebKit 27.2           | The same theme smoke checks on desktop and at 390 px, with WebGL disabled to exercise the static fallback                                                             |
| axe-core in Chrome    | Zero violations after colors settled. The homepage passed 49 checks per theme at desktop and mobile widths. Each case-study route passed 43 checks per desktop theme. |

The targeted workspace rerun used a returning-session fixture to keep the optional intro timing out of the drag and camera assertions. The suite checked both themes at 320, 375, 390, 430, 768, 1024, 1366, 1440, 1920 and 2560 px on the homepage and all four case studies. It also verified the pre-hydration palette with application scripts blocked, System and cross-tab changes, keyboard focus return, rapid reversals on the same workspace canvas, manual camera and lamp state, scroll-follow and manual technology selection, Lab state and a preserved WhatsApp draft.

The headless WebKit live-scene check timed out before it could complete. WebKit coverage uses the static fallback. Physical mobile devices, Safari’s native browser UI, real-device GPU performance, field performance metrics and live email delivery remain unverified.

## Local performance comparison

Chrome 159 rendered the Version 6 checkout at `685d885` and the Version 7 production build on the same machine over loopback. Both used Auto graphics, SwiftShader WebGL, device pixel ratio 1 and an unthrottled connection. The optional intro was suppressed in both builds. Each row is the median of three measured navigations in fresh contexts, after a warm-up for that configuration. The mobile viewport emulated touch. LCP and CLS came from PerformanceObserver. JS and CSS are encoded external resource sizes observed around initial studio readiness.

| Viewport   | Build       |    LCP |    CLS |        JS |      CSS |
| ---------- | ----------- | -----: | -----: | --------: | -------: |
| 1440 × 900 | V6 dark     | 472 ms | 0.0068 | 483.8 KiB | 20.2 KiB |
| 1440 × 900 | V7 Midnight | 660 ms | 0.0068 | 487.1 KiB | 23.3 KiB |
| 1440 × 900 | V7 Daylight | 636 ms | 0.0068 | 487.1 KiB | 23.3 KiB |
| 390 × 844  | V6 dark     | 260 ms | 0.0082 | 483.8 KiB | 20.2 KiB |
| 390 × 844  | V7 Midnight | 308 ms | 0.0082 | 487.1 KiB | 23.3 KiB |
| 390 × 844  | V7 Daylight | 304 ms | 0.0082 | 487.1 KiB | 23.3 KiB |

The median LCP increased by 188 ms in Midnight and 164 ms in Daylight on desktop, and by 48 ms and 44 ms respectively on mobile. The measured JS and CSS increased by 3.3 KiB and 3.1 KiB respectively. These are small, single-machine lab samples with software graphics. They do not represent field percentiles. [Core Web Vitals measurement guidance](https://web.dev/articles/vitals)

## Deployment and rollback

1. Review the local feature branch. With approval, publish it as a branch and verify a Vercel preview protected by Deployment Protection. Record the current Version 6 production deployment URL or ID before release. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)
2. In the preview, open the homepage and all four case studies directly, verify both themes through refresh and browser Back, exercise WebGL and graphics settings, and submit an approved WhatsApp draft. Check the preview environment and indexing headers. [Vercel environments](https://vercel.com/docs/deployments/environments)
3. After production approval, release through the configured production branch or promote the approved preview. Preview promotion builds with Production environment variables. Recheck the custom domain, theme persistence, project navigation and contact flow after the build is ready. [Vercel preview promotion](https://vercel.com/docs/deployments/promote-preview-to-production)
4. If verification fails after release, use **Instant Rollback** in the Vercel Deployments dashboard to restore the recorded Version 6 deployment. Confirm the public domain serves it, then correct the source on the feature branch before another release. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
