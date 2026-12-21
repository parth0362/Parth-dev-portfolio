# Version 8 · Carbon & Amber

The dedicated local branch is `feature/v8-carbon-amber`. The committed Version 7 checkpoint is `3ff9262`. The worktree was clean before the branch was created. The repository’s remote default branch is `origin/main`.

## Implementation

- Carbon Studio uses graphite surfaces, champagne accents and cool fill. Porcelain Studio uses warm stone, deep bronze and softer daylight. Both share semantic CSS tokens, the existing theme preference store and a pre-hydration bootstrap.
- The homepage and immersive studio share one WebGL canvas and room geometry. Sunrise, Daylight, Golden Hour and Midnight blend real scene lighting and material properties. Explicit presets stay selected through theme changes. **Follow theme** uses Midnight in Carbon and Daylight in Porcelain.
- The immersive studio uses a native modal with HTML equivalents for the monitor, lamp, workstation and keyboard interactions. Its controls share the existing camera and graphics preferences. The focus target and page position are restored on exit. The static workspace stills use renders from the existing room.
- The PP signature uses a brushed surface, champagne edges and pointer-responsive tilt. The background, orbital paths, architecture layers and terrain use the same material palette. Product artwork retains its own treatment and technology logos use their source colors.
- Expandable project previews reuse the case-study workflows. The Shreeji preview also shows the approved interior photograph. The lazy-loaded PP Terminal routes only allowlisted commands to portfolio content, theme preferences, clipboard and local navigation.
- The inquiry form still prepares a WhatsApp draft. Contact API validation and notification provider behavior use the existing server implementation and test fixtures.

## Screenshots

| View                      | Carbon Studio                             | Porcelain Studio                              |
| ------------------------- | ----------------------------------------- | --------------------------------------------- |
| Desktop homepage          | [Carbon](preview/v8-dark-desktop.webp)    | [Porcelain](preview/v8-light-desktop.webp)    |
| Mobile homepage           | [Carbon](preview/v8-dark-mobile.webp)     | [Porcelain](preview/v8-light-mobile.webp)     |
| AyuManager Pro case study | [Carbon](preview/v8-dark-case-study.webp) | [Porcelain](preview/v8-light-case-study.webp) |
| Contact                   | [Carbon](preview/v8-dark-contact.webp)    | [Porcelain](preview/v8-light-contact.webp)    |

[Generated Open Graph artwork](preview/v8-social.png)

## Verification

- Next.js 16.5.3 production build, TypeScript and ESLint passed. The local production smoke test covered all four case studies, metadata, the 1200 × 630 share image, the Lab API, contact validation, security headers and the 404.
- All 21 Chrome Playwright cases passed in the final production-build run. Coverage includes all four lighting presets on the same canvas, modal Escape and focus restoration, terminal history and commands, all case-study routes, touch interactions, preference persistence and the existing inquiry draft. The homepage and all four case studies were checked at 320, 375, 390, 430, 768, 1024, 1366, 1440, 1920 and 2560 px in both themes.
- Firefox 162 and WebKit 27.2 passed studio, terminal and case-study smoke checks at desktop and 390 px in both themes. WebKit used the non-WebGL fallback.
- Chrome verified a rendered frame change when the pointer moved across the live 3D contact monogram in both themes. Axe-core reported zero violations on the homepage, studio modal, terminal and case studies in the tested layouts.

Physical-device GPU performance, native Safari UI and live contact delivery remain unverified.

## Local performance

Chrome 159 ran both production builds on the same machine with SwiftShader WebGL, Auto graphics, device pixel ratio 1 and an unthrottled loopback connection. The figures are medians of three fresh browser contexts after one warm-up per configuration. The mobile configuration used touch emulation. LCP and CLS came from PerformanceObserver, and sizes are encoded resources loaded through initial studio readiness.

| Viewport   | Build          | Median LCP |    CLS |        JS |      CSS |
| ---------- | -------------- | ---------: | -----: | --------: | -------: |
| 1440 × 900 | Version 7 dark |     644 ms | 0.0068 | 487.1 KiB | 23.3 KiB |
| 1440 × 900 | Carbon         |     632 ms | 0.0284 | 491.7 KiB | 24.7 KiB |
| 1440 × 900 | Porcelain      |     964 ms | 0.0284 | 491.7 KiB | 24.7 KiB |
| 390 × 844  | Version 7 dark |     292 ms | 0.0082 | 487.1 KiB | 23.3 KiB |
| 390 × 844  | Carbon         |     272 ms | 0.0064 | 491.7 KiB | 24.7 KiB |
| 390 × 844  | Porcelain      |     340 ms | 0.0064 | 491.7 KiB | 24.7 KiB |

The sample recorded slightly faster Carbon LCP and slower Porcelain LCP at both widths. Desktop CLS increased to 0.0284 after reserving the studio progress space, down from 0.0331 in the first Version 8 run. Mobile CLS decreased to 0.0064. Version 8 transferred an additional 4.6 KiB of JavaScript and 1.4 KiB of CSS through studio readiness. Real-device and field measurements remain open.

## Deployment and rollback

1. Review the local branch. After approval, use a restricted Vercel preview. Check the actual Vercel production branch or current production deployment in the dashboard and record the deployment URL or ID before release. [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)
2. Verify the four case studies directly, theme persistence, studio presets, modal focus, terminal navigation, WhatsApp draft, indexing headers and the intended environment variables on the preview.
3. After separate production approval, release through the configured branch or promote the approved preview. Vercel builds promoted previews with Production environment variables. Run the public-domain smoke checks after the build is ready. [Vercel preview promotion](https://vercel.com/docs/deployments/promote-preview-to-production)
4. If the release needs reversal, restore the recorded Version 7 production deployment with **Instant Rollback**. Confirm the custom domain serves the restored deployment before preparing a fix. [Vercel Instant Rollback](https://vercel.com/docs/instant-rollback)
