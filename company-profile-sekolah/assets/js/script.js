/* ==================================================================
   STATE & UI HELPERS (ADMIN PANEL)
================================================================== */
let guruList = [];
let siswaList = [];
let beritaList = [];
let galeriList = [];
let pengumumanList = [];
let prestasiList = [];

let editingGuruId = null;
let editingSiswaId = null;
let editingGaleriId = null;
let editingPengumumanId = null;
let editingPrestasiId = null;

let itemToDelete = null;
let typeToDelete = null;

function readFileAsDataUrl(fileInput) {
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return Promise.resolve('');
    if (file.size > 2 * 1024 * 1024) {
        return Promise.reject(new Error('Ukuran gambar maksimal 2 MB.'));
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.readAsDataURL(file);
    });
}

/* ==================================================================
   GLOBAL FUNCTIONS & AUTH
================================================================== */
function checkAuth() {
    const path = window.location.pathname;
    const isLogin = path.endsWith('/login.html') || path.endsWith('login.html');
    const user = localStorage.getItem('adminUser');

    if (!user && !isLogin) {
        window.location.href = '../login.html';
    }
    if (user && isLogin) {
        window.location.href = 'pages/dashboard.html';
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const err = document.getElementById('login-error');

    err.style.display = 'none';
    try {
        const admin = await dbGetByIndex('admin', 'username', username);
        if (!admin || admin.password !== password) {
            err.style.display = 'block';
            err.textContent = 'Username atau Password salah!';
            return;
        }
        localStorage.setItem('adminUser', admin.username);
        window.location.href = 'pages/dashboard.html';
    } catch (error) {
        err.style.display = 'block';
        err.textContent = error.message || 'Gagal memproses login.';
    }
}

function handleLogout() {
    localStorage.removeItem('adminUser');
    window.location.href = '../login.html';
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.toggle('open');
}

function togglePasswordVisibility() {
    const passInput = document.getElementById('password');
    const toggleIcon = document.getElementById('toggleIcon');
    if (passInput.type === 'password') {
        passInput.type = 'text';
        toggleIcon.classList.remove('fa-eye');
        toggleIcon.classList.add('fa-eye-slash');
    } else {
        passInput.type = 'password';
        toggleIcon.classList.remove('fa-eye-slash');
        toggleIcon.classList.add('fa-eye');
    }
}

function setActiveMenu() {
    const currentPath = window.location.pathname.split('/').pop();
    const links = document.querySelectorAll('.sidebar-menu .menu-item');
    links.forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        }
    });
}

function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('active');
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.remove('active');
}

/* ==================================================================
   PAGE INITIALIZATION
================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();

    const toggleBtn = document.getElementById('toggleSidebarBtn');
    if (toggleBtn) toggleBtn.addEventListener('click', toggleSidebar);

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal-overlay');
            if (modal) modal.classList.remove('active');
        });
    });

    setActiveMenu();

    initDashboard();
    initDataGuru();
    initDataSiswa();
    initDataBerita();
    initFormBerita();
    initProfilSekolah();
    initGaleri();
    initPengumuman();
    initPrestasi();
    initLaporan();
});

/* ==================================================================
   DASHBOARD LOGIC
================================================================== */
async function initDashboard() {
    const dashCanvas = document.getElementById('dashboardChart');
    if (!dashCanvas) return;

    try {
        const [guru, siswa, berita, prestasi] = await Promise.all([
            dbGetAll('guru'),
            dbGetAll('siswa'),
            dbGetAll('berita'),
            dbGetAll('prestasi')
        ]);

        document.getElementById('totalGuru').innerText = guru.length;
        document.getElementById('totalSiswa').innerText = siswa.length;
        document.getElementById('totalBerita').innerText = berita.length;
        document.getElementById('totalPrestasi').innerText = prestasi.length;

        new Chart(dashCanvas, {
            type: 'bar',
            data: {
                labels: ['2022', '2023', '2024', '2025', '2026'],
                datasets: [{
                    label: 'Jumlah Siswa Baru',
                    data: [120, 150, 140, 160, 180],
                    backgroundColor: '#1976D2',
                    borderRadius: 4
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Statistik Pendaftaran Siswa' }
                }
            }
        });

        const tableBody = document.getElementById('recentNewsTable');
        if (tableBody) {
            tableBody.innerHTML = '';
            const sortedNews = [...berita].sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || b.id - a.id);
            sortedNews.slice(0, 3).forEach(b => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${escapeHtml(b.judul)}</td>
                    <td><span class="badge badge-primary">${escapeHtml(b.kategori)}</span></td>
                    <td>${escapeHtml(b.tanggal)}</td>
                `;
                tableBody.appendChild(tr);
            });
        }
    } catch (error) {
        console.error(error);
    }
}

/* ==================================================================
   CRUD GURU
================================================================== */
function renderGuruTable(data) {
    const tableBody = document.getElementById('tableGuruBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (data.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Data tidak ditemukan</td></tr>';
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.nip)}</td>
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.jk)}</td>
            <td>${escapeHtml(item.mapel)}</td>
            <td>${escapeHtml(item.jabatan)}</td>
            <td><span class="badge ${item.status === 'Aktif' ? 'badge-success' : 'badge-danger'}">${escapeHtml(item.status)}</span></td>
            <td>
                <button class="btn btn-icon btn-primary" onclick="openEditGuruModal(${item.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-icon btn-danger" onclick="confirmDelete('guru', ${item.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function initDataGuru() {
    const tableBody = document.getElementById('tableGuruBody');
    if (!tableBody) return;

    try {
        guruList = await dbGetAll('guru');
        renderGuruTable(guruList);
    } catch (error) {
        alert(error.message);
    }

    const searchInput = document.getElementById('searchGuru');
    if (searchInput && !searchInput.dataset.bound) {
        searchInput.dataset.bound = '1';
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const filtered = guruList.filter(g =>
                g.nama.toLowerCase().includes(val) || g.nip.toLowerCase().includes(val)
            );
            renderGuruTable(filtered);
        });
    }
}

function openAddGuruModal() {
    editingGuruId = null;
    document.getElementById('guruModalTitle').textContent = 'Tambah Data Guru';
    document.getElementById('formGuru').reset();
    showModal('tambahModal');
}

function openEditGuruModal(id) {
    const guru = guruList.find(item => item.id === id);
    if (!guru) return;
    editingGuruId = id;
    document.getElementById('guruModalTitle').textContent = 'Edit Data Guru';
    document.getElementById('guruNip').value = guru.nip;
    document.getElementById('guruNama').value = guru.nama;
    document.getElementById('guruJk').value = guru.jk;
    document.getElementById('guruMapel').value = guru.mapel;
    showModal('tambahModal');
}

async function handleGuruSubmit(e) {
    e.preventDefault();
    const baseData = {
        nip: document.getElementById('guruNip').value.trim(),
        nama: document.getElementById('guruNama').value.trim(),
        jk: document.getElementById('guruJk').value,
        mapel: document.getElementById('guruMapel').value.trim()
    };

    try {
        if (editingGuruId) {
            const existing = guruList.find(item => item.id === editingGuruId) || {};
            await dbPut('guru', {
                id: editingGuruId,
                jabatan: existing.jabatan || 'Guru Tetap',
                status: existing.status || 'Aktif',
                ...baseData
            });
        } else {
            await dbAdd('guru', {
                ...baseData,
                jabatan: 'Guru Tetap',
                status: 'Aktif'
            });
        }
        hideModal('tambahModal');
        await initDataGuru();
    } catch (error) {
        alert(error.message);
    }
}

/* ==================================================================
   CRUD SISWA
================================================================== */
function renderSiswaTable(data) {
    const tableBody = document.getElementById('tableSiswaBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (data.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Data tidak ditemukan</td></tr>';
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.nis)}</td>
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.jk)}</td>
            <td>${escapeHtml(item.kelas)}</td>
            <td>${escapeHtml(item.jurusan)}</td>
            <td><span class="badge ${item.status === 'Aktif' ? 'badge-success' : 'badge-danger'}">${escapeHtml(item.status)}</span></td>
            <td>
                <button class="btn btn-icon btn-primary" onclick="openEditSiswaModal(${item.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-icon btn-danger" onclick="confirmDelete('siswa', ${item.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function initDataSiswa() {
    const tableBody = document.getElementById('tableSiswaBody');
    if (!tableBody) return;

    try {
        siswaList = await dbGetAll('siswa');
        renderSiswaTable(siswaList);
    } catch (error) {
        alert(error.message);
    }

    const searchInput = document.getElementById('searchSiswa');
    if (searchInput && !searchInput.dataset.bound) {
        searchInput.dataset.bound = '1';
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const filtered = siswaList.filter(s =>
                s.nama.toLowerCase().includes(val) || s.nis.toLowerCase().includes(val)
            );
            renderSiswaTable(filtered);
        });
    }
}

function openAddSiswaModal() {
    editingSiswaId = null;
    document.getElementById('siswaModalTitle').textContent = 'Tambah Data Siswa';
    document.getElementById('formSiswa').reset();
    showModal('tambahModal');
}

function openEditSiswaModal(id) {
    const siswa = siswaList.find(item => item.id === id);
    if (!siswa) return;
    editingSiswaId = id;
    document.getElementById('siswaModalTitle').textContent = 'Edit Data Siswa';
    document.getElementById('siswaNis').value = siswa.nis;
    document.getElementById('siswaNama').value = siswa.nama;
    document.getElementById('siswaJk').value = siswa.jk;
    document.getElementById('siswaKelas').value = siswa.kelas;
    document.getElementById('siswaJurusan').value = siswa.jurusan;
    showModal('tambahModal');
}

async function handleSiswaSubmit(e) {
    e.preventDefault();
    const baseData = {
        nis: document.getElementById('siswaNis').value.trim(),
        nama: document.getElementById('siswaNama').value.trim(),
        jk: document.getElementById('siswaJk').value,
        kelas: document.getElementById('siswaKelas').value.trim(),
        jurusan: document.getElementById('siswaJurusan').value.trim()
    };

    try {
        if (editingSiswaId) {
            const existing = siswaList.find(item => item.id === editingSiswaId) || {};
            await dbPut('siswa', {
                id: editingSiswaId,
                status: existing.status || 'Aktif',
                ...baseData
            });
        } else {
            await dbAdd('siswa', {
                ...baseData,
                status: 'Aktif'
            });
        }
        hideModal('tambahModal');
        await initDataSiswa();
    } catch (error) {
        alert(error.message);
    }
}

/* ==================================================================
   CRUD BERITA
================================================================== */
function renderBeritaTable(data) {
    const tableBody = document.getElementById('tableBeritaBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (data.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Data tidak ditemukan</td></tr>';
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.id)}</td>
            <td>${escapeHtml(item.judul)}</td>
            <td>${escapeHtml(item.kategori)}</td>
            <td>${escapeHtml(item.penulis)}</td>
            <td>${escapeHtml(item.tanggal)}</td>
            <td><span class="badge ${item.status === 'Published' ? 'badge-success' : 'badge-warning'}">${escapeHtml(item.status)}</span></td>
            <td>
                <a href="form-berita.html?id=${item.id}" class="btn btn-icon btn-primary"><i class="fas fa-edit"></i></a>
                <button class="btn btn-icon btn-danger" onclick="confirmDelete('berita', ${item.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function initDataBerita() {
    const tableBody = document.getElementById('tableBeritaBody');
    if (!tableBody) return;

    try {
        const rows = await dbGetAll('berita');
        beritaList = rows.sort((a, b) => b.id - a.id);
        renderBeritaTable(beritaList);
    } catch (error) {
        alert(error.message);
    }

    const searchInput = document.getElementById('searchBerita');
    if (searchInput && !searchInput.dataset.bound) {
        searchInput.dataset.bound = '1';
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const filtered = beritaList.filter(b =>
                b.judul.toLowerCase().includes(val) || b.kategori.toLowerCase().includes(val)
            );
            renderBeritaTable(filtered);
        });
    }
}

async function initFormBerita() {
    const form = document.getElementById('formBerita');
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('id');
    let existingItem = null;

    if (editId) {
        try {
            existingItem = await dbGetById('berita', editId);
            if (existingItem) {
                document.getElementById('beritaJudul').value = existingItem.judul || '';
                document.getElementById('beritaKategori').value = existingItem.kategori || 'Akademik';
                document.getElementById('beritaPenulis').value = existingItem.penulis || 'Admin';
                document.getElementById('beritaTanggal').value = existingItem.tanggal || '';
                document.getElementById('beritaIsi').value = existingItem.isi || '';
                document.getElementById('beritaStatus').value = existingItem.status || 'Draft';
            }
        } catch (error) {
            alert(error.message);
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const gambarData = await readFileAsDataUrl(document.getElementById('beritaGambar'));
            const payload = {
                judul: document.getElementById('beritaJudul').value.trim(),
                kategori: document.getElementById('beritaKategori').value,
                penulis: document.getElementById('beritaPenulis').value.trim() || 'Admin',
                tanggal: document.getElementById('beritaTanggal').value,
                gambar: gambarData || (existingItem ? existingItem.gambar || '' : ''),
                isi: document.getElementById('beritaIsi').value.trim(),
                status: document.getElementById('beritaStatus').value
            };

            if (editId && existingItem) {
                await dbPut('berita', { ...payload, id: Number(editId) });
            } else {
                await dbAdd('berita', payload);
            }
            alert('Berita berhasil disimpan ke database!');
            window.location.href = 'berita.html';
        } catch (error) {
            alert(error.message);
        }
    });
}

/* ==================================================================
   PROFIL SEKOLAH
================================================================== */
async function initProfilSekolah() {
    const form = document.getElementById('formProfilSekolah');
    if (!form) return;

    let existingProfil = null;
    try {
        existingProfil = await dbGetById('sekolah', 1);
        if (existingProfil) {
            document.getElementById('namaSekolah').value = existingProfil.nama || '';
            document.getElementById('npsn').value = existingProfil.npsn || '';
            document.getElementById('alamat').value = existingProfil.alamat || '';
            document.getElementById('email').value = existingProfil.email || '';
            document.getElementById('telepon').value = existingProfil.telepon || '';
            document.getElementById('website').value = existingProfil.website || '';
            document.getElementById('kepsek').value = existingProfil.kepsek || '';
            document.getElementById('deskripsi').value = existingProfil.deskripsi || '';
            document.getElementById('visi').value = existingProfil.visi || '';
            document.getElementById('misi').value = existingProfil.misi || '';
        }
    } catch (error) {
        alert(error.message);
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
            const logoData = await readFileAsDataUrl(document.getElementById('logoSekolah'));
            const payload = {
                id: 1,
                nama: document.getElementById('namaSekolah').value.trim(),
                npsn: document.getElementById('npsn').value.trim(),
                alamat: document.getElementById('alamat').value.trim(),
                email: document.getElementById('email').value.trim(),
                telepon: document.getElementById('telepon').value.trim(),
                website: document.getElementById('website').value.trim(),
                kepsek: document.getElementById('kepsek').value.trim(),
                deskripsi: document.getElementById('deskripsi').value.trim(),
                visi: document.getElementById('visi').value.trim(),
                misi: document.getElementById('misi').value.trim(),
                logo: logoData || (existingProfil ? existingProfil.logo || '' : '')
            };

            existingProfil = await dbPut('sekolah', payload);
            alert('Data Profil Sekolah berhasil disimpan ke database!');
        } catch (error) {
            alert(error.message);
        }
    });
}

/* ==================================================================
   CRUD GALERI
================================================================== */
function renderGaleriGrid(data) {
    const container = document.getElementById('galleryContainer');
    if (!container) return;

    container.innerHTML = '';
    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state">Belum ada foto galeri.</div>';
        return;
    }

    data.forEach(item => {
        const card = document.createElement('div');
        card.className = 'gallery-card';
        card.innerHTML = `
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.judul)}" class="gallery-img">
            <div class="gallery-info">
                <h4>${escapeHtml(item.judul)}</h4>
                <p class="text-muted"><i class="far fa-calendar-alt"></i> ${escapeHtml(formatTanggalIndo(item.tanggal))}</p>
                <div class="gallery-actions">
                    <button class="btn btn-outline btn-icon" title="Edit" onclick="openEditGaleriModal(${item.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-danger btn-icon" title="Hapus" onclick="confirmDelete('galeri', ${item.id})"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}

async function initGaleri() {
    const container = document.getElementById('galleryContainer');
    if (!container) return;

    try {
        const rows = await dbGetAll('galeri');
        galeriList = rows.sort((a, b) => b.id - a.id);
        renderGaleriGrid(galeriList);
    } catch (error) {
        alert(error.message);
    }
}

function openAddGaleriModal() {
    editingGaleriId = null;
    document.getElementById('galeriModalTitle').textContent = 'Tambah Foto Galeri';
    document.getElementById('formGaleri').reset();
    showModal('galeriModal');
}

function openEditGaleriModal(id) {
    const item = galeriList.find(g => g.id === id);
    if (!item) return;
    editingGaleriId = id;
    document.getElementById('galeriModalTitle').textContent = 'Edit Foto Galeri';
    document.getElementById('galeriJudul').value = item.judul;
    document.getElementById('galeriTanggal').value = item.tanggal;
    document.getElementById('galeriImgUrl').value = item.img;
    document.getElementById('galeriImgFile').value = '';
    showModal('galeriModal');
}

async function handleGaleriSubmit(e) {
    e.preventDefault();
    try {
        const uploadedImg = await readFileAsDataUrl(document.getElementById('galeriImgFile'));
        const urlImg = document.getElementById('galeriImgUrl').value.trim();
        const existing = editingGaleriId ? galeriList.find(g => g.id === editingGaleriId) : null;
        const payload = {
            judul: document.getElementById('galeriJudul').value.trim(),
            tanggal: document.getElementById('galeriTanggal').value,
            img: uploadedImg || urlImg || (existing ? existing.img : 'https://via.placeholder.com/400x250.png?text=Galeri+Sekolah')
        };

        if (editingGaleriId) {
            await dbPut('galeri', { ...payload, id: editingGaleriId });
        } else {
            await dbAdd('galeri', payload);
        }
        hideModal('galeriModal');
        await initGaleri();
    } catch (error) {
        alert(error.message);
    }
}

/* ==================================================================
   CRUD PENGUMUMAN
================================================================== */
function renderPengumumanTable(data) {
    const tableBody = document.getElementById('tablePengumumanBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (data.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Data tidak ditemukan</td></tr>';
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.judul)}</td>
            <td>${escapeHtml(item.isi)}</td>
            <td>${escapeHtml(item.tanggal)}</td>
            <td><span class="badge ${item.status === 'Aktif' ? 'badge-success' : 'badge-warning'}">${escapeHtml(item.status)}</span></td>
            <td>
                <button class="btn btn-icon btn-primary" onclick="openEditPengumumanModal(${item.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-icon btn-danger" onclick="confirmDelete('pengumuman', ${item.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function initPengumuman() {
    const tableBody = document.getElementById('tablePengumumanBody');
    if (!tableBody) return;

    try {
        const rows = await dbGetAll('pengumuman');
        pengumumanList = rows.sort((a, b) => b.id - a.id);
        renderPengumumanTable(pengumumanList);
    } catch (error) {
        alert(error.message);
    }
}

function openAddPengumumanModal() {
    editingPengumumanId = null;
    document.getElementById('pengumumanModalTitle').textContent = 'Tambah Pengumuman';
    document.getElementById('formPengumuman').reset();
    showModal('pengumumanModal');
}

function openEditPengumumanModal(id) {
    const item = pengumumanList.find(p => p.id === id);
    if (!item) return;
    editingPengumumanId = id;
    document.getElementById('pengumumanModalTitle').textContent = 'Edit Pengumuman';
    document.getElementById('pengumumanJudul').value = item.judul;
    document.getElementById('pengumumanIsi').value = item.isi;
    document.getElementById('pengumumanTanggal').value = item.tanggal;
    document.getElementById('pengumumanStatus').value = item.status;
    showModal('pengumumanModal');
}

async function handlePengumumanSubmit(e) {
    e.preventDefault();
    const payload = {
        judul: document.getElementById('pengumumanJudul').value.trim(),
        isi: document.getElementById('pengumumanIsi').value.trim(),
        tanggal: document.getElementById('pengumumanTanggal').value,
        status: document.getElementById('pengumumanStatus').value
    };

    try {
        if (editingPengumumanId) {
            await dbPut('pengumuman', { ...payload, id: editingPengumumanId });
        } else {
            await dbAdd('pengumuman', payload);
        }
        hideModal('pengumumanModal');
        await initPengumuman();
    } catch (error) {
        alert(error.message);
    }
}

/* ==================================================================
   CRUD PRESTASI
================================================================== */
function renderPrestasiTable(data) {
    const tableBody = document.getElementById('tablePrestasiBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    if (data.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6" class="empty-state">Data tidak ditemukan</td></tr>';
        return;
    }

    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(item.nama)}</td>
            <td>${escapeHtml(item.kategori)}</td>
            <td>${escapeHtml(item.tingkat)}</td>
            <td>${escapeHtml(item.tahun)}</td>
            <td>${escapeHtml(item.siswa)}</td>
            <td>
                <button class="btn btn-icon btn-primary" onclick="openEditPrestasiModal(${item.id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-icon btn-danger" onclick="confirmDelete('prestasi', ${item.id})"><i class="fas fa-trash"></i></button>
            </td>
        `;
        tableBody.appendChild(tr);
    });
}

async function initPrestasi() {
    const tableBody = document.getElementById('tablePrestasiBody');
    if (!tableBody) return;

    try {
        const rows = await dbGetAll('prestasi');
        prestasiList = rows.sort((a, b) => b.id - a.id);
        renderPrestasiTable(prestasiList);
    } catch (error) {
        alert(error.message);
    }
}

function openAddPrestasiModal() {
    editingPrestasiId = null;
    document.getElementById('prestasiModalTitle').textContent = 'Tambah Data Prestasi';
    document.getElementById('formPrestasi').reset();
    showModal('prestasiModal');
}

function openEditPrestasiModal(id) {
    const item = prestasiList.find(p => p.id === id);
    if (!item) return;
    editingPrestasiId = id;
    document.getElementById('prestasiModalTitle').textContent = 'Edit Data Prestasi';
    document.getElementById('prestasiNama').value = item.nama;
    document.getElementById('prestasiKategori').value = item.kategori;
    document.getElementById('prestasiTingkat').value = item.tingkat;
    document.getElementById('prestasiTahun').value = item.tahun;
    document.getElementById('prestasiSiswa').value = item.siswa;
    showModal('prestasiModal');
}

async function handlePrestasiSubmit(e) {
    e.preventDefault();
    const existing = editingPrestasiId ? prestasiList.find(p => p.id === editingPrestasiId) : null;
    const payload = {
        nama: document.getElementById('prestasiNama').value.trim(),
        kategori: document.getElementById('prestasiKategori').value.trim(),
        tingkat: document.getElementById('prestasiTingkat').value.trim(),
        tahun: document.getElementById('prestasiTahun').value.trim(),
        siswa: document.getElementById('prestasiSiswa').value.trim(),
        keterangan: existing ? existing.keterangan || '' : ''
    };

    try {
        if (editingPrestasiId) {
            await dbPut('prestasi', { ...payload, id: editingPrestasiId });
        } else {
            await dbAdd('prestasi', payload);
        }
        hideModal('prestasiModal');
        await initPrestasi();
    } catch (error) {
        alert(error.message);
    }
}

/* ==================================================================
   LAPORAN & DELETE HANDLER
================================================================== */
async function initLaporan() {
    const btnCetak = document.getElementById('btnCetak');
    if (!btnCetak) return;

    btnCetak.addEventListener('click', () => {
        window.print();
    });

    try {
        const [guru, siswa, berita, prestasi] = await Promise.all([
            dbGetAll('guru'),
            dbGetAll('siswa'),
            dbGetAll('berita'),
            dbGetAll('prestasi')
        ]);
        document.getElementById('lapTotalGuru').innerText = guru.length;
        document.getElementById('lapTotalSiswa').innerText = siswa.length;
        document.getElementById('lapTotalBerita').innerText = berita.length;
        document.getElementById('lapTotalPrestasi').innerText = prestasi.length;
    } catch (error) {
        console.error(error);
    }
}

function csvEscape(value) {
    const str = String(value ?? '');
    if (/[",\r\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

async function exportLaporanCsv() {
    try {
        const [guru, siswa, berita, prestasi, pengumuman, galeri] = await Promise.all([
            dbGetAll('guru'),
            dbGetAll('siswa'),
            dbGetAll('berita'),
            dbGetAll('prestasi'),
            dbGetAll('pengumuman'),
            dbGetAll('galeri')
        ]);

        const rows = [
            ['LAPORAN RINGKASAN DATA SEKOLAH'],
            ['Kategori', 'Jumlah'],
            ['Total Guru', guru.length],
            ['Total Siswa', siswa.length],
            ['Total Berita', berita.length],
            ['Total Prestasi', prestasi.length],
            ['Total Pengumuman', pengumuman.length],
            ['Total Galeri', galeri.length],
            [],
            ['DATA GURU'],
            ['NIP', 'Nama', 'Jenis Kelamin', 'Mapel', 'Jabatan', 'Status'],
            ...guru.map(g => [g.nip, g.nama, g.jk, g.mapel, g.jabatan, g.status]),
            [],
            ['DATA SISWA'],
            ['NIS', 'Nama', 'Jenis Kelamin', 'Kelas', 'Jurusan', 'Status'],
            ...siswa.map(s => [s.nis, s.nama, s.jk, s.kelas, s.jurusan, s.status])
        ];

        const csvContent = '\uFEFF' + rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'laporan-sekolah.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        alert(error.message);
    }
}

function confirmDelete(type, id) {
    typeToDelete = type;
    itemToDelete = id;
    showModal('deleteModal');
}

async function processDelete() {
    if (!typeToDelete || !itemToDelete) return;
    try {
        await dbDelete(typeToDelete, itemToDelete);
        hideModal('deleteModal');

        if (typeToDelete === 'guru') await initDataGuru();
        else if (typeToDelete === 'siswa') await initDataSiswa();
        else if (typeToDelete === 'berita') await initDataBerita();
        else if (typeToDelete === 'galeri') await initGaleri();
        else if (typeToDelete === 'pengumuman') await initPengumuman();
        else if (typeToDelete === 'prestasi') await initPrestasi();
    } catch (error) {
        alert(error.message);
    } finally {
        typeToDelete = null;
        itemToDelete = null;
    }
}
