# Version 8.2.1 · From creative to customer

The homepage Creative section and the Shreeji Furniture case study now use the same six-stage marketing journey. The generic workflows for other projects retain their existing presentation.

- Creative Design layers three original Shreeji posters from the existing gallery catalog. Meta Advertising uses illustrative Facebook and Instagram feed panels. Local Audience Targeting places an Ahmedabad marker on a stylized map.
- WhatsApp Inquiries lets visitors inspect three illustrative fields for location, furniture and scope. Customer Conversion connects inquiry, scoping and the customer handoff. Business Revenue uses an abstract ascending form to accompany the account of paid furniture work.
- The journey is labeled as an illustrative marketing process. Inquiry illustrations show labeled fields. The revenue stage describes the business outcome in qualitative terms.
- The connected desktop composition becomes a vertical route on mobile, with the active explanation placed directly after its stage. Visitors can select stages by pointer, touch, arrow keys, Home and End. Scroll follows the route in either direction, and Replay advances through the steps on demand. Reduced motion keeps the manually selectable stages and replaces Replay with Restart.
- The implementation uses CSS perspective and demand-driven transitions in the existing page. The artwork uses the existing responsive poster assets and theme tokens.

## Implementation

| File                                                                                                                                                    | Use                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [marketing-journey.tsx](components/marketing-journey.tsx)                                                                                               | Shared workflow selection, scroll, replay, pointer response and inquiry field controls |
| [marketing-journey-art.tsx](components/marketing-journey-art.tsx)                                                                                       | Stage-specific artwork and illustration labels                                         |
| [marketing-journey.css](app/marketing-journey.css)                                                                                                      | Carbon and Porcelain finishes, connected route, lit signals and responsive placement   |
| [creative-growth.tsx](components/creative-growth.tsx), [creative-growth.css](app/creative-growth.css), [project page](app/projects/%5Bslug%5D/page.tsx) | Homepage and case-study integration                                                    |
| [v821.spec.ts](tests/v821.spec.ts)                                                                                                                      | Browser regression tests for both instances                                            |

## Browser screenshots

| View                 | Carbon                                                | Porcelain                                                   |
| -------------------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| Homepage · desktop   | [Carbon](preview/v821-carbon-desktop-home.webp)       | [Porcelain](preview/v821-porcelain-desktop-home.webp)       |
| Case study · desktop | [Carbon](preview/v821-carbon-desktop-case-study.webp) | [Porcelain](preview/v821-porcelain-desktop-case-study.webp) |
| Homepage · tablet    | [Carbon](preview/v821-carbon-tablet-home.webp)        | [Porcelain](preview/v821-porcelain-tablet-home.webp)        |
| Homepage · mobile    | [Carbon](preview/v821-carbon-mobile-home.webp)        | [Porcelain](preview/v821-porcelain-mobile-home.webp)        |
| Case study · mobile  | [Carbon](preview/v821-carbon-mobile-case-study.webp)  | [Porcelain](preview/v821-porcelain-mobile-case-study.webp)  |

The desktop, tablet and mobile viewports were 1440 × 980, 834 × 1112 and 390 × 844. Additional desktop views show [Ahmedabad targeting](preview/v821-carbon-desktop-targeting.webp), [customer conversion](preview/v821-carbon-desktop-conversion.webp) and [business revenue](preview/v821-carbon-desktop-revenue.webp).

## Test results

- TypeScript, ESLint and the Next.js production build passed.
- All 32 Playwright tests passed against the local production build. The three new tests cover both pages, all six visuals, the original posters, keyboard selection, forward and reverse wheel scrolling, replay, pointer perspective, reduced motion and the inline mobile inquiry controls.
- Chrome axe-core 4.14.1 reported zero violations in 10 audits across the homepage and case study, both themes and the three viewport sizes. Visual review caught overlap in the WhatsApp miniature and uneven contrast between the active stage and its rail. The final screenshots show the resized and framed art, connected rail and complete mobile card.
- Chromium, Firefox and WebKit passed stage-selection smoke checks for the Ahmedabad targeting, conversion and revenue views. An emulated touch scroll on the mobile case study advanced the active stage and reversed it when the page scrolled back. Physical-device and screen-reader testing remain open.

## Local review

Run `npm run build` and `npm run start -- --hostname 127.0.0.1`. Open `/#creative` or `/projects/shreeji-furniture#workflow` on the local server. The changes are local pending deployment approval.
