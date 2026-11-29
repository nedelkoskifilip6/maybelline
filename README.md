# Maybelline — Beauty Beyond Reality

An independent interactive beauty portfolio concept: rose powder falls from a makeup brush and transforms into a universe of stars as you scroll.

**Website:** [nedelkoskifilip6.github.io/maybelline](https://nedelkoskifilip6.github.io/maybelline/)

Built with TypeScript, Vite, GSAP ScrollTrigger and Three.js. Includes responsive editorial chapters, product discovery, a visual shade explorer, a gallery and reduced-motion support.

## Development

Use Node.js 24.

```sh
npm ci
npm run dev
```

## Build and publish

```sh
npm run build
```

The production site is generated in `dist/`. The Vite base is configured for `/maybelline/`. GitHub Actions builds and deploys pushes to `main`; repository **Settings → Pages → Source** must be set to **GitHub Actions**.

## Media and concept status

The opening is a clearly labelled AI-generated editorial still. The live powder-to-stars effect is implemented; the complete filmed beauty/VFX sequence requires appropriately licensed footage and prepared powder plates. Screen shade colors are illustrative, not an accurate virtual try-on.

Image sources, licenses and product references are in `ASSETS.json`. Generated imagery prompts are in `IMAGE-PROMPTS.txt`. Font licenses are included in `public/fonts/`.

Independent portfolio concept inspired by Maybelline New York. Not affiliated with or endorsed by Maybelline or L'Oréal.
