const PAGE_SIZE = 10;
let manifest = null;
let currentPage = 1;

const elements = {
  year: document.querySelector('#year-filter'),
  type: document.querySelector('#type-filter'),
  district: document.querySelector('#district-filter'),
  status: document.querySelector('#status-filter'),
  search: document.querySelector('#search-input'),
  heroSearch: document.querySelector('#hero-search'),
  heroSearchForm: document.querySelector('#hero-search-form'),
  typeChips: document.querySelector('#type-chips'),
  table: document.querySelector('#document-table'),
  count: document.querySelector('#result-count'),
  pagination: document.querySelector('#pagination'),
  districtGrid: document.querySelector('#district-grid'),
  recentList: document.querySelector('#recent-list')
};

const ICON_DOWNLOAD = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
const ICON_CHECK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px"><polyline points="20 6 9 17 4 12"/></svg>';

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

function syncTypeChips() {
  const active = elements.type.value;
  elements.typeChips.querySelectorAll('.chip').forEach(chip => {
    chip.setAttribute('aria-pressed', String(chip.dataset.type === active));
  });
}

function visibleDocuments() {
  const year = elements.year.value;
  const type = elements.type.value;
  const district = elements.district.value;
  const status = elements.status.value;
  const query = elements.search.value.trim().toLowerCase();

  return manifest.dokumen.filter(doc => {
    const matchesYear = !year || String(doc.tahun) === year;
    const matchesType = !type || doc.jenis === type;
    const matchesDistrict = !district || doc.kecamatan === district;
    const matchesStatus = !status || doc.status === status;
    const haystack = `${getTypeName(doc.jenis)} ${getDistrictName(doc.kecamatan)} ${doc.dapil || ''}`.toLowerCase();
    return matchesYear && matchesType && matchesDistrict && matchesStatus && haystack.includes(query);
  });
}

function renderTable() {
  if (!manifest) return;
  syncTypeChips();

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
    elements.table.innerHTML = pageDocuments.map(doc => {
      const verified = doc.status === 'Terverifikasi' && /^https?:\/\//i.test(doc.url_blob || '');
      const statusIcon = doc.status === 'Terverifikasi' ? ICON_CHECK : '';
      return `<tr>
        <td data-label="Jenis pemilihan"><strong>${escapeHtml(getTypeName(doc.jenis))}</strong></td>
        <td data-label="Kecamatan">${escapeHtml(getDistrictName(doc.kecamatan))}</td>
        <td data-label="Dapil">${escapeHtml(doc.dapil || '-')}</td>
        <td data-label="Status"><span class="status ${getStatusClass(doc.status)}">${statusIcon}${escapeHtml(doc.status)}</span></td>
        <td data-label="Berkas">${doc.ukuran ? escapeHtml(doc.ukuran) : '-'}</td>
        <td class="action-cell">${verified ? `<a class="download-button" href="${escapeHtml(doc.url_blob)}" target="_blank" rel="noopener">${ICON_DOWNLOAD}Unduh PDF</a>` : '<span class="download-button disabled">Belum tersedia</span>'}</td>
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

  elements.typeChips.innerHTML = `<button class="chip" type="button" data-type="" aria-pressed="true">Semua</button>` +
    manifest.jenis_pemilihan.map(type =>
      `<button class="chip" type="button" data-type="${escapeHtml(type.kode)}" aria-pressed="false">${escapeHtml(type.nama)}</button>`
    ).join('');

  elements.typeChips.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      elements.type.value = chip.dataset.type;
      currentPage = 1;
      renderTable();
    });
  });

  const totalJenis = manifest.jenis_pemilihan.length;
  elements.districtGrid.innerHTML = manifest.kecamatan.map(district => {
    const verifiedCount = new Set(
      manifest.dokumen
        .filter(doc => doc.kecamatan === district.kode && doc.status === 'Terverifikasi')
        .map(doc => doc.jenis)
    ).size;
    return `<button class="district-button" type="button" data-district="${escapeHtml(district.kode)}">
      <span>${escapeHtml(district.nama)}</span>
      <span class="district-count${verifiedCount ? ' has-docs' : ''}">${verifiedCount}/${totalJenis}</span>
    </button>`;
  }).join('');

  elements.districtGrid.querySelectorAll('.district-button').forEach(button => {
    button.addEventListener('click', () => {
      elements.district.value = button.dataset.district;
      currentPage = 1;
      renderTable();
      document.querySelector('#dokumen').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

function updateSummary() {
  const verifiedDocs = manifest.dokumen.filter(doc => doc.status === 'Terverifikasi');
  const verified = verifiedDocs.length;
  const districtTotal = manifest.kecamatan.length;
  const target = districtTotal * manifest.jenis_pemilihan.length;
  const percent = target ? Math.min(100, Math.round((verified / target) * 100)) : 0;

  document.querySelector('#document-count').textContent = verified;
  document.querySelector('#district-count').textContent = districtTotal;
  document.querySelector('#complete-count').textContent = `${percent}%`;
  document.querySelector('#progress-ratio').textContent = `${verified} / ${target}`;

  const pemiluCodes = new Set(manifest.jenis_pemilihan.filter(t => t.kategori === 'pemilu').map(t => t.kode));
  const pilkadaCodes = new Set(manifest.jenis_pemilihan.filter(t => t.kategori === 'pilkada').map(t => t.kode));
  const pemiluTarget = pemiluCodes.size * districtTotal;
  const pilkadaTarget = pilkadaCodes.size * districtTotal;
  const pemiluDone = verifiedDocs.filter(doc => pemiluCodes.has(doc.jenis)).length;
  const pilkadaDone = verifiedDocs.filter(doc => pilkadaCodes.has(doc.jenis)).length;

  document.querySelector('#pemilu-count').textContent = `${pemiluDone} / ${pemiluTarget}`;
  document.querySelector('#pilkada-count').textContent = `${pilkadaDone} / ${pilkadaTarget}`;
  document.querySelector('#pemilu-bar').style.width = `${pemiluTarget ? Math.min(100, (pemiluDone / pemiluTarget) * 100) : 0}%`;
  document.querySelector('#pilkada-bar').style.width = `${pilkadaTarget ? Math.min(100, (pilkadaDone / pilkadaTarget) * 100) : 0}%`;

  const recent = [...verifiedDocs].reverse().slice(0, 3);
  if (!recent.length) {
    elements.recentList.innerHTML = '<li class="recent-empty">Belum ada dokumen terverifikasi yang ditayangkan.</li>';
  } else {
    elements.recentList.innerHTML = recent.map(doc => {
      const safeUrl = /^https?:\/\//i.test(doc.url_blob || '') ? escapeHtml(doc.url_blob) : '#dokumen';
      return `<li class="recent-item">
        <a href="${safeUrl}" target="_blank" rel="noopener">
          <div>
            <strong>${escapeHtml(getTypeName(doc.jenis))} · ${escapeHtml(getDistrictName(doc.kecamatan))}</strong>
            <span>${escapeHtml(doc.ukuran || '-')} · ${escapeHtml(doc.tanggal_unggah || '-')}</span>
          </div>
          ${ICON_DOWNLOAD}
        </a>
      </li>`;
    }).join('');
  }
}

['change', 'input'].forEach(eventName => {
  [elements.year, elements.type, elements.district, elements.status, elements.search].forEach(control => {
    control.addEventListener(eventName, () => {
      currentPage = 1;
      renderTable();
    });
  });
});

elements.heroSearchForm.addEventListener('submit', event => {
  event.preventDefault();
  elements.search.value = elements.heroSearch.value;
  currentPage = 1;
  renderTable();
  document.querySelector('#dokumen').scrollIntoView({ behavior: 'smooth' });
});

document.querySelector('#reset-button').addEventListener('click', () => {
  elements.heroSearch.value = '';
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
    elements.recentList.innerHTML = '<li class="recent-empty">Data belum dapat dimuat.</li>';
    elements.table.innerHTML = '<tr class="empty-row"><td colspan="6"><strong>Manifest belum dapat dibaca</strong>Muati ulang halaman atau hubungi pengelola portal.</td></tr>';
  });
