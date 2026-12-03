// Pengelola tema gelap/terang bersama untuk portal publik dan panel admin.
(function initTema() {
  const KUNCI = 'tema';
  const akar = document.documentElement;
  const IKON_BULAN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';
  const IKON_MATAHARI = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4"/></svg>';

  function terapkan(tema) {
    akar.dataset.theme = tema;
    const tombol = document.querySelector('#theme-toggle');
    if (!tombol) return;
    const gelap = tema === 'dark';
    tombol.innerHTML = gelap ? IKON_MATAHARI : IKON_BULAN;
    tombol.setAttribute('aria-pressed', String(gelap));
    tombol.setAttribute('aria-label', gelap ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    tombol.title = gelap ? 'Mode terang' : 'Mode gelap';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const awal = akar.dataset.theme || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    terapkan(awal);
    const tombol = document.querySelector('#theme-toggle');
    if (!tombol) return;
    tombol.addEventListener('click', () => {
      const baru = akar.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KUNCI, baru); } catch {}
      terapkan(baru);
    });
  });
})();
