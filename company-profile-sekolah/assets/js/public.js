/* ==================================================================
   PUBLIC VISITOR VIEW (FITUR PENGLIHAT)
================================================================== */
let publicBeritaList = [];
let publicGuruList = [];
let publicGaleriList = [];
let activeBeritaKategori = 'Semua';

document.addEventListener('DOMContentLoaded', () => {
    const navToggle = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', () => navLinks.classList.remove('open'));
        });
    }

    document.querySelectorAll('.close-modal').forEach((btn) => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal-overlay');
            if (modal) modal.classList.remove('active');
        });
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('active');
        });
    });

    updateAdminButtonLabel();
    loadPublicPortal();
});

function updateAdminButtonLabel() {
    const btn = document.getElementById('navAdminBtn');
    if (!btn) return;
    if (localStorage.getItem('adminUser')) {
        btn.href = 'pages/dashboard.html';
        btn.innerHTML = '<i class="fas fa-tachometer-alt"></i> Dashboard Admin';
    }
}

async function loadPublicPortal() {
    try {
        const [profil, guru, siswa, berita, pengumuman, prestasi, galeri] = await Promise.all([
            dbGetById('sekolah', 1),
            dbGetAll('guru'),
            dbGetAll('siswa'),
            dbGetAll('berita'),
            dbGetAll('pengumuman'),
            dbGetAll('prestasi'),
            dbGetAll('galeri')
        ]);

        renderProfil(profil);

        const publishedNews = berita
            .filter((b) => b.status === 'Published')
            .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);
        publicBeritaList = publishedNews;

        const activeAnnouncements = pengumuman
            .filter((p) => p.status === 'Aktif')
            .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);

        publicGuruList = guru.filter((g) => g.status === 'Aktif');
        publicGaleriList = [...galeri].sort((a, b) => b.id - a.id);
        const sortedPrestasi = [...prestasi].sort((a, b) => (b.tahun || '').localeCompare(a.tahun || '') || b.id - a.id);

        document.getElementById('pubTotalGuru').textContent = guru.length;
        document.getElementById('pubTotalSiswa').textContent = siswa.length;
        document.getElementById('pubTotalBerita').textContent = publishedNews.length;
        document.getElementById('pubTotalPrestasi').textContent = prestasi.length;

        renderPengumuman(activeAnnouncements);
        renderBerita(publishedNews);
        renderGuru(publicGuruList);
        renderPrestasi(sortedPrestasi);
        renderGaleri(publicGaleriList);

        bindFilters();
    } catch (error) {
        console.error('Gagal memuat data halaman pengunjung:', error);
    }
}

function renderProfil(profil) {
    if (!profil) return;
    document.title = `${profil.nama} - Profil Sekolah`;
    document.getElementById('navSchoolName').textContent = profil.nama;
    document.getElementById('heroSchoolName').textContent = profil.nama;
    document.getElementById('heroNpsn').textContent = profil.npsn;
    document.getElementById('heroDescription').textContent = profil.deskripsi || '';

    if (profil.logo) {
        document.getElementById('navBrandIcon').innerHTML = `<img src="${escapeHtml(profil.logo)}" alt="Logo">`;
    }

    document.getElementById('pubKepsek').textContent = profil.kepsek || '-';
    document.getElementById('pubNpsn').textContent = profil.npsn || '-';
    document.getElementById('pubAlamat').textContent = profil.alamat || '-';
    document.getElementById('pubEmail').textContent = profil.email || '-';
    document.getElementById('pubTelepon').textContent = profil.telepon || '-';
    document.getElementById('pubWebsite').textContent = profil.website || '-';
    document.getElementById('pubVisi').textContent = profil.visi || '-';
    document.getElementById('pubMisi').textContent = profil.misi || '-';

    document.getElementById('footerSchoolName').textContent = profil.nama;
    document.getElementById('footerAddress').textContent = `${profil.alamat} | ${profil.telepon} | ${profil.email}`;
}

function renderPengumuman(list) {
    const container = document.getElementById('pubPengumumanList');
    container.innerHTML = '';
    if (list.length === 0) {
        container.innerHTML = '<div class="empty-state">Belum ada pengumuman aktif saat ini.</div>';
        return;
    }

    list.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'card announcement-item';
        card.innerHTML = `
            <div class="announcement-date"><i class="far fa-calendar-alt"></i> ${escapeHtml(formatTanggalIndo(item.tanggal))}</div>
            <h3>${escapeHtml(item.judul)}</h3>
            <p class="section-subtitle">${escapeHtml(item.isi)}</p>
        `;
        container.appendChild(card);
    });
}

function renderBerita(list) {
    const container = document.getElementById('pubBeritaList');
    container.innerHTML = '';
    if (list.length === 0) {
        container.innerHTML = '<div class="empty-state">Belum ada berita yang dipublikasikan.</div>';
        return;
    }

    list.forEach((item) => {
        const excerpt = (item.isi || '').length > 110
            ? `${item.isi.slice(0, 110)}...`
            : (item.isi || 'Klik selengkapnya untuk membaca informasi lengkap.');
        const thumbHtml = item.gambar
            ? `<img src="${escapeHtml(item.gambar)}" alt="${escapeHtml(item.judul)}">`
            : '<i class="fas fa-newspaper"></i>';

        const card = document.createElement('article');
        card.className = 'card news-card';
        card.innerHTML = `
            <div class="news-thumb">${thumbHtml}</div>
            <div class="news-body">
                <div class="news-meta">
                    <span class="badge badge-primary">${escapeHtml(item.kategori)}</span>
                    <span>${escapeHtml(formatTanggalIndo(item.tanggal))}</span>
                </div>
                <h3>${escapeHtml(item.judul)}</h3>
                <p class="news-excerpt">${escapeHtml(excerpt)}</p>
                <button class="btn btn-outline" onclick="openBeritaModal(${item.id})">Baca Selengkapnya</button>
            </div>
        `;
        container.appendChild(card);
    });
}

function renderGuru(list) {
    const tbody = document.getElementById('pubGuruBody');
    tbody.innerHTML = '';
    if (list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">Data guru tidak ditemukan.</td></tr>';
        return;
    }

    list.forEach((item) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.mapel)}</td>
            <td>${escapeHtml(item.jabatan)}</td>
            <td><span class="badge badge-success">${escapeHtml(item.status)}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderPrestasi(list) {
    const container = document.getElementById('pubPrestasiList');
    container.innerHTML = '';
    if (list.length === 0) {
        container.innerHTML = '<div class="empty-state">Belum ada data prestasi.</div>';
        return;
    }

    list.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="news-meta">
                <span class="badge badge-warning">${escapeHtml(item.tingkat)} - ${escapeHtml(item.tahun)}</span>
                <span class="badge badge-primary">${escapeHtml(item.kategori)}</span>
            </div>
            <h3>${escapeHtml(item.nama)}</h3>
            <p class="section-subtitle"><strong>Peraih:</strong> ${escapeHtml(item.siswa)}</p>
            ${item.keterangan ? `<p class="section-subtitle">${escapeHtml(item.keterangan)}</p>` : ''}
        `;
        container.appendChild(card);
    });
}

function renderGaleri(list) {
    const container = document.getElementById('pubGaleriList');
    container.innerHTML = '';
    if (list.length === 0) {
        container.innerHTML = '<div class="empty-state">Belum ada foto galeri.</div>';
        return;
    }

    list.forEach((item) => {
        const card = document.createElement('div');
        card.className = 'card gallery-card';
        card.onclick = () => openGaleriPreview(item.id);
        card.innerHTML = `
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.judul)}" class="gallery-img">
            <div class="gallery-info">
                <h4>${escapeHtml(item.judul)}</h4>
                <p><i class="far fa-calendar-alt"></i> ${escapeHtml(formatTanggalIndo(item.tanggal))}</p>
            </div>
        `;
        container.appendChild(card);
    });
}

function bindFilters() {
    const searchBerita = document.getElementById('pubSearchBerita');
    const filterButtons = document.querySelectorAll('#beritaCategoryFilters button');

    const applyBeritaFilter = () => {
        const query = (searchBerita ? searchBerita.value : '').toLowerCase();
        const filtered = publicBeritaList.filter((item) => {
            const matchCat = activeBeritaKategori === 'Semua' || item.kategori === activeBeritaKategori;
            const matchText = item.judul.toLowerCase().includes(query) || (item.isi || '').toLowerCase().includes(query);
            return matchCat && matchText;
        });
        renderBerita(filtered);
    };

    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            filterButtons.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            activeBeritaKategori = btn.dataset.category || 'Semua';
            applyBeritaFilter();
        });
    });

    if (searchBerita) {
        searchBerita.addEventListener('input', applyBeritaFilter);
    }

    const searchGuru = document.getElementById('pubSearchGuru');
    if (searchGuru) {
        searchGuru.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            const filtered = publicGuruList.filter((g) =>
                g.nama.toLowerCase().includes(q) || g.mapel.toLowerCase().includes(q)
            );
            renderGuru(filtered);
        });
    }
}

function openBeritaModal(id) {
    const item = publicBeritaList.find((b) => b.id === id);
    if (!item) return;

    document.getElementById('modalBeritaTitle').textContent = item.judul;
    document.getElementById('modalBeritaMeta').textContent =
        `${item.kategori} | ${item.penulis || 'Admin'} | ${formatTanggalIndo(item.tanggal)}`;

    const imgWrap = document.getElementById('modalBeritaImgWrap');
    if (item.gambar) {
        imgWrap.innerHTML = `<img src="${escapeHtml(item.gambar)}" alt="${escapeHtml(item.judul)}" style="width:100%; max-height:280px; object-fit:cover; border-radius:8px; margin-bottom:1rem;">`;
    } else {
        imgWrap.innerHTML = '';
    }

    document.getElementById('modalBeritaBody').textContent = item.isi || '';
    document.getElementById('beritaDetailModal').classList.add('active');
}

function openGaleriPreview(id) {
    const item = publicGaleriList.find((g) => g.id === id);
    if (!item) return;

    document.getElementById('modalGaleriTitle').textContent = item.judul;
    document.getElementById('modalGaleriImg').src = item.img;
    document.getElementById('modalGaleriImg').alt = item.judul;
    document.getElementById('modalGaleriDate').textContent = formatTanggalIndo(item.tanggal);
    document.getElementById('galeriPreviewModal').classList.add('active');
}
