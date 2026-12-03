// Runs before first paint (external file: the CSP forbids inline scripts).
// Shared story links would otherwise flash the prerendered landing page while the app loads.
if (/[#&]d=/.test(location.hash)) document.documentElement.classList.add('story-boot')
