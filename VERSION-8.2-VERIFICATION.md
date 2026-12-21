# Version 8.2 · Beyond the Code

Version 8.2 is on `feature/v8.2-technology-explorer`. The branch carries forward the Version 8.1 working tree based on Version 8 commit `69c5d22`. The changes are available locally.

## Technology explorer

- The existing `#stack` canvas now renders metallic technology emblems, orbital rings and connections. Pointer movement adds parallax. Drag rotates the scene with bounded inertia, and Reset view returns it to its resting position. A deliberate drag leaves the selected technology in place.
- Explore in 3D enables wheel and arrow-key browsing. The wheel advances one technology per gesture and returns vertical scrolling at either end of the current category. Escape or a click outside exits exploration. On touch screens, horizontal drags rotate the opt-in scene and vertical swipes scroll the page.
- All six categories remain available. Eligible desktop viewports follow the scroll position in both directions. Manual browsing holds the selection until Follow scroll is enabled. The category buttons, technology list, details and connections also work in the preview renderer.
- The details panel shows purposes, practical uses, typical pairings and project links for confirmed usage. Vercel is available under DevOps so visitors can follow the Next.js pairing to a selectable entry. Groupings on screen describe common combinations.

## Beyond the Code

- The homepage section sits between Developer Lab and About. It presents work for Shreeji Furniture, Parth’s father’s furniture and interior contracting business, alongside the Full-Stack Developer portfolio.
- Five of the existing posters form the perspective exhibition. The center artwork opens the full-screen viewer. Side posters come into focus on click. Visitors can drag, swipe or use arrows to browse, and expand the shared, category-filtered collection of 13. Captions identify illustration and completed-work photography.
- The interactive marketing workflow traces creative design, Meta advertising, local targeting, WhatsApp inquiries, customer conversion and business revenue. It describes qualitative outcomes. The detailed Shreeji case study includes the shared workflow, poster gallery and configuration for approved metrics.
- **Creative** is available in desktop and mobile navigation and in Quick Navigation. The terminal command `growth` opens the homepage section. The existing `creative` command opens the Shreeji case-study collection.

## Component architecture and files

| Files                                                                                                                                                                                                                           | Responsibility                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [stack.tsx](components/stack.tsx), [technology-explorer.css](app/technology-explorer.css)                                                                                                                                       | Category and selection state, scroll synchronization, pointer and wheel interaction, keyboard controls and preview layout |
| [constellation.tsx](components/constellation.tsx)                                                                                                                                                                               | Lazy React Three Fiber scene, emblems, camera, lighting, connections and demand rendering                                 |
| [technology-relationships.ts](lib/technology-relationships.ts), [portfolio.ts](lib/portfolio.ts), [tech-icons.ts](lib/tech-icons.ts)                                                                                            | Technology descriptions, pairings, verified project links and Vercel’s entry                                              |
| [creative-growth.tsx](components/creative-growth.tsx), [creative-growth.css](app/creative-growth.css), [page.tsx](app/page.tsx)                                                                                                 | Homepage introduction, perspective exhibition and workflow composition                                                    |
| [poster-exhibition.tsx](components/poster-exhibition.tsx), [creative-gallery.tsx](components/creative-gallery.tsx), [case-studies.ts](lib/case-studies.ts)                                                                      | Shared image delivery, exhibition controls, collection, full-screen viewer and workflow data                              |
| [navigation.tsx](components/navigation.tsx), [quick-navigation.tsx](components/quick-navigation.tsx), [terminal.tsx](components/terminal.tsx), [cursor.tsx](components/cursor.tsx), [atmosphere.tsx](components/atmosphere.tsx) | Discovery and existing interaction systems                                                                                |
| [v82.spec.ts](tests/v82.spec.ts), [preview](preview/)                                                                                                                                                                           | Browser regressions and local screenshots                                                                                 |

## Browser previews

The Chromium screenshots use desktop 1440 × 1050, tablet 834 × 1112 and mobile 390 × 844 viewports.

| View                       | Carbon                                             | Porcelain                                                |
| -------------------------- | -------------------------------------------------- | -------------------------------------------------------- |
| Desktop explorer           | [Carbon](preview/v82-carbon-desktop-explorer.webp) | [Porcelain](preview/v82-porcelain-desktop-explorer.webp) |
| Desktop exhibition         | [Carbon](preview/v82-carbon-desktop-creative.webp) | [Porcelain](preview/v82-porcelain-desktop-creative.webp) |
| Desktop marketing workflow | [Carbon](preview/v82-carbon-desktop-workflow.webp) | [Porcelain](preview/v82-porcelain-desktop-workflow.webp) |
| Tablet explorer            | [Carbon](preview/v82-carbon-tablet-explorer.webp)  | [Porcelain](preview/v82-porcelain-tablet-explorer.webp)  |
| Tablet exhibition          | [Carbon](preview/v82-carbon-tablet-creative.webp)  | [Porcelain](preview/v82-porcelain-tablet-creative.webp)  |
| Mobile explorer            | [Carbon](preview/v82-carbon-mobile-explorer.webp)  | [Porcelain](preview/v82-porcelain-mobile-explorer.webp)  |
| Mobile introduction        | [Carbon](preview/v82-carbon-mobile-creative.webp)  | [Porcelain](preview/v82-porcelain-mobile-creative.webp)  |
| Mobile exhibition          | [Carbon](preview/v82-carbon-mobile-posters.webp)   | [Porcelain](preview/v82-porcelain-mobile-posters.webp)   |
| Mobile full-screen viewer  | [Carbon](preview/v82-carbon-mobile-viewer.webp)    | [Porcelain](preview/v82-porcelain-mobile-viewer.webp)    |

## Local verification

- ESLint, TypeScript and the Next.js Webpack production build passed.
- The full Chromium Playwright suite passed all 29 tests. After the final keyboard-focus and viewport adjustments, all five Version 8.2 tests and the five existing stack and Shreeji tests passed again on the rebuilt site. Coverage includes studio, Developer Lab, contact validation and the WhatsApp draft, category scroll in both directions, wheel input, mouse and touch gestures, keyboard navigation and the WebGL fallback.
- Chrome axe-core reported zero violations across the homepage, loaded explorer, exhibition and full-screen viewer at all three widths in both themes. The four case studies also passed the desktop audit in both themes.
- The gallery made zero Shreeji poster requests at the top of the homepage and requested five source posters near the exhibition. All 13 local production WebP responses matched the Version 8.1 files byte for byte.
- Local production HTTP checks covered the homepage, four project pages, Open Graph image, expected 404 and response headers.
- Chromium, Firefox and WebKit passed navigation, theme controls, terminal discovery and viewer smoke checks. The Firefox and WebKit runs used Performance graphics mode.

## Performance and limitations

The explorer reuses the existing canvas, lazy-loads its scene, switches to demand rendering when visible and releases the scene after it leaves the viewport. The canvas caps device pixel ratio according to the existing graphics tier. The homepage exhibition uses CSS perspective and responsive Next.js images. The full collection mounts on demand and the viewer loads one source poster at a time.

The local Chromium medians use three runs per theme and viewport after one warm-up. Each run used a fresh browser context, Performance graphics and an unthrottled network. The initial page encoded JavaScript increased from 492.0 to 498.3 KiB and CSS from 24.7 to 29.1 KiB.

| Viewport | Version 8.1 Carbon LCP | Version 8.2 Carbon LCP | Version 8.2 Porcelain LCP | CLS across builds |
| -------- | ---------------------- | ---------------------- | ------------------------- | ----------------- |
| Desktop  | 640 ms                 | 644 ms                 | 628 ms                    | 0.0284            |
| Mobile   | 352 ms                 | 272 ms                 | 268 ms                    | 0.0064            |

Chromium’s touch input was browser-emulated. Physical trackpad momentum, physical mobile GPUs and screen-reader announcements still need device-level verification. The marketing figures remain in the case study’s approval-dependent configuration.

## Local preview

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open `http://127.0.0.1:3000/#stack` and `http://127.0.0.1:3000/#creative`. For a production-equivalent preview, run `npm run build` and then `npm run start -- --hostname 127.0.0.1`. Use `npm run test:e2e` for the browser suite. Set `CHROME_PATH` if using an installed Chrome binary.

## Deployment and rollback

1. After approval, commit the reviewed working tree, including the Version 8.1 changes it builds on. Record the current production deployment ID before opening a restricted Vercel preview.
2. Confirm the preview’s environment settings, all homepage anchors and case-study routes, the contact path, the default Carbon theme, and Porcelain persistence. Then run the checks above against the preview.
3. After production approval, release through the configured production branch or the Vercel promotion flow. Verify the same routes and contact path on the production domain.
4. To roll back, restore the recorded deployment in Vercel and check that the public domain serves it. Follow the [Version 8 deployment guide](VERSION-8-VERIFICATION.md#deployment-and-rollback) for dashboard references.
