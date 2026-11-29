MAYBELLINE — BEAUTY BEYOND REALITY
Independent portfolio website concept · 28 November 2026

Run locally
1. Install Node.js 22.12+ (Node 24 recommended).
2. In this directory: npm ci
3. npm run dev
4. Open the local URL printed by Vite.

Production
npm run build
npm run preview
The complete static website is built into dist/. All media and fonts are local.
base: './' supports hosting under a GitHub Pages repository path. Upload the
contents of dist/ to any static host. A GitHub Pages Actions workflow is included;
it deploys only when manually triggered. Enable Pages with GitHub Actions first.

Structure
index.html — semantic chapters, navigation and accessible dialogs.
src/main.ts — scroll choreography, category/shade/product/gallery interactions.
src/particles.ts — deterministic Three.js powder-to-star shader and lifecycle.
src/content.ts — verified product facts, shade names, source links.
src/styles.css — independent desktop/mobile art direction.
public/media — original editorial imagery and licensed product photographs.
public/fonts — locally served fonts and their open licenses.
ASSETS.json / IMAGE-PROMPTS.txt — asset sources, rights, and generation prompts.

Implemented
• Full-viewport editorial opening with independent portrait framing on mobile.
• A single seeded geometry: rose powder disperses, brightens into stars and
  reveals a universe under reversible native scrolling, synchronized with GSAP.
• Cursor depth and category-dependent particle grouping.
• Constellation categories lead to functional product filters.
• Art-of-blush portrait chapter, four verified Cheek Heat shade names,
  original illustrative pigment compositions, eye editorial campaign,
  licensed real product photos, product details/source links,
  asymmetrical gallery with enlarged images, and a dust-to-light finale.
• Keyboard accessible native dialogs, skip link, managed destination focus,
  reduced-motion mode, mobile particle limits, hidden-tab pause,
  WebGL initialization fallback, and animation cleanup.

Cinematic production dependencies — do not represent as finished film
1. Hero: an appropriately licensed shot of a model sweeping rose blush onto
   her cheek with a soft brush AND visible airborne powder. A clean powder
   plate/matte, release frame and tracking/emission registration are required.
   The current Hero is a clearly disclosed original AI still. The live particles
   genuinely morph; they are not extracted or tracked from authentic footage.
2. The Art of Blush: the portrait reveal is implemented. The specific giant
   product-to-texture-to-model VFX shot needs a rights-cleared blush packshot,
   authentic macro powder plate, and a prepared product/powder transition.
3. Beauty in Motion currently uses a photographic eye reveal/scale animation.
   Matching eye-to-mascara film and corresponding VFX plates are not supplied.
4. Cheek Heat and Sky High use original texture studies rather than unlicensed
   packshots. Real brand photography can replace them after reuse rights are
   established. Product rotations are not fabricated.

Shade accuracy
Names are checked against official Maybelline pages. On-screen colors are
illustrative; this is a visual shade explorer, not a cosmetic try-on. Models are
not represented as wearing the selected Maybelline product. No prices, stock,
regional availability, or unverified performance claims are invented.

QA
npm run check: TypeScript verification.
npm run build: production bundle and static output.
Browser validation is recorded in IMPLEMENTATION-REPORT.txt.
For a repeatable reduced-motion preview, append ?motion=reduce to the URL;
normal visits follow the operating-system reduced-motion preference.

Independent portfolio concept inspired by Maybelline New York.
Not affiliated with or endorsed by Maybelline or L'Oréal.
