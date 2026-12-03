const PAGE_SIZE = 10;
let manifest = null;
let currentPage = 1;

const elements = {
  year: document.querySelector('#year-filter'),
  type: document.querySelector('#type-filter'),
  district: document.querySelector('#district-filter'),
  status: document.querySelector('#status-filter'),
  search: document.querySelector('#search-input'),
  table: document.querySelector('#document-table'),
  count: document.querySelector('#result-count'),
  pagination: document.querySelector('#pagination'),
  districtGrid: document.querySelector('#district-grid')
};

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[character]);
}

function getTypeName(code) {
  return manifest.jenis_pemilihan.find(type => type.kode === code)?.nama || code;
}

function getDistrictName(code) {
  return manifest.kecamatan.find(district => district.kode === code)?.nama || code;
}

function getStatusClass(status) {
  if (status === 'Terverifikasi') return 'terverifikasi';
  if (status === 'Dalam pemeriksaan') return 'pemeriksaan';
  return 'belum';
}

function visibleDocuments() {
  const year = elements.year.value;
  const type = elements.type.value;
  const district = elements.district.value;
  const status = elements.status.value;
  const query = elements.search.value.trim().toLowerCase();

  return manifest.dokumen.filter(document => {
    const matchesYear = !year || String(document.tahun) === year;
    const matchesType = !type || document.jenis === type;
    const matchesDistrict = !district || document.kecamatan === district;
    const matchesStatus = !status || document.status === status;
    const haystack = `${getTypeName(document.jenis)} ${getDistrictName(document.kecamatan)} ${document.dapil || ''}`.toLowerCase();
    return matchesYear && matchesType && matchesDistrict && matchesStatus && haystack.includes(query);
  });
}

function renderTable() {
  if (!manifest) return;
  const documents = visibleDocuments();
  const totalPages = Math.max(1, Math.ceil(documents.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageDocuments = documents.slice(start, start + PAGE_SIZE);

  elements.count.textContent = documents.length === 0
    ? '0 dokumen ditemukan'
    : `${start + 1}-${Math.min(start + PAGE_SIZE, documents.length)} dari ${documents.length} dokumen`;

  if (!pageDocuments.length) {
    const isDataEmpty = manifest.dokumen.length === 0;
    elements.table.innerHTML = `<tr class="empty-row"><td colspan="6"><strong>${isDataEmpty ? 'Data dokumen belum tersedia' : 'Tidak ada dokumen yang sesuai'}</strong>${isDataEmpty ? 'Pengunggahan dan pemeriksaan dokumen resmi sedang dipersiapkan.' : 'Coba ubah pilihan filter atau kata pencarian.'}</td></tr>`;
  } else {
    elements.table.innerHTML = pageDocuments.map(document => {
      const verified = document.status === 'Terverifikasi' && /^https?:\/\//i.test(document.url_blob || '');
      return `<tr>
        <td>${escapeHtml(getTypeName(document.jenis))}</td>
        <td>${escapeHtml(getDistrictName(document.kecamatan))}</td>
        <td>${escapeHtml(document.dapil || '-')}</td>
        <td><span class="status ${getStatusClass(document.status)}">${escapeHtml(document.status)}</span></td>
        <td>${document.ukuran ? escapeHtml(document.ukuran) : '-'}</td>
        <td>${verified ? `<a class="download-button" href="${escapeHtml(document.url_blob)}" target="_blank" rel="noopener">Unduh PDF</a>` : '<span class="download-button disabled">Belum tersedia</span>'}</td>
      </tr>`;
    }).join('');
  }

  elements.pagination.innerHTML = '';
  for (let page = 1; page <= totalPages; page += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = page;
    button.setAttribute('aria-label', `Halaman ${page}`);
    if (page === currentPage) button.setAttribute('aria-current', 'page');
    button.addEventListener('click', () => {
      currentPage = page;
      renderTable();
    });
    elements.pagination.appendChild(button);
  }
}

function populateOptions() {
  elements.type.innerHTML = '<option value="">Semua jenis</option>' + manifest.jenis_pemilihan
    .map(type => `<option value="${escapeHtml(type.kode)}">${escapeHtml(type.nama)}</option>`).join('');
  elements.district.innerHTML = '<option value="">Semua kecamatan</option>' + manifest.kecamatan
    .map(district => `<option value="${escapeHtml(district.kode)}">${escapeHtml(district.nama)}</option>`).join('');

  elements.districtGrid.innerHTML = manifest.kecamatan.map(district =>
    `<button class="district-button" type="button" data-district="${escapeHtml(district.kode)}">${escapeHtml(district.nama)}</button>`
  ).join('');

  document.querySelectorAll('.district-button').forEach(button => {
    button.addEventListener('click', () => {
      elements.district.value = button.dataset.district;
      currentPage = 1;
      renderTable();
      document.querySelector('#dokumen').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function updateSummary() {
  const verified = manifest.dokumen.filter(document => document.status === 'Terverifikasi').length;
  document.querySelector('#document-count').textContent = verified;
  document.querySelector('#district-count').textContent = manifest.kecamatan.length;
  const target = manifest.kecamatan.length * manifest.jenis_pemilihan.length;
  document.querySelector('#complete-count').textContent = target ? `${Math.round((verified / target) * 100)}%` : '0%';
}

['change', 'input'].forEach(eventName => {
  [elements.year, elements.type, elements.district, elements.status, elements.search].forEach(control => {
    control.addEventListener(eventName, () => {
      currentPage = 1;
      renderTable();
    });
  });
});

document.querySelector('#reset-button').addEventListener('click', () => {
  window.requestAnimationFrame(() => {
    currentPage = 1;
    renderTable();
  });
});

const menuButton = document.querySelector('#menu-button');
const mainNav = document.querySelector('#main-nav');
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  mainNav.classList.toggle('open', !open);
});

mainNav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.querySelectorAll('a').forEach(item => item.classList.toggle('active', item === link));
    menuButton.setAttribute('aria-expanded', 'false');
    mainNav.classList.remove('open');
  });
});

async function loadManifest() {
  for (const url of ['/api/manifest', 'manifest.json']) {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (response.ok) return await response.json();
    } catch {
      // Lanjut ke fallback statis jika endpoint API tidak tersedia.
    }
  }
  throw new Error('Manifest tidak dapat dimuat');
}

loadManifest()
  .then(data => {
    manifest = data;
    populateOptions();
    updateSummary();
    renderTable();
  })
  .catch(() => {
    elements.count.textContent = 'Data tidak dapat dimuat';
    elements.table.innerHTML = '<tr class="empty-row"><td colspan="6"><strong>Manifest belum dapat dibaca</strong>Muati ulang halaman atau hubungi pengelola portal.</td></tr>';
  });
