// Appliqué avant l'affichage pour éviter un éclair clair au lancement.
(function () {
  function appliquer() {
    var c = localStorage.getItem('elan-theme') || 'sombre';
    var t = c === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'clair' : 'sombre') : c;
    document.documentElement.dataset.theme = t;
    document.querySelector('meta[name=theme-color]').content = t === 'clair' ? '#EEF0F3' : '#05070F';
  }
  window.elanTheme = appliquer; appliquer();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', appliquer);
})();
