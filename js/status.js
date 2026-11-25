/** Fills the footer status line from what the browser actually loaded. No build step involved. */
export function initStatus() {
  const target = document.querySelector('[data-status]');
  if (!target || !('performance' in window)) return;

  const report = () => {
    const navigation = performance.getEntriesByType('navigation')[0];
    let bytes = navigation ? navigation.transferSize || navigation.decodedBodySize || 0 : 0;
    let scripts = 0; // module scripts, site.js included, all show up as resource entries
    let fonts = 0;
    for (const entry of performance.getEntriesByType('resource')) {
      bytes += entry.transferSize || entry.decodedBodySize || 0;
      if (entry.name.endsWith('.js')) scripts++;
      if (entry.name.endsWith('.woff2')) fonts++;
    }
    const kilobytes = Math.round(bytes / 1024);
    target.textContent = `build: static · js: ${scripts} modules · fonts: ${fonts} files · weight: ${kilobytes} kB · tracking: none`;
  };

  if (document.readyState === 'complete') setTimeout(report, 0);
  else addEventListener('load', () => setTimeout(report, 0), { once: true });
}
