# Version 8.1 · Shreeji Furniture

The local branch is `feature/v8.1-digital-growth`, based on Version 8 commit `69c5d22`. The existing Shreeji Furniture route and website link remain in place.

The expanded case study connects website development, Gujarati and English advertising, Meta Ads management, and Ahmedabad-focused audience targeting with WhatsApp inquiries and paid work. The six-stage marketing workflow is illustrative. The impact section describes the qualitative results supplied by Parth. The portfolio title remains Full-Stack Developer.

## Poster assets and attribution

All 13 supplied JPEGs were individually inspected, renamed and encoded as sRGB WebP without cropping. Source dimensions are 1122 × 1402 or 1080 × 1350. Total source size was 2,631,089 bytes. The encoded assets total 2,179,710 bytes, a 17.2% reduction at the same dimensions. Next.js also serves responsive sizes. The initial showcase mounts three lazy-loaded posters, and the horizontal collection mounts only when expanded. The image viewer requests one selected poster at a time.

The three prints explicitly labeled as completed or real work in the supplied artwork are **Spaces Made Personal**, **Real Projects. Real Craftsmanship.**, and **Living room fit-out**. Other interiors are labeled as illustrative advertising visuals because the source files do not identify them as completed work or document whether individual images were AI-assisted. Typography, public business contact markings, colors and aspect ratios are retained.

To add a poster, place a descriptively named WebP in `public/images/projects/shreeji/marketing/` and add an entry to [the poster catalog](lib/shreeji-creatives.ts) with the exact dimensions, descriptive alternative text, category, objective and known image provenance. The first three entries form the featured composition.

## Future evidence and metrics

- Add approved, redacted campaign screenshots to `public/images/projects/shreeji/campaigns/`. List the public path, dimensions, label, category, alt text and source in `approvedCampaignImages` in [the evidence configuration](lib/shreeji-evidence.ts). Review the images for personal details, client messages, account identifiers and billing information before placing them under `public/`.
- Add supplied figures to `shreejiMetrics` with their reporting period, unit and attribution context. The page renders only finite values explicitly marked verified and public. Both sections stay hidden while their approved data lists are empty.

## Local verification

- TypeScript, ESLint and the Next.js production build passed. The HTTP smoke test returned the homepage, all four case studies and the Open Graph image, confirmed the expected 404, and verified the production security headers.
- All 24 Playwright cases passed across the full suite and targeted Chrome reruns. The final production build passed the seven theme and Version 8.1 cases together. Two existing theme tests were updated to synchronize their input with hydration. They covered lazy loading, all six category filters, the horizontal rail, keyboard navigation, Escape, focus return, a browser-emulated touch swipe, the workflow and terminal navigation.
- Chrome axe-core found zero violations in the featured gallery, expanded collection and full-screen viewer at desktop and mobile widths in both themes. Physical-device and screen-reader testing remain open.
- The production homepage made zero marketing-poster requests, including after scrolling to the Shreeji card. The case study requested three source posters before opening the collection.

## Browser previews

| View                      | Carbon Studio                              | Porcelain Studio                                 |
| ------------------------- | ------------------------------------------ | ------------------------------------------------ |
| Desktop featured campaign | [Carbon](preview/v81-carbon-campaign.webp) | [Porcelain](preview/v81-porcelain-campaign.webp) |
| Mobile featured campaign  | [Carbon](preview/v81-carbon-mobile.webp)   | [Porcelain](preview/v81-porcelain-mobile.webp)   |
| Mobile image viewer       | [Carbon](preview/v81-carbon-viewer.webp)   | [Porcelain](preview/v81-porcelain-viewer.webp)   |
| Marketing workflow        | [Carbon](preview/v81-carbon-workflow.webp) | [Porcelain](preview/v81-porcelain-workflow.webp) |

The [Version 8 deployment and rollback instructions](VERSION-8-VERIFICATION.md#deployment-and-rollback) apply after approval.
