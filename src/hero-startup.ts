const HERO_FONTS = [
  '600 1em "Barlow Condensed"',
  '400 1em "DM Sans"',
  '500 1em "DM Sans"',
  '600 1em "DM Sans"',
];

/** Settle the opening's image and fonts without making failure a permanent gate. */
export function waitForHeroAssets(
  image: HTMLImageElement,
  fonts: Pick<FontFaceSet, 'load'> | undefined,
  timeoutMs = 5000,
): Promise<'ready' | 'timeout'> {
  return new Promise((resolve) => {
    let settled = false;
    let detachImage = () => {};
    const deadline = Number.isFinite(timeoutMs) ? Math.max(0, timeoutMs) : 5000;
    const finish = (result: 'ready' | 'timeout') => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      detachImage();
      resolve(result);
    };
    const timer = setTimeout(() => finish('timeout'), deadline);

    const imageReady = new Promise<void>((resolveImage) => {
      let handled = false;
      const onImageReady = () => {
        if (handled || settled) return;
        handled = true;
        detachImage();
        void Promise.resolve().then(() => {
          if (!settled && image.naturalWidth > 0 && typeof image.decode === 'function') {
            return image.decode();
          }
        }).catch(() => {}).then(resolveImage);
      };
      detachImage = () => {
        image.removeEventListener('load', onImageReady);
        image.removeEventListener('error', onImageReady);
      };
      image.addEventListener('load', onImageReady);
      image.addEventListener('error', onImageReady);
      if (image.complete) onImageReady();
    });
    const fontLoads = fonts
      ? HERO_FONTS.map((font) => Promise.resolve().then(() => fonts.load(font)))
      : [];
    void Promise.allSettled([imageReady, ...fontLoads]).then(() => finish('ready'));
  });
}
