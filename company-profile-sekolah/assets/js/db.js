/* ==================================================================
   SHARED INDEXEDDB DATABASE ENGINE (SekolahDB)
================================================================== */
const DB_NAME = 'SekolahDB';
const DB_VERSION = 1;

const SEED_DATA = {
    admin: [
        { username: 'admin', password: 'admin123', nama_lengkap: 'Admin Sekolah' }
    ],
    sekolah: [
        {
            id: 1,
            npsn: '10293847',
            nama: 'Company Profile Sekolah',
            kepsek: 'Drs. H. Ahmad Dahlan, M.Pd',
            alamat: 'Jl. Pendidikan No. 123, Kota Cerdas',
            email: 'info@companyprofilesekolah.sch.id',
            telepon: '021-98765432',
            website: 'www.companyprofilesekolah.sch.id',
            deskripsi: 'Sekolah berwawasan global dengan mengedepankan teknologi dan akhlak mulia.',
            visi: 'Menjadi sekolah unggul di tingkat nasional.',
            misi: '1. Meningkatkan kualitas akademik\n2. Menerapkan teknologi dalam pembelajaran',
            logo: ''
        }
    ],
    guru: [
        { nip: '198001012005011001', nama: 'Budi Santoso, S.Pd', jk: 'Laki-laki', mapel: 'Matematika', jabatan: 'Guru Tetap', status: 'Aktif' },
        { nip: '198202022006022002', nama: 'Siti Aminah, M.Pd', jk: 'Perempuan', mapel: 'Bahasa Indonesia', jabatan: 'Wakil Kepala Sekolah', status: 'Aktif' },
        { nip: '198503032010031003', nama: 'Agus Salim, S.Kom', jk: 'Laki-laki', mapel: 'TIK', jabatan: 'Guru Tetap', status: 'Aktif' }
    ],
    siswa: [
        { nis: '21001', nama: 'Andi Saputra', jk: 'Laki-laki', kelas: 'X-1', jurusan: 'IPA', status: 'Aktif' },
        { nis: '21002', nama: 'Rina Melati', jk: 'Perempuan', kelas: 'X-2', jurusan: 'IPS', status: 'Aktif' },
        { nis: '20001', nama: 'Dodi Hermansyah', jk: 'Laki-laki', kelas: 'XI-1', jurusan: 'IPA', status: 'Aktif' },
        { nis: '19001', nama: 'Citra Kirana', jk: 'Perempuan', kelas: 'XII-1', jurusan: 'IPA', status: 'Lulus' }
    ],
    berita: [
        { judul: 'Juara Umum Olimpiade Sains 2026', kategori: 'Prestasi', penulis: 'Admin', tanggal: '2026-09-01', gambar: '', isi: 'Tim olimpiade sains sekolah berhasil meraih juara umum pada kompetisi tingkat provinsi tahun 2026.', status: 'Published' },
        { judul: 'Penerimaan Siswa Baru Dibuka', kategori: 'Pengumuman', penulis: 'Humas', tanggal: '2026-09-05', gambar: '', isi: 'Pendaftaran peserta didik baru tahun ajaran mendatang telah resmi dibuka melalui jalur prestasi dan reguler.', status: 'Published' },
        { judul: 'Persiapan Ujian Nasional', kategori: 'Akademik', penulis: 'Admin', tanggal: '2026-09-10', gambar: '', isi: 'Jadwal bimbingan belajar dan tryout persiapan ujian akhir bagi siswa kelas XII.', status: 'Draft' }
    ],
    prestasi: [
        { nama: 'Juara 1 Lomba Pidato Bahasa Inggris', kategori: 'Akademik', tingkat: 'Provinsi', tahun: '2026', siswa: 'Andi Saputra', keterangan: 'Meraih piala gubernur' },
        { nama: 'Juara 2 Turnamen Futsal', kategori: 'Olahraga', tingkat: 'Nasional', tahun: '2025', siswa: 'Tim Futsal Sekolah', keterangan: 'Kompetisi antar SMA tingkat nasional' }
    ],
    pengumuman: [
        { judul: 'Libur Semester Ganjil', isi: 'Libur semester ganjil dimulai dari tanggal 15 Desember hingga 2 Januari.', tanggal: '2026-12-01', status: 'Aktif' },
        { judul: 'Rapat Wali Murid', isi: 'Rapat wali murid untuk pembagian raport akan dilaksanakan pada hari Sabtu.', tanggal: '2026-12-10', status: 'Draft' }
    ],
    galeri: [
        { judul: 'Kegiatan Pramuka', tanggal: '2026-08-14', img: 'https://via.placeholder.com/400x250.png?text=Kegiatan+Pramuka' },
        { judul: 'Upacara Bendera 17 Agustus', tanggal: '2026-08-17', img: 'https://via.placeholder.com/400x250.png?text=Upacara+Bendera' }
    ]
};

let dbPromise = null;

function openDatabase() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            const createStore = (name, keyPath, autoIncrement, indexes = []) => {
                if (!db.objectStoreNames.contains(name)) {
                    const store = db.createObjectStore(name, { keyPath, autoIncrement });
                    indexes.forEach((idx) => store.createIndex(idx.name, idx.key, { unique: idx.unique }));
                }
            };

            createStore('admin', 'id', true, [{ name: 'username', key: 'username', unique: true }]);
            createStore('sekolah', 'id', false);
            createStore('guru', 'id', true, [{ name: 'nip', key: 'nip', unique: true }]);
            createStore('siswa', 'id', true, [{ name: 'nis', key: 'nis', unique: true }]);
            createStore('berita', 'id', true);
            createStore('prestasi', 'id', true);
            createStore('pengumuman', 'id', true);
            createStore('galeri', 'id', true);
        };

        request.onsuccess = async () => {
            const db = request.result;
            try {
                await seedDatabaseIfEmpty(db);
                resolve(db);
            } catch (err) {
                reject(err);
            }
        };

        request.onerror = () => {
            dbPromise = null;
            reject(new Error('Gagal membuka database browser (IndexedDB).'));
        };
    });
    return dbPromise;
}

function seedDatabaseIfEmpty(db) {
    const stores = Object.keys(SEED_DATA);
    return Promise.all(
        stores.map((storeName) => new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readwrite');
            const store = tx.objectStore(storeName);
            const countReq = store.count();
            countReq.onsuccess = () => {
                if (countReq.result === 0) {
                    SEED_DATA[storeName].forEach((item) => store.add(item));
                } else if (storeName === 'sekolah') {
                    const getReq = store.get(1);
                    getReq.onsuccess = () => {
                        const cur = getReq.result;
                        if (cur && cur.nama === 'SMA Negeri 1 Antigravity') {
                            cur.nama = 'Company Profile Sekolah';
                            if (cur.email === 'info@sman1antigravity.sch.id') cur.email = 'info@companyprofilesekolah.sch.id';
                            if (cur.website === 'www.sman1antigravity.sch.id') cur.website = 'www.companyprofilesekolah.sch.id';
                            store.put(cur);
                        }
                    };
                }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error || new Error(`Gagal seed tabel ${storeName}`));
        }))
    );
}

async function dbGetAll(storeName) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error || new Error(`Gagal membaca ${storeName}`));
    });
}

async function dbGetById(storeName, id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(Number(id));
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error(`Gagal membaca ${storeName}`));
    });
}

async function dbGetByIndex(storeName, indexName, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).index(indexName).get(value);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error || new Error(`Gagal membaca indeks ${storeName}`));
    });
}

async function dbAdd(storeName, item) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const req = tx.objectStore(storeName).add(item);
        req.onsuccess = () => resolve({ ...item, id: req.result });
        tx.onerror = () => {
            if (tx.error && tx.error.name === 'ConstraintError') {
                reject(new Error('Data dengan kode/ID unik tersebut sudah ada.'));
            } else {
                reject(tx.error || new Error(`Gagal menambah data ${storeName}`));
            }
        };
    });
}

async function dbPut(storeName, item) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(item);
        tx.oncomplete = () => resolve(item);
        tx.onerror = () => {
            if (tx.error && tx.error.name === 'ConstraintError') {
                reject(new Error('Data dengan kode/ID unik tersebut sudah digunakan.'));
            } else {
                reject(tx.error || new Error(`Gagal memperbarui data ${storeName}`));
            }
        };
    });
}

async function dbDelete(storeName, id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(Number(id));
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error || new Error(`Gagal menghapus data ${storeName}`));
    });
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatTanggalIndo(tanggal) {
    if (!tanggal) return '';
    const parsed = new Date(`${tanggal}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return tanggal;
    return parsed.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}
