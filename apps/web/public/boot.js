// Runs before first paint (external file: the CSP forbids inline scripts).
// Shared story links would otherwise flash the prerendered landing page while the app loads.
const html = document.documentElement
if (/[#&]d=/.test(location.hash)) html.classList.add('story-boot')
else if (location.pathname === '/' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  try {
    if (!sessionStorage.getItem('looped:intro')) {
      sessionStorage.setItem('looped:intro', '1')
      html.classList.add('intro')
      // If styles arrive late the class is already gone, so slow connections simply skip the intro.
      setTimeout(() => html.classList.remove('intro'), 4000)
    }
  } catch {}
}
