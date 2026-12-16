-- Skema Database SQLite untuk Sistem Informasi Profil Sekolah (Admin Panel)

CREATE TABLE IF NOT EXISTS admin (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    nama_lengkap TEXT NOT NULL DEFAULT 'Admin Sekolah'
);

CREATE TABLE IF NOT EXISTS sekolah (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    npsn TEXT NOT NULL,
    nama TEXT NOT NULL,
    kepsek TEXT NOT NULL DEFAULT '',
    alamat TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    telepon TEXT NOT NULL DEFAULT '',
    website TEXT NOT NULL DEFAULT '',
    deskripsi TEXT NOT NULL DEFAULT '',
    visi TEXT NOT NULL DEFAULT '',
    misi TEXT NOT NULL DEFAULT '',
    logo TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS guru (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nip TEXT NOT NULL UNIQUE,
    nama TEXT NOT NULL,
    jk TEXT NOT NULL,
    mapel TEXT NOT NULL,
    jabatan TEXT NOT NULL DEFAULT 'Guru Tetap',
    status TEXT NOT NULL DEFAULT 'Aktif'
);

CREATE TABLE IF NOT EXISTS siswa (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nis TEXT NOT NULL UNIQUE,
    nama TEXT NOT NULL,
    jk TEXT NOT NULL,
    kelas TEXT NOT NULL,
    jurusan TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Aktif'
);

CREATE TABLE IF NOT EXISTS berita (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    judul TEXT NOT NULL,
    kategori TEXT NOT NULL,
    penulis TEXT NOT NULL DEFAULT 'Admin',
    tanggal TEXT NOT NULL,
    gambar TEXT NOT NULL DEFAULT '',
    isi TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Draft'
);

CREATE TABLE IF NOT EXISTS prestasi (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nama TEXT NOT NULL,
    kategori TEXT NOT NULL,
    tingkat TEXT NOT NULL,
    tahun TEXT NOT NULL,
    siswa TEXT NOT NULL,
    keterangan TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pengumuman (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    judul TEXT NOT NULL,
    isi TEXT NOT NULL,
    tanggal TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Aktif'
);

CREATE TABLE IF NOT EXISTS galeri (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    judul TEXT NOT NULL,
    tanggal TEXT NOT NULL,
    img TEXT NOT NULL
);
