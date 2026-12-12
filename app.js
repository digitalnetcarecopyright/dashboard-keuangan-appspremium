// DigitalNetCare@copyright

// ===== BLOK: DNC_CONFIG =====
const IS_PREVIEW = false; // Ubah menjadi false SAAT DEPLOY PRODUKSI agar terhubung murni ke Firebase tanpa data dummy

// PASTE FIREBASE CONFIG ANDA DI SINI
const firebaseConfig = {
  apiKey: "AIzaSyAR01D2pIBTNj6p7w1sDHrsJfnIuvV8XUo",
  authDomain: "dashboard-keuangan-appspremium.firebaseapp.com",
  projectId: "dashboard-keuangan-appspremium",
  storageBucket: "dashboard-keuangan-appspremium.firebasestorage.app",
  messagingSenderId: "486971551278",
  appId: "1:486971551278:web:bda71c67972c6d517c39bf"
};

const COLLECTIONS = {
  pengguna: 'pengguna',
  modalBiaya: 'modal_biaya',
  produk: 'produk',
  penjualan: 'penjualan'
};
// ===== AKHIR BLOK: DNC_CONFIG =====

// ===== BLOK: DNC_PWA =====
function inisialisasiPwaDnc() {
  try {
    const ikonSvg = "data:image/svg+xml," + encodeURIComponent(
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'><rect width='192' height='192' rx='40' fill='#16A34A'/><path d='M52 128l30-36 28 22 32-46' fill='none' stroke='#FFFFFF' stroke-width='14' stroke-linecap='round' stroke-linejoin='round'/><circle cx='142' cy='68' r='11' fill='#EAB308'/></svg>"
    );
    const manifestObj = {
      name: 'Sistem Manajemen Keuangan, Laba, dan Analisis BEP',
      short_name: 'Keuangan & BEP',
      start_url: location.href,
      scope: './',
      display: 'standalone',
      background_color: '#F0FDF4',
      theme_color: '#16A34A',
      icons: [{ src: ikonSvg, sizes: '192x192', type: 'image/svg+xml', purpose: 'any' }]
    };
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'data:application/manifest+json;charset=utf-8,' + encodeURIComponent(JSON.stringify(manifestObj));
    document.head.appendChild(link);

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      const swKode = "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));";
      const blobUrl = URL.createObjectURL(new Blob([swKode], { type: 'text/javascript' }));
      navigator.serviceWorker.register(blobUrl).catch(() => {});
    }
  } catch (_) {}
}
// ===== AKHIR BLOK: DNC_PWA =====

// ===== BLOK: DNC_CORE =====
const esc = v => String(v === null || v === undefined ? '' : v)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const teks = v => String(v === null || v === undefined ? '' : v).toLowerCase();

async function hashTeks(nilai) {
  const buf = new TextEncoder().encode(String(nilai || ''));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function tanggalHariIniIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTanggal(nilai) {
  if (!nilai) return '-';
  const s = String(nilai).slice(0, 10);
  const bagian = s.split('-');
  if (bagian.length !== 3) return esc(nilai);
  return `${bagian[2]}/${bagian[1]}/${bagian[0]}`;
}

function formatRupiah(angka) {
  const n = Number(angka) || 0;
  const negatif = n < 0;
  const hasil = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Math.abs(n)).replace(/\s+/g, '');
  return negatif ? `-${hasil}` : hasil;
}

function formatPersen(angka) {
  const n = Number(angka) || 0;
  return `${n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function angkaAman(nilai) {
  const n = Number(nilai);
  return Number.isFinite(n) ? n : 0;
}

function togglePassword(idInput, btn) {
  const inp = document.getElementById(idInput);
  if (!inp) return;
  const isPass = inp.type === 'password';
  inp.type = isPass ? 'text' : 'password';
  const iconUse = btn.querySelector('use');
  if (iconUse) iconUse.setAttribute('href', isPass ? '#icon-eye-off' : '#icon-eye');
}

function tampilkanToast(pesan, tipe = 'sukses') {
  const wadah = document.getElementById('dnc-toast-container');
  if (!wadah) return;
  const el = document.createElement('div');
  el.className = `dnc-toast ${tipe === 'error' ? 'error' : tipe === 'warning' ? 'warning' : ''}`;
  el.textContent = pesan;
  wadah.appendChild(el);
  setTimeout(() => el.remove(), 3600);
}

async function denganLoading(btn, teksProses, kerja) {
  if (!btn) return await kerja();
  const asli = btn.textContent;
  btn.disabled = true;
  btn.textContent = teksProses;
  try { return await kerja(); }
  catch (e) { tampilkanToast(e.message || 'Terjadi kesalahan.', 'error'); return null; }
  finally { btn.disabled = false; btn.textContent = asli; }
}

function buatDebounce(fn, jeda = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), jeda);
  };
}

let _chartJsPromise = null;
function muatChartJs() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (_chartJsPromise) return _chartJsPromise;
  _chartJsPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js';
    s.onload = () => resolve(window.Chart);
    s.onerror = () => reject(new Error('Gagal memuat pustaka grafik.'));
    document.head.appendChild(s);
  });
  return _chartJsPromise;
}

const stateMemori = {
  modalBiaya: [],
  produk: [],
  penjualan: [],
  menuAktif: 'DNC-M1',
  grafikBulanan: null,
  grafikBep: null,
  ringkasanBepTerakhir: { sisaModal: 0, biayaTetapPeriode: 0 }
};

const sudahDimuat = {
  'DNC-M1': false,
  'DNC-M2': false,
  'DNC-M3': false,
  'DNC-M4': false,
  'DNC-M5': false
};

function tandaiPerluMuatUlang(daftarMenu) {
  daftarMenu.forEach(k => { sudahDimuat[k] = false; });
}

function dalamRentangTanggal(tgl, mulai, akhir) {
  if (!tgl) return true;
  const s = String(tgl).slice(0, 10);
  if (mulai && s < mulai) return false;
  if (akhir && s > akhir) return false;
  return true;
}

function namaBulanSingkat(ym) {
  const [y, m] = String(ym).split('-');
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const idx = Number(m) - 1;
  return idx >= 0 && idx < 12 ? `${bulan[idx]} ${y}` : ym;
}
// ===== AKHIR BLOK: DNC_CORE =====

// ===== BLOK: DNC_UI_HELPER =====
let _aksiKonfirmasiAktif = null;
let _aksiSubmitModalAktif = null;

function bukaKonfirmasi(pesan, onYa, judul = 'Konfirmasi Hapus') {
  const overlay = document.getElementById('dnc-modal-konfirmasi');
  document.getElementById('dnc-konfirmasi-judul').textContent = judul;
  document.getElementById('dnc-konfirmasi-pesan').textContent = pesan;
  _aksiKonfirmasiAktif = onYa;
  overlay.classList.remove('dnc-disembunyikan');
}

function tutupKonfirmasi() {
  document.getElementById('dnc-modal-konfirmasi').classList.add('dnc-disembunyikan');
  _aksiKonfirmasiAktif = null;
}

function tutupModalFormDnc() {
  document.getElementById('dnc-modal-form').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-modal-fields').innerHTML = '';
  _aksiSubmitModalAktif = null;
}

function bukaModalFormDnc({ judul, fields, teksSimpan = 'Simpan', onSubmit, onRender }) {
  const overlay = document.getElementById('dnc-modal-form');
  const wadah = document.getElementById('dnc-modal-fields');
  document.getElementById('dnc-modal-judul').textContent = judul;
  document.getElementById('dnc-modal-simpan').textContent = teksSimpan;

  wadah.innerHTML = fields.map(f => {
    const id = `dnc-f-${f.name}`;
    const val = f.value !== undefined && f.value !== null ? f.value : '';
    const req = f.required ? 'required' : '';
    let kontrol = '';

    if (f.type === 'select') {
      const opsiHtml = (f.options || []).map(o => {
        const nilai = typeof o === 'object' ? o.value : o;
        const label = typeof o === 'object' ? o.label : o;
        const sel = String(nilai) === String(val) ? 'selected' : '';
        return `<option value="${esc(nilai)}" ${sel}>${esc(label)}</option>`;
      }).join('');
      kontrol = `<select id="${id}" name="${esc(f.name)}" class="dnc-select" ${req}>${opsiHtml}</select>`;
    } else if (f.type === 'textarea') {
      kontrol = `<textarea id="${id}" name="${esc(f.name)}" class="dnc-textarea" placeholder="${esc(f.placeholder || '')}" ${req}>${esc(val)}</textarea>`;
    } else {
      const minAttr = f.min !== undefined ? `min="${esc(f.min)}"` : '';
      const stepAttr = f.step !== undefined ? `step="${esc(f.step)}"` : '';
      kontrol = `<input id="${id}" name="${esc(f.name)}" class="dnc-input" type="${esc(f.type || 'text')}" value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" ${minAttr} ${stepAttr} ${req}>`;
    }

    return `<div class="dnc-form-grup"><label class="dnc-label" for="${id}">${esc(f.label)}</label>${kontrol}</div>`;
  }).join('');

  _aksiSubmitModalAktif = async () => {
    const data = {};
    fields.forEach(f => {
      const el = document.getElementById(`dnc-f-${f.name}`);
      if (!el) return;
      if (f.type === 'number') data[f.name] = angkaAman(el.value);
      else if (f.isBoolean) data[f.name] = el.value === 'true';
      else data[f.name] = el.value.trim();
    });
    const ok = await onSubmit(data);
    if (ok !== false) tutupModalFormDnc();
  };

  overlay.classList.remove('dnc-disembunyikan');
  if (typeof onRender === 'function') onRender();
}

function renderTabelDnc(idTbody, baris, kolom, pesanKosong = 'Belum ada data') {
  const tbody = document.getElementById(idTbody);
  if (!tbody) return;
  if (!baris || baris.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${kolom.length}" class="dnc-tabel-kosong">${esc(pesanKosong)}</td></tr>`;
    return;
  }
  tbody.innerHTML = baris.map(item => {
    const selHtml = kolom.map(k => {
      const kelas = k.className ? ` class="${k.className}"` : '';
      const isi = typeof k.render === 'function' ? k.render(item) : esc(item[k.key] ?? '-');
      return `<td data-label="${esc(k.label)}"${kelas}>${isi}</td>`;
    }).join('');
    return `<tr>${selHtml}</tr>`;
  }).join('');
}
// ===== AKHIR BLOK: DNC_UI_HELPER =====

// ===== BLOK: DNC_DATA_LAYER =====
let fbApp = null;
let fbAuth = null;
let fbDb = null;
let fbMod = null;

// Data simulasi HANYA dibuat di memori saat IS_PREVIEW === true (maks 2 data contoh per koleksi)
const memoriPreview = IS_PREVIEW ? {
  modal_biaya: [
    {
      id: 'mb-01',
      dibuat: '2026-01-03T08:00:00.000Z',
      tanggal: '2026-01-03',
      kategori: 'Modal Awal',
      namaPos: 'Pembelian Mesin Espresso & Perlengkapan Kedai',
      nominal: 8500000,
      keterangan: 'Investasi peralatan utama usaha'
    },
    {
      id: 'mb-02',
      dibuat: '2026-02-01T09:00:00.000Z',
      tanggal: '2026-02-01',
      kategori: 'Biaya Tetap',
      namaPos: 'Sewa Kios & Listrik Bulanan',
      nominal: 1500000,
      keterangan: 'Operasional tetap bulanan'
    }
  ],
  produk: [
    {
      id: 'prd-01',
      dibuat: '2026-01-04T08:30:00.000Z',
      kodeProduk: 'PRD-001',
      namaProduk: 'Kopi Susu Gula Aren 250ml',
      kategori: 'Minuman',
      satuan: 'Botol',
      hpp: 9500,
      hargaJual: 22000,
      statusAktif: true
    },
    {
      id: 'prd-02',
      dibuat: '2026-01-04T08:35:00.000Z',
      kodeProduk: 'PRD-002',
      namaProduk: 'Kue Kering Nastar Toples',
      kategori: 'Makanan',
      satuan: 'Toples',
      hpp: 38000,
      hargaJual: 65000,
      statusAktif: true
    }
  ],
  penjualan: [
    {
      id: 'pj-01',
      dibuat: '2026-01-20T11:00:00.000Z',
      nomorTransaksi: 'TRX-20260120-001',
      tanggal: '2026-01-20',
      produkId: 'prd-01',
      namaProduk: 'Kopi Susu Gula Aren 250ml',
      jumlah: 140,
      hppSatuan: 9500,
      hargaJualSatuan: 22000,
      diskon: 50000,
      totalPenjualan: 3030000,
      totalHpp: 1330000,
      labaKotor: 1700000,
      metodePembayaran: 'QRIS',
      catatan: 'Penjualan minggu ketiga Januari'
    },
    {
      id: 'pj-02',
      dibuat: '2026-02-14T15:20:00.000Z',
      nomorTransaksi: 'TRX-20260214-002',
      tanggal: '2026-02-14',
      produkId: 'prd-02',
      namaProduk: 'Kue Kering Nastar Toples',
      jumlah: 80,
      hppSatuan: 38000,
      hargaJualSatuan: 65000,
      diskon: 0,
      totalPenjualan: 5200000,
      totalHpp: 3040000,
      labaKotor: 2160000,
      metodePembayaran: 'Transfer',
      catatan: 'Pesanan hampers Februari'
    }
  ]
} : null;

async function inisialisasiFirebaseJikaProduksi() {
  if (IS_PREVIEW || fbApp) return;
  const [appSdk, authSdk, fsSdk] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js')
  ]);
  fbMod = { ...appSdk, ...authSdk, ...fsSdk };
  fbApp = fbMod.initializeApp(firebaseConfig);
  fbAuth = fbMod.getAuth(fbApp);
  fbDb = fbMod.getFirestore(fbApp);
}

function buatIdLokal(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

async function dbList(namaKoleksi, opsi = {}) {
  const batas = opsi.limitCount || 200;
  if (IS_PREVIEW) {
    return [...(memoriPreview[namaKoleksi] || [])].sort((a, b) =>
      String(b.dibuat || '').localeCompare(String(a.dibuat || ''))
    );
  }
  await inisialisasiFirebaseJikaProduksi();
  const q = fbMod.query(
    fbMod.collection(fbDb, namaKoleksi),
    fbMod.orderBy('dibuat', 'desc'),
    fbMod.limit(batas)
  );
  const snap = await fbMod.getDocs(q);
  return snap.docs.map(d => {
    const raw = d.data();
    const dibuatIso = raw.dibuat && typeof raw.dibuat.toDate === 'function'
      ? raw.dibuat.toDate().toISOString()
      : (raw.dibuat || '');
    return { ...raw, id: d.id, dibuat: dibuatIso };
  });
}

async function dbCekUnik(namaKoleksi, field, nilai, idKecuali = null) {
  const target = teks(nilai).trim();
  if (!target) return false;
  if (IS_PREVIEW) {
    return (memoriPreview[namaKoleksi] || []).some(item =>
      teks(item[field]).trim() === target && item.id !== idKecuali
    );
  }
  await inisialisasiFirebaseJikaProduksi();
  const q = fbMod.query(
    fbMod.collection(fbDb, namaKoleksi),
    fbMod.where(field, '==', String(nilai).trim()),
    fbMod.limit(5)
  );
  const snap = await fbMod.getDocs(q);
  return snap.docs.some(d => d.id !== idKecuali);
}

async function dbCekRelasiDipakai(namaKoleksiAnak, fieldRelasi, nilaiId) {
  if (IS_PREVIEW) {
    return (memoriPreview[namaKoleksiAnak] || []).some(item => item[fieldRelasi] === nilaiId);
  }
  await inisialisasiFirebaseJikaProduksi();
  const q = fbMod.query(
    fbMod.collection(fbDb, namaKoleksiAnak),
    fbMod.where(fieldRelasi, '==', nilaiId),
    fbMod.limit(1)
  );
  const snap = await fbMod.getDocs(q);
  return !snap.empty;
}

async function dbCreate(namaKoleksi, payload) {
  const dibuat = new Date().toISOString();
  if (IS_PREVIEW) {
    const item = { ...payload, id: buatIdLokal(namaKoleksi.slice(0, 3)), dibuat };
    memoriPreview[namaKoleksi].unshift(item);
    return item;
  }
  await inisialisasiFirebaseJikaProduksi();
  const docRef = fbMod.doc(fbMod.collection(fbDb, namaKoleksi));
  const dataSimpan = { ...payload, id: docRef.id, dibuat };
  await fbMod.setDoc(docRef, dataSimpan);
  return dataSimpan;
}

async function dbUpdate(namaKoleksi, id, payload) {
  if (IS_PREVIEW) {
    const idx = memoriPreview[namaKoleksi].findIndex(x => x.id === id);
    if (idx === -1) throw new Error('Data tidak ditemukan.');
    memoriPreview[namaKoleksi][idx] = { ...memoriPreview[namaKoleksi][idx], ...payload };
    return memoriPreview[namaKoleksi][idx];
  }
  await inisialisasiFirebaseJikaProduksi();
  const ref = fbMod.doc(fbDb, namaKoleksi, id);
  await fbMod.updateDoc(ref, payload);
  return { id, ...payload };
}

async function dbDelete(namaKoleksi, id) {
  if (IS_PREVIEW) {
    memoriPreview[namaKoleksi] = memoriPreview[namaKoleksi].filter(x => x.id !== id);
    return true;
  }
  await inisialisasiFirebaseJikaProduksi();
  await fbMod.deleteDoc(fbMod.doc(fbDb, namaKoleksi, id));
  return true;
}
// ===== AKHIR BLOK: DNC_DATA_LAYER =====

// ===== BLOK: DNC_AUTH =====
let penggunaAktif = null;

function renderIndikatorPreview() {
  const slotLogin = document.getElementById('dnc-preview-login-slot');
  const slotApp = document.getElementById('dnc-preview-app-slot');
  if (!IS_PREVIEW) {
    if (slotLogin) slotLogin.innerHTML = '';
    if (slotApp) slotApp.innerHTML = '';
    return;
  }
  if (slotLogin) {
    slotLogin.innerHTML = `
      <div class="dnc-preview-banner">
        <span>Mode Preview aktif (data simulasi sementara). Klik langsung tombol <strong>Masuk</strong> untuk uji coba.</span>
      </div>`;
  }
  if (slotApp) {
    slotApp.innerHTML = `
      <div class="dnc-preview-banner">
        <span><strong>Mode Preview:</strong> Data hanya tersimpan di memori sementara. Ubah <code>IS_PREVIEW = false</code> di <code>app.js</code> untuk koneksi Firebase produksi.</span>
      </div>`;
  }
}

function tampilkanLayarLogin() {
  document.getElementById('dnc-app-shell').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-halaman-login').classList.remove('dnc-disembunyikan');
}

async function tampilkanLayarAplikasi(profil) {
  penggunaAktif = profil;
  document.getElementById('sidebar-nama-pengguna').textContent = profil.namaLengkap || profil.email || 'Admin';
  document.getElementById('sidebar-role-pengguna').textContent = profil.role || 'Admin';
  document.getElementById('hp-nama-pengguna').textContent = profil.namaLengkap || 'Admin';
  document.getElementById('dnc-halaman-login').classList.add('dnc-disembunyikan');
  document.getElementById('dnc-app-shell').classList.remove('dnc-disembunyikan');
  await pindahMenu('DNC-M1', true);
}

async function prosesLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-login-submit');
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  await denganLoading(btn, 'Memeriksa...', async () => {
    if (IS_PREVIEW) {
      await tampilkanLayarAplikasi({
        id: 'preview-admin',
        email: email || 'admin@usaha.id',
        namaLengkap: 'Admin Keuangan',
        role: 'Admin'
      });
      tampilkanToast('Berhasil masuk dalam Mode Preview.');
      return;
    }

    if (!email || !password) {
      throw new Error('Email dan password wajib diisi.');
    }

    await inisialisasiFirebaseJikaProduksi();
    const kredensial = await fbMod.signInWithEmailAndPassword(fbAuth, email, password);
    const uid = kredensial.user.uid;
    const snapProfil = await fbMod.getDoc(fbMod.doc(fbDb, COLLECTIONS.pengguna, uid));
    if (!snapProfil.exists()) {
      await fbMod.signOut(fbAuth);
      throw new Error('Profil Admin belum terdaftar pada koleksi pengguna di Firestore.');
    }
    const profil = snapProfil.data();
    if (profil.role !== 'Admin') {
      await fbMod.signOut(fbAuth);
      throw new Error('Akun ini tidak memiliki hak akses Admin.');
    }
    await tampilkanLayarAplikasi({
      id: uid,
      email: profil.email || kredensial.user.email,
      namaLengkap: profil.namaLengkap || 'Administrator',
      role: profil.role
    });
    tampilkanToast('Login berhasil.');
  });
}

async function keluarAplikasi() {
  if (!IS_PREVIEW && fbAuth && fbMod) {
    try { await fbMod.signOut(fbAuth); } catch (_) {}
  }
  penggunaAktif = null;
  stateMemori.modalBiaya = [];
  stateMemori.produk = [];
  stateMemori.penjualan = [];
  tandaiPerluMuatUlang(['DNC-M1', 'DNC-M2', 'DNC-M3', 'DNC-M4', 'DNC-M5']);
  document.getElementById('form-login').reset();
  tampilkanLayarLogin();
  tampilkanToast('Anda telah keluar dari sistem.');
}
// ===== AKHIR BLOK: DNC_AUTH =====

// ===== BLOK: DNC_M1_DASHBOARD =====
async function pastikanSemuaDataDimuat(paksa = false) {
  const perluModal = paksa || !sudahDimuat['DNC-M2'];
  const perluProduk = paksa || !sudahDimuat['DNC-M3'];
  const perluJual = paksa || !sudahDimuat['DNC-M4'];

  const tugas = [];
  if (perluModal) {
    tugas.push(dbList(COLLECTIONS.modalBiaya, { limitCount: 500 }).then(d => {
      stateMemori.modalBiaya = d;
      sudahDimuat['DNC-M2'] = true;
    }));
  }
  if (perluProduk) {
    tugas.push(dbList(COLLECTIONS.produk, { limitCount: 300 }).then(d => {
      stateMemori.produk = d;
      sudahDimuat['DNC-M3'] = true;
    }));
  }
  if (perluJual) {
    tugas.push(dbList(COLLECTIONS.penjualan, { limitCount: 500 }).then(d => {
      stateMemori.penjualan = d;
      sudahDimuat['DNC-M4'] = true;
    }));
  }
  if (tugas.length) await Promise.all(tugas);
}

function hitungRingkasanFinansial(mulai = '', akhir = '') {
  const modalSemua = stateMemori.modalBiaya;
  const jualSemua = stateMemori.penjualan;

  const totalModalInvestasi = modalSemua
    .filter(x => x.kategori === 'Modal Awal' || x.kategori === 'Tambahan Modal')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);

  const modalPeriode = modalSemua.filter(x => dalamRentangTanggal(x.tanggal, mulai, akhir));
  const jualPeriode = jualSemua.filter(x => dalamRentangTanggal(x.tanggal, mulai, akhir));

  const totalBiayaTetap = modalPeriode
    .filter(x => x.kategori === 'Biaya Tetap')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const totalBiayaVariabel = modalPeriode
    .filter(x => x.kategori === 'Biaya Variabel Operasional')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);

  const totalPenjualan = jualPeriode.reduce((s, x) => s + angkaAman(x.totalPenjualan), 0);
  const totalHpp = jualPeriode.reduce((s, x) => s + angkaAman(x.totalHpp), 0);
  const labaKotor = totalPenjualan - totalHpp;
  const labaBersih = labaKotor - totalBiayaTetap - totalBiayaVariabel;

  // Kumulatif keseluruhan untuk BEP Modal Investasi
  const semuaBiayaTetap = modalSemua
    .filter(x => x.kategori === 'Biaya Tetap')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const semuaBiayaVariabel = modalSemua
    .filter(x => x.kategori === 'Biaya Variabel Operasional')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const semuaPenjualan = jualSemua.reduce((s, x) => s + angkaAman(x.totalPenjualan), 0);
  const semuaHpp = jualSemua.reduce((s, x) => s + angkaAman(x.totalHpp), 0);
  const labaBersihKumulatif = (semuaPenjualan - semuaHpp) - semuaBiayaTetap - semuaBiayaVariabel;

  let progresBep = 0;
  let statusBep = 'Belum BEP';
  let sisaModal = totalModalInvestasi;

  if (totalModalInvestasi > 0) {
    if (labaBersihKumulatif >= totalModalInvestasi) {
      statusBep = 'Sudah BEP';
      sisaModal = 0;
      progresBep = (labaBersihKumulatif / totalModalInvestasi) * 100;
    } else if (labaBersihKumulatif <= 0) {
      statusBep = 'Belum BEP';
      progresBep = 0;
      sisaModal = totalModalInvestasi + Math.abs(labaBersihKumulatif);
    } else {
      statusBep = 'Belum BEP';
      progresBep = (labaBersihKumulatif / totalModalInvestasi) * 100;
      sisaModal = totalModalInvestasi - labaBersihKumulatif;
    }
  } else {
    statusBep = 'Modal Belum Dicatat';
    progresBep = 0;
    sisaModal = 0;
  }

  // Rekap bulanan untuk grafik & rata-rata laba bersih bulanan
  const petaBulan = {};
  const pastikanBulan = ym => {
    if (!ym) return;
    if (!petaBulan[ym]) petaBulan[ym] = { penjualan: 0, hpp: 0, operasional: 0 };
  };
  jualSemua.forEach(x => {
    const ym = String(x.tanggal || '').slice(0, 7);
    if (!ym) return;
    pastikanBulan(ym);
    petaBulan[ym].penjualan += angkaAman(x.totalPenjualan);
    petaBulan[ym].hpp += angkaAman(x.totalHpp);
  });
  modalSemua.forEach(x => {
    if (x.kategori !== 'Biaya Tetap' && x.kategori !== 'Biaya Variabel Operasional') return;
    const ym = String(x.tanggal || '').slice(0, 7);
    if (!ym) return;
    pastikanBulan(ym);
    petaBulan[ym].operasional += angkaAman(x.nominal);
  });

  const daftarBulan = Object.keys(petaBulan).sort();
  let akumulasi = 0;
  const seriBulanan = daftarBulan.map(ym => {
    const d = petaBulan[ym];
    const totalBiaya = d.hpp + d.operasional;
    const laba = d.penjualan - totalBiaya;
    akumulasi += laba;
    return {
      ym,
      label: namaBulanSingkat(ym),
      penjualan: d.penjualan,
      totalBiaya,
      labaBersih: laba,
      akumulasiLaba: akumulasi
    };
  });

  const rataLabaBulanan = seriBulanan.length > 0 ? (labaBersihKumulatif / seriBulanan.length) : 0;
  let estimasiBulanTeks = 'Belum dapat diproyeksikan';
  if (totalModalInvestasi <= 0) {
    estimasiBulanTeks = 'Catat modal terlebih dahulu';
  } else if (statusBep === 'Sudah BEP') {
    estimasiBulanTeks = 'Tercapai (Sudah BEP)';
  } else if (rataLabaBulanan > 0) {
    const bln = sisaModal / rataLabaBulanan;
    estimasiBulanTeks = `± ${bln.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} bulan`;
  }

  // BEP Operasional (Rupiah) periode terpilih
  const marginKontribusiTotal = totalPenjualan - totalHpp - totalBiayaVariabel;
  const rasioMarginKontribusi = totalPenjualan > 0 ? (marginKontribusiTotal / totalPenjualan) : 0;
  const bepOperasionalRupiah = (totalPenjualan > 0 && rasioMarginKontribusi > 0)
    ? (totalBiayaTetap / rasioMarginKontribusi)
    : null;

  return {
    totalModalInvestasi,
    totalBiayaTetap,
    totalBiayaVariabel,
    totalPenjualan,
    totalHpp,
    labaKotor,
    labaBersih,
    semuaPenjualan,
    jumlahTransaksiSemua: jualSemua.length,
    labaBersihKumulatif,
    progresBep,
    statusBep,
    sisaModal,
    estimasiBulanTeks,
    seriBulanan,
    rasioMarginKontribusi,
    bepOperasionalRupiah
  };
}

async function muatDashboardM1(paksa = false) {
  await pastikanSemuaDataDimuat(paksa);
  const r = hitungRingkasanFinansial();

  // DNC-F1: Kartu KPI
  document.getElementById('kpi-total-modal').textContent = formatRupiah(r.totalModalInvestasi);
  document.getElementById('kpi-total-penjualan').textContent = formatRupiah(r.semuaPenjualan);
  document.getElementById('kpi-total-penjualan-info').textContent = `${r.jumlahTransaksiSemua} transaksi tercatat`;

  const elLaba = document.getElementById('kpi-laba-bersih');
  elLaba.textContent = formatRupiah(r.labaBersihKumulatif);
  elLaba.className = `dnc-kpi-nilai ${r.labaBersihKumulatif < 0 ? 'dnc-teks-bahaya' : ''}`;

  const persenBar = Math.min(100, Math.max(0, r.progresBep));
  document.getElementById('kpi-progres-bep').textContent = formatPersen(r.progresBep);
  document.getElementById('kpi-bep-bar').style.width = `${persenBar}%`;
  document.getElementById('kpi-sisa-modal').textContent = r.totalModalInvestasi <= 0
    ? 'Belum ada catatan modal investasi'
    : (r.statusBep === 'Sudah BEP'
      ? 'Status: Sudah BEP (Modal kembali 100%)'
      : `Sisa modal: ${formatRupiah(r.sisaModal)}`);

  const ikonBox = document.getElementById('kpi-bep-ikon-box');
  ikonBox.className = `dnc-kpi-ikon ${r.statusBep === 'Sudah BEP' ? '' : 'peringatan'}`;

  // DNC-F4: Tabel Penjualan Terbaru (5 terakhir)
  const terbaru = [...stateMemori.penjualan]
    .sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')) || String(b.dibuat || '').localeCompare(String(a.dibuat || '')))
    .slice(0, 5);

  renderTabelDnc('tbody-dashboard-penjualan', terbaru, [
    { label: 'Tanggal', render: x => formatTanggal(x.tanggal) },
    { label: 'Produk', render: x => esc(x.namaProduk) },
    { label: 'Total', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.totalPenjualan) },
    {
      label: 'Laba Kotor',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => `<span class="${angkaAman(x.labaKotor) < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}">${formatRupiah(x.labaKotor)}</span>`
    }
  ], 'Belum ada transaksi penjualan');

  // DNC-F4: Peringatan Produk dengan Margin <= 0
  const wadahPeringatan = document.getElementById('list-peringatan-margin');
  const produkBermasalah = stateMemori.produk.filter(p => (angkaAman(p.hargaJual) - angkaAman(p.hpp)) <= 0);
  if (produkBermasalah.length === 0) {
    wadahPeringatan.innerHTML = `<div class="dnc-item-aman">Seluruh produk pada katalog memiliki margin kontribusi positif.</div>`;
  } else {
    wadahPeringatan.innerHTML = produkBermasalah.map(p => {
      const margin = angkaAman(p.hargaJual) - angkaAman(p.hpp);
      return `
        <div class="dnc-item-peringatan">
          <div>
            <div class="dnc-item-peringatan-nama">${esc(p.namaProduk)} (${esc(p.kodeProduk)})</div>
            <div class="dnc-item-peringatan-info">HPP ${formatRupiah(p.hpp)} | Harga Jual ${formatRupiah(p.hargaJual)}</div>
          </div>
          <span class="dnc-badge dnc-badge-peringatan dnc-angka">Margin ${formatRupiah(margin)}</span>
        </div>`;
    }).join('');
  }

  // DNC-F2 & DNC-F3: Render 2 Grafik Analitik via Chart.js Lazy-Load
  try {
    const Chart = await muatChartJs();
    const labelBulan = r.seriBulanan.length ? r.seriBulanan.map(s => s.label) : ['Belum Ada Data'];
    const dataOmzet = r.seriBulanan.length ? r.seriBulanan.map(s => s.penjualan) : [0];
    const dataBiaya = r.seriBulanan.length ? r.seriBulanan.map(s => s.totalBiaya) : [0];
    const dataLaba = r.seriBulanan.length ? r.seriBulanan.map(s => s.labaBersih) : [0];
    const dataAkumulasi = r.seriBulanan.length ? r.seriBulanan.map(s => s.akumulasiLaba) : [0];
    const dataTargetModal = labelBulan.map(() => r.totalModalInvestasi);

    if (stateMemori.grafikBulanan) stateMemori.grafikBulanan.destroy();
    const ctx1 = document.getElementById('chart-bulanan').getContext('2d');
    stateMemori.grafikBulanan = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: labelBulan,
        datasets: [
          { label: 'Penjualan', data: dataOmzet, backgroundColor: '#16A34A', borderRadius: 6 },
          { label: 'Biaya & HPP', data: dataBiaya, backgroundColor: '#EAB308', borderRadius: 6 },
          { label: 'Laba Bersih', data: dataLaba, backgroundColor: '#14532D', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Manrope', size: 11 } } } },
        scales: { y: { ticks: { font: { family: 'Manrope', size: 11 } } }, x: { ticks: { font: { family: 'Manrope', size: 11 } } } }
      }
    });

    if (stateMemori.grafikBep) stateMemori.grafikBep.destroy();
    const ctx2 = document.getElementById('chart-bep').getContext('2d');
    stateMemori.grafikBep = new Chart(ctx2, {
      type: 'line',
      data: {
        labels: labelBulan,
        datasets: [
          {
            label: 'Akumulasi Laba Bersih',
            data: dataAkumulasi,
            borderColor: '#16A34A',
            backgroundColor: 'rgba(22, 163, 74, 0.12)',
            fill: true,
            tension: 0.25,
            borderWidth: 2.5
          },
          {
            label: 'Target Modal BEP',
            data: dataTargetModal,
            borderColor: '#EAB308',
            borderDash: [6, 5],
            pointRadius: 0,
            borderWidth: 2,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Manrope', size: 11 } } } },
        scales: { y: { ticks: { font: { family: 'Manrope', size: 11 } } }, x: { ticks: { font: { family: 'Manrope', size: 11 } } } }
      }
    });
  } catch (err) {
    tampilkanToast(err.message || 'Gagal menampilkan grafik.', 'warning');
  }

  sudahDimuat['DNC-M1'] = true;
}
// ===== AKHIR BLOK: DNC_M1_DASHBOARD =====

// ===== BLOK: DNC_M2_MODAL_BIAYA =====
const KATEGORI_MODAL_BIAYA = [
  'Modal Awal',
  'Tambahan Modal',
  'Biaya Tetap',
  'Biaya Variabel Operasional'
];

async function muatModalBiayaM2(paksa = false) {
  if (paksa || !sudahDimuat['DNC-M2']) {
    stateMemori.modalBiaya = await dbList(COLLECTIONS.modalBiaya, { limitCount: 500 });
    sudahDimuat['DNC-M2'] = true;
  }
  renderModalBiayaM2();
}

function renderModalBiayaM2() {
  const kata = teks(document.getElementById('cari-m2').value).trim();
  const kat = document.getElementById('filter-kategori-m2').value;
  const mulai = document.getElementById('filter-mulai-m2').value;
  const akhir = document.getElementById('filter-akhir-m2').value;

  const hasil = stateMemori.modalBiaya.filter(item => {
    if (kat && item.kategori !== kat) return false;
    if (!dalamRentangTanggal(item.tanggal, mulai, akhir)) return false;
    if (kata && !teks(item.namaPos).includes(kata) && !teks(item.keterangan).includes(kata)) return false;
    return true;
  }).sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')));

  // DNC-F7: Ringkasan total otomatis per kategori sesuai filter aktif
  const sumModal = hasil
    .filter(x => x.kategori === 'Modal Awal' || x.kategori === 'Tambahan Modal')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const sumTetap = hasil
    .filter(x => x.kategori === 'Biaya Tetap')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const sumVariabel = hasil
    .filter(x => x.kategori === 'Biaya Variabel Operasional')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);

  document.getElementById('sum-m2-modal').textContent = formatRupiah(sumModal);
  document.getElementById('sum-m2-tetap').textContent = formatRupiah(sumTetap);
  document.getElementById('sum-m2-variabel').textContent = formatRupiah(sumVariabel);

  renderTabelDnc('tbody-m2', hasil, [
    { label: 'Tanggal', render: x => formatTanggal(x.tanggal) },
    {
      label: 'Kategori',
      render: x => {
        const isModal = x.kategori === 'Modal Awal' || x.kategori === 'Tambahan Modal';
        return `<span class="dnc-badge ${isModal ? 'dnc-badge-sukses' : 'dnc-badge-peringatan'}">${esc(x.kategori)}</span>`;
      }
    },
    { label: 'Nama Pos', render: x => `<strong>${esc(x.namaPos)}</strong>` },
    { label: 'Nominal', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.nominal) },
    { label: 'Keterangan', render: x => esc(x.keterangan || '-') },
    {
      label: 'Aksi',
      className: 'dnc-sel-aksi dnc-teks-kanan',
      render: x => `
        <div class="dnc-grup-aksi-baris">
          <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-aksi" data-aksi="ubah-m2" data-id="${esc(x.id)}">Ubah</button>
          <button type="button" class="dnc-tombol dnc-tombol-teks-bahaya dnc-tombol-aksi" data-aksi="hapus-m2" data-id="${esc(x.id)}">Hapus</button>
        </div>`
    }
  ]);
}

function bukaFormModalBiaya(itemEdit = null) {
  bukaModalFormDnc({
    judul: itemEdit ? 'Ubah Modal & Biaya' : 'Tambah Modal & Biaya',
    fields: [
      { name: 'tanggal', label: 'Tanggal', type: 'date', value: itemEdit ? itemEdit.tanggal : tanggalHariIniIso(), required: true },
      { name: 'kategori', label: 'Kategori', type: 'select', options: KATEGORI_MODAL_BIAYA, value: itemEdit ? itemEdit.kategori : 'Modal Awal', required: true },
      { name: 'namaPos', label: 'Nama Pos', type: 'text', value: itemEdit ? itemEdit.namaPos : '', placeholder: 'Contoh: Pembelian Mesin, Sewa Tempat', required: true },
      { name: 'nominal', label: 'Nominal (Rp)', type: 'number', min: 1, step: 100, value: itemEdit ? itemEdit.nominal : '', placeholder: 'Masukkan nominal lebih dari 0', required: true },
      { name: 'keterangan', label: 'Keterangan (Opsional)', type: 'textarea', value: itemEdit ? itemEdit.keterangan : '', placeholder: 'Catatan tambahan' }
    ],
    onSubmit: async data => {
      if (!data.tanggal || !data.namaPos) {
        tampilkanToast('Tanggal dan Nama Pos wajib diisi.', 'error');
        return false;
      }
      if (data.nominal <= 0) {
        tampilkanToast('Nominal harus lebih dari 0.', 'error');
        return false;
      }
      if (itemEdit) {
        await dbUpdate(COLLECTIONS.modalBiaya, itemEdit.id, data);
        const idx = stateMemori.modalBiaya.findIndex(x => x.id === itemEdit.id);
        if (idx !== -1) stateMemori.modalBiaya[idx] = { ...stateMemori.modalBiaya[idx], ...data };
        tampilkanToast('Data modal & biaya diperbarui.');
      } else {
        const baru = await dbCreate(COLLECTIONS.modalBiaya, data);
        stateMemori.modalBiaya.unshift(baru);
        tampilkanToast('Data modal & biaya tersimpan.');
      }
      tandaiPerluMuatUlang(['DNC-M1', 'DNC-M5']);
      renderModalBiayaM2();
      return true;
    }
  });
}

function hapusModalBiaya(id) {
  const item = stateMemori.modalBiaya.find(x => x.id === id);
  if (!item) return;
  bukaKonfirmasi(`Hapus pos "${item.namaPos}" sebesar ${formatRupiah(item.nominal)}?`, async () => {
    await dbDelete(COLLECTIONS.modalBiaya, id);
    stateMemori.modalBiaya = stateMemori.modalBiaya.filter(x => x.id !== id);
    tandaiPerluMuatUlang(['DNC-M1', 'DNC-M5']);
    renderModalBiayaM2();
    tampilkanToast('Data modal & biaya dihapus.');
  });
}
// ===== AKHIR BLOK: DNC_M2_MODAL_BIAYA =====

// ===== BLOK: DNC_M3_PRODUK_HPP =====
async function muatProdukM3(paksa = false) {
  if (paksa || !sudahDimuat['DNC-M3']) {
    stateMemori.produk = await dbList(COLLECTIONS.produk, { limitCount: 300 });
    sudahDimuat['DNC-M3'] = true;
  }
  renderProdukM3();
}

function renderProdukM3() {
  const kata = teks(document.getElementById('cari-m3').value).trim();
  const statusFilter = document.getElementById('filter-status-m3').value;

  const hasil = stateMemori.produk.filter(p => {
    if (statusFilter === 'aktif' && !p.statusAktif) return false;
    if (statusFilter === 'nonaktif' && p.statusAktif) return false;
    if (kata && !teks(p.kodeProduk).includes(kata) && !teks(p.namaProduk).includes(kata)) return false;
    return true;
  });

  renderTabelDnc('tbody-m3', hasil, [
    { label: 'Kode', render: x => `<strong>${esc(x.kodeProduk)}</strong>` },
    { label: 'Nama Produk', render: x => esc(x.namaProduk) },
    { label: 'Kategori', render: x => esc(x.kategori || '-') },
    { label: 'Satuan', render: x => esc(x.satuan) },
    { label: 'HPP / Unit', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.hpp) },
    { label: 'Harga Jual', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.hargaJual) },
    {
      label: 'Margin Kontribusi',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => {
        const margin = angkaAman(x.hargaJual) - angkaAman(x.hpp);
        const persen = angkaAman(x.hargaJual) > 0 ? (margin / angkaAman(x.hargaJual)) * 100 : 0;
        const kelas = margin <= 0 ? 'dnc-badge-peringatan' : 'dnc-badge-sukses';
        return `<span class="dnc-badge ${kelas}">${formatRupiah(margin)} (${formatPersen(persen)})</span>`;
      }
    },
    {
      label: 'Status',
      render: x => x.statusAktif
        ? `<span class="dnc-badge dnc-badge-sukses">Aktif</span>`
        : `<span class="dnc-badge dnc-badge-netral">Nonaktif</span>`
    },
    {
      label: 'Aksi',
      className: 'dnc-sel-aksi dnc-teks-kanan',
      render: x => `
        <div class="dnc-grup-aksi-baris">
          <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-aksi" data-aksi="ubah-m3" data-id="${esc(x.id)}">Ubah</button>
          <button type="button" class="dnc-tombol dnc-tombol-teks-bahaya dnc-tombol-aksi" data-aksi="hapus-m3" data-id="${esc(x.id)}">Hapus</button>
        </div>`
    }
  ]);
}

function bukaFormProduk(itemEdit = null) {
  bukaModalFormDnc({
    judul: itemEdit ? 'Ubah Produk & HPP' : 'Tambah Produk & HPP',
    fields: [
      { name: 'kodeProduk', label: 'Kode Produk', type: 'text', value: itemEdit ? itemEdit.kodeProduk : '', placeholder: 'Contoh: PRD-003', required: true },
      { name: 'namaProduk', label: 'Nama Produk', type: 'text', value: itemEdit ? itemEdit.namaProduk : '', placeholder: 'Nama produk atau layanan', required: true },
      { name: 'kategori', label: 'Kategori (Opsional)', type: 'text', value: itemEdit ? itemEdit.kategori : '', placeholder: 'Contoh: Minuman, Makanan, Jasa' },
      { name: 'satuan', label: 'Satuan', type: 'text', value: itemEdit ? itemEdit.satuan : 'Pcs', placeholder: 'Contoh: Pcs, Box, Paket', required: true },
      { name: 'hpp', label: 'HPP per Unit (Rp)', type: 'number', min: 0, step: 100, value: itemEdit ? itemEdit.hpp : '', required: true },
      { name: 'hargaJual', label: 'Harga Jual per Unit (Rp)', type: 'number', min: 0, step: 100, value: itemEdit ? itemEdit.hargaJual : '', required: true },
      {
        name: 'statusAktif',
        label: 'Status Produk',
        type: 'select',
        isBoolean: true,
        options: [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }],
        value: itemEdit ? String(Boolean(itemEdit.statusAktif)) : 'true',
        required: true
      }
    ],
    onSubmit: async data => {
      if (!data.kodeProduk || !data.namaProduk || !data.satuan) {
        tampilkanToast('Kode Produk, Nama Produk, dan Satuan wajib diisi.', 'error');
        return false;
      }
      if (data.hpp < 0 || data.hargaJual < 0) {
        tampilkanToast('HPP dan Harga Jual tidak boleh bernilai negatif.', 'error');
        return false;
      }
      const duplikat = await dbCekUnik(COLLECTIONS.produk, 'kodeProduk', data.kodeProduk, itemEdit ? itemEdit.id : null);
      if (duplikat) {
        tampilkanToast(`Kode produk "${data.kodeProduk}" sudah terdaftar.`, 'error');
        return false;
      }

      if (itemEdit) {
        await dbUpdate(COLLECTIONS.produk, itemEdit.id, data);
        const idx = stateMemori.produk.findIndex(x => x.id === itemEdit.id);
        if (idx !== -1) stateMemori.produk[idx] = { ...stateMemori.produk[idx], ...data };
        tampilkanToast('Data produk diperbarui.');
      } else {
        const baru = await dbCreate(COLLECTIONS.produk, data);
        stateMemori.produk.unshift(baru);
        tampilkanToast('Produk baru berhasil ditambahkan.');
      }
      tandaiPerluMuatUlang(['DNC-M1', 'DNC-M4', 'DNC-M5']);
      renderProdukM3();
      return true;
    }
  });
}

function hapusProduk(id) {
  const item = stateMemori.produk.find(x => x.id === id);
  if (!item) return;
  bukaKonfirmasi(`Hapus produk "${item.namaProduk}" (${item.kodeProduk})?`, async () => {
    const dipakai = await dbCekRelasiDipakai(COLLECTIONS.penjualan, 'produkId', id);
    if (dipakai) {
      tampilkanToast('Produk sudah memiliki histori transaksi penjualan. Ubah status menjadi Nonaktif sebagai gantinya.', 'warning');
      return;
    }
    await dbDelete(COLLECTIONS.produk, id);
    stateMemori.produk = stateMemori.produk.filter(x => x.id !== id);
    tandaiPerluMuatUlang(['DNC-M1', 'DNC-M4', 'DNC-M5']);
    renderProdukM3();
    tampilkanToast('Produk berhasil dihapus.');
  });
}
// ===== AKHIR BLOK: DNC_M3_PRODUK_HPP =====

// ===== BLOK: DNC_M4_PENJUALAN =====
function buatNomorTransaksi(tanggalIso) {
  const tgl = String(tanggalIso || tanggalHariIniIso()).replace(/-/g, '');
  const acak = String(Math.floor(100 + Math.random() * 900));
  return `TRX-${tgl}-${acak}`;
}

function isiDropdownProdukPenjualan() {
  const sel = document.getElementById('jual-produk');
  const aktif = stateMemori.produk.filter(p => p.statusAktif);
  const pilihanSekarang = sel.value;
  sel.innerHTML = `<option value="">-- Pilih Produk Aktif --</option>` + aktif.map(p =>
    `<option value="${esc(p.id)}">${esc(p.kodeProduk)} - ${esc(p.namaProduk)} (${formatRupiah(p.hargaJual)})</option>`
  ).join('');
  if (aktif.some(p => p.id === pilihanSekarang)) sel.value = pilihanSekarang;
}

function perbaruiPratinjauPenjualan() {
  const produkId = document.getElementById('jual-produk').value;
  const jumlah = Math.max(0, angkaAman(document.getElementById('jual-jumlah').value));
  const diskon = Math.max(0, angkaAman(document.getElementById('jual-diskon').value));
  const p = stateMemori.produk.find(x => x.id === produkId);

  if (!p || jumlah <= 0) {
    document.getElementById('preview-jual-total').textContent = 'Rp0';
    document.getElementById('preview-jual-hpp').textContent = 'Rp0';
    document.getElementById('preview-jual-laba').textContent = 'Rp0';
    return;
  }

  const subtotal = jumlah * angkaAman(p.hargaJual);
  const totalPenjualan = subtotal - diskon;
  const totalHpp = jumlah * angkaAman(p.hpp);
  const labaKotor = totalPenjualan - totalHpp;

  document.getElementById('preview-jual-total').textContent = formatRupiah(totalPenjualan);
  document.getElementById('preview-jual-hpp').textContent = formatRupiah(totalHpp);
  const elLaba = document.getElementById('preview-jual-laba');
  elLaba.textContent = formatRupiah(labaKotor);
  elLaba.className = `dnc-live-item-nilai ${labaKotor < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}`;
}

async function muatPenjualanM4(paksa = false) {
  await pastikanSemuaDataDimuat(paksa);
  if (!document.getElementById('jual-tanggal').value) {
    document.getElementById('jual-tanggal').value = tanggalHariIniIso();
  }
  isiDropdownProdukPenjualan();
  perbaruiPratinjauPenjualan();
  renderPenjualanM4();
  sudahDimuat['DNC-M4'] = true;
}

function renderPenjualanM4() {
  const kata = teks(document.getElementById('cari-m4').value).trim();
  const metode = document.getElementById('filter-metode-m4').value;
  const mulai = document.getElementById('filter-mulai-m4').value;
  const akhir = document.getElementById('filter-akhir-m4').value;

  const hasil = stateMemori.penjualan.filter(x => {
    if (metode && x.metodePembayaran !== metode) return false;
    if (!dalamRentangTanggal(x.tanggal, mulai, akhir)) return false;
    if (kata && !teks(x.nomorTransaksi).includes(kata) && !teks(x.namaProduk).includes(kata)) return false;
    return true;
  }).sort((a, b) => String(b.tanggal || '').localeCompare(String(a.tanggal || '')) || String(b.dibuat || '').localeCompare(String(a.dibuat || '')));

  // DNC-F13: Ringkasan total omzet, HPP, dan laba kotor sesuai filter
  const sumOmzet = hasil.reduce((s, x) => s + angkaAman(x.totalPenjualan), 0);
  const sumHpp = hasil.reduce((s, x) => s + angkaAman(x.totalHpp), 0);
  const sumLaba = hasil.reduce((s, x) => s + angkaAman(x.labaKotor), 0);

  document.getElementById('sum-m4-omzet').textContent = formatRupiah(sumOmzet);
  document.getElementById('sum-m4-hpp').textContent = formatRupiah(sumHpp);
  const elSumLaba = document.getElementById('sum-m4-laba');
  elSumLaba.textContent = formatRupiah(sumLaba);
  elSumLaba.className = `dnc-kpi-nilai ${sumLaba < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}`;

  renderTabelDnc('tbody-m4', hasil, [
    { label: 'No. Transaksi', render: x => `<strong>${esc(x.nomorTransaksi)}</strong>` },
    { label: 'Tanggal', render: x => formatTanggal(x.tanggal) },
    { label: 'Produk', render: x => esc(x.namaProduk) },
    { label: 'Qty', className: 'dnc-angka dnc-teks-kanan', render: x => esc(x.jumlah) },
    { label: 'Diskon', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.diskon) },
    { label: 'Total', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(x.totalPenjualan) },
    {
      label: 'Laba Kotor',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => `<span class="${angkaAman(x.labaKotor) < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}">${formatRupiah(x.labaKotor)}</span>`
    },
    { label: 'Metode', render: x => `<span class="dnc-badge dnc-badge-sukses">${esc(x.metodePembayaran)}</span>` },
    {
      label: 'Aksi',
      className: 'dnc-sel-aksi dnc-teks-kanan',
      render: x => `
        <div class="dnc-grup-aksi-baris">
          <button type="button" class="dnc-tombol dnc-tombol-sekunder dnc-tombol-aksi" data-aksi="ubah-m4" data-id="${esc(x.id)}">Ubah</button>
          <button type="button" class="dnc-tombol dnc-tombol-teks-bahaya dnc-tombol-aksi" data-aksi="hapus-m4" data-id="${esc(x.id)}">Hapus</button>
        </div>`
    }
  ]);
}

async function simpanPenjualanBaru(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-simpan-penjualan');
  const tanggal = document.getElementById('jual-tanggal').value;
  const produkId = document.getElementById('jual-produk').value;
  const jumlah = angkaAman(document.getElementById('jual-jumlah').value);
  const diskon = angkaAman(document.getElementById('jual-diskon').value);
  const metodePembayaran = document.getElementById('jual-metode').value;
  const catatan = document.getElementById('jual-catatan').value.trim();

  await denganLoading(btn, 'Menyimpan...', async () => {
    if (!tanggal || !produkId) throw new Error('Tanggal dan Produk wajib dipilih.');
    const produk = stateMemori.produk.find(p => p.id === produkId && p.statusAktif);
    if (!produk) throw new Error('Produk aktif tidak ditemukan.');
    if (jumlah <= 0) throw new Error('Jumlah unit harus lebih dari 0.');
    if (diskon < 0) throw new Error('Diskon tidak boleh bernilai negatif.');

    const hargaJualSatuan = angkaAman(produk.hargaJual);
    const hppSatuan = angkaAman(produk.hpp);
    const subtotal = jumlah * hargaJualSatuan;
    if (diskon > subtotal) throw new Error('Nominal diskon tidak boleh melebihi subtotal penjualan.');

    const totalPenjualan = subtotal - diskon;
    const totalHpp = jumlah * hppSatuan;
    const labaKotor = totalPenjualan - totalHpp;

    let nomorTransaksi = buatNomorTransaksi(tanggal);
    const duplikat = await dbCekUnik(COLLECTIONS.penjualan, 'nomorTransaksi', nomorTransaksi);
    if (duplikat) nomorTransaksi = `${nomorTransaksi}-${Date.now().toString().slice(-3)}`;

    const payload = {
      nomorTransaksi,
      tanggal,
      produkId: produk.id,
      namaProduk: produk.namaProduk,
      jumlah,
      hppSatuan,
      hargaJualSatuan,
      diskon,
      totalPenjualan,
      totalHpp,
      labaKotor,
      metodePembayaran,
      catatan
    };

    const baru = await dbCreate(COLLECTIONS.penjualan, payload);
    stateMemori.penjualan.unshift(baru);
    document.getElementById('jual-jumlah').value = 1;
    document.getElementById('jual-diskon').value = 0;
    document.getElementById('jual-catatan').value = '';
    perbaruiPratinjauPenjualan();
    tandaiPerluMuatUlang(['DNC-M1', 'DNC-M5']);
    renderPenjualanM4();
    tampilkanToast(`Transaksi ${nomorTransaksi} berhasil disimpan.`);
  });
}

function bukaFormUbahPenjualan(itemEdit) {
  bukaModalFormDnc({
    judul: `Ubah Transaksi ${itemEdit.nomorTransaksi}`,
    fields: [
      { name: 'tanggal', label: 'Tanggal', type: 'date', value: itemEdit.tanggal, required: true },
      { name: 'jumlah', label: `Jumlah (${itemEdit.namaProduk})`, type: 'number', min: 1, step: 1, value: itemEdit.jumlah, required: true },
      { name: 'diskon', label: 'Diskon (Rp)', type: 'number', min: 0, step: 100, value: itemEdit.diskon || 0 },
      { name: 'metodePembayaran', label: 'Metode Pembayaran', type: 'select', options: ['Tunai', 'Transfer', 'QRIS'], value: itemEdit.metodePembayaran, required: true },
      { name: 'catatan', label: 'Catatan (Opsional)', type: 'textarea', value: itemEdit.catatan || '' }
    ],
    onSubmit: async data => {
      if (!data.tanggal) {
        tampilkanToast('Tanggal wajib diisi.', 'error');
        return false;
      }
      if (data.jumlah <= 0) {
        tampilkanToast('Jumlah unit harus lebih dari 0.', 'error');
        return false;
      }
      if (data.diskon < 0) {
        tampilkanToast('Diskon tidak boleh negatif.', 'error');
        return false;
      }
      const subtotal = data.jumlah * angkaAman(itemEdit.hargaJualSatuan);
      if (data.diskon > subtotal) {
        tampilkanToast('Diskon tidak boleh melebihi subtotal penjualan.', 'error');
        return false;
      }
      const totalPenjualan = subtotal - data.diskon;
      const totalHpp = data.jumlah * angkaAman(itemEdit.hppSatuan);
      const labaKotor = totalPenjualan - totalHpp;
      const updatePayload = {
        tanggal: data.tanggal,
        jumlah: data.jumlah,
        diskon: data.diskon,
        totalPenjualan,
        totalHpp,
        labaKotor,
        metodePembayaran: data.metodePembayaran,
        catatan: data.catatan
      };
      await dbUpdate(COLLECTIONS.penjualan, itemEdit.id, updatePayload);
      const idx = stateMemori.penjualan.findIndex(x => x.id === itemEdit.id);
      if (idx !== -1) stateMemori.penjualan[idx] = { ...stateMemori.penjualan[idx], ...updatePayload };
      tandaiPerluMuatUlang(['DNC-M1', 'DNC-M5']);
      renderPenjualanM4();
      tampilkanToast('Transaksi penjualan diperbarui.');
      return true;
    }
  });
}

function hapusPenjualan(id) {
  const item = stateMemori.penjualan.find(x => x.id === id);
  if (!item) return;
  bukaKonfirmasi(`Hapus transaksi ${item.nomorTransaksi} (${item.namaProduk})?`, async () => {
    await dbDelete(COLLECTIONS.penjualan, id);
    stateMemori.penjualan = stateMemori.penjualan.filter(x => x.id !== id);
    tandaiPerluMuatUlang(['DNC-M1', 'DNC-M5']);
    renderPenjualanM4();
    tampilkanToast('Transaksi penjualan dihapus.');
  });
}
// ===== AKHIR BLOK: DNC_M4_PENJUALAN =====

// ===== BLOK: DNC_M5_BEP_LAPORAN =====
async function muatAnalisisBepM5(paksa = false) {
  await pastikanSemuaDataDimuat(paksa);
  isiDropdownSimulasiProduk();
  renderAnalisisBepM5();
  sudahDimuat['DNC-M5'] = true;
}

function isiDropdownSimulasiProduk() {
  const sel = document.getElementById('sim-produk');
  const terpilih = sel.value;
  sel.innerHTML = `<option value="">-- Pilih Produk --</option>` + stateMemori.produk.map(p => {
    const margin = angkaAman(p.hargaJual) - angkaAman(p.hpp);
    return `<option value="${esc(p.id)}">${esc(p.namaProduk)} (Margin ${formatRupiah(margin)}/${esc(p.satuan)})</option>`;
  }).join('');
  if (stateMemori.produk.some(p => p.id === terpilih)) sel.value = terpilih;
}

function renderAnalisisBepM5() {
  const mulai = document.getElementById('filter-mulai-m5').value;
  const akhir = document.getElementById('filter-akhir-m5').value;
  const r = hitungRingkasanFinansial(mulai, akhir);

  stateMemori.ringkasanBepTerakhir = {
    sisaModal: r.sisaModal,
    biayaTetapPeriode: r.totalBiayaTetap
  };

  // DNC-F14: Panel Analisis BEP
  const badge = document.getElementById('bep-status-badge');
  badge.textContent = r.statusBep;
  badge.className = `dnc-badge ${r.statusBep === 'Sudah BEP' ? 'dnc-badge-sukses' : 'dnc-badge-peringatan'}`;

  document.getElementById('bep-persen-teks').textContent = formatPersen(r.progresBep);
  document.getElementById('bep-progres-bar').style.width = `${Math.min(100, Math.max(0, r.progresBep))}%`;

  const catatanEl = document.getElementById('bep-catatan-status');
  if (r.totalModalInvestasi <= 0) {
    catatanEl.textContent = 'Belum ada catatan Modal Awal atau Tambahan Modal untuk menghitung progres balik modal.';
  } else if (r.statusBep === 'Sudah BEP') {
    catatanEl.textContent = 'Laba bersih kumulatif telah menutup 100% modal investasi yang ditanamkan.';
  } else {
    catatanEl.textContent = `Dibutuhkan tambahan laba bersih ${formatRupiah(r.sisaModal)} lagi untuk mencapai titik balik modal.`;
  }

  document.getElementById('bep-total-modal').textContent = formatRupiah(r.totalModalInvestasi);
  document.getElementById('bep-laba-kumulatif').textContent = formatRupiah(r.labaBersihKumulatif);
  document.getElementById('bep-sisa-modal').textContent = formatRupiah(r.sisaModal);
  document.getElementById('bep-estimasi-waktu').textContent = r.estimasiBulanTeks;
  document.getElementById('bep-operasional-rupiah').textContent = r.bepOperasionalRupiah !== null
    ? formatRupiah(r.bepOperasionalRupiah)
    : 'Belum dapat dihitung';
  document.getElementById('bep-rasio-margin').textContent = r.totalPenjualan > 0
    ? formatPersen(r.rasioMarginKontribusi * 100)
    : '0,0%';

  // DNC-F16: Rekapitulasi Laporan Laba Rugi
  const labelPeriode = (!mulai && !akhir)
    ? 'Periode: Semua Data'
    : `Periode: ${mulai ? formatTanggal(mulai) : 'Awal'} s.d. ${akhir ? formatTanggal(akhir) : 'Sekarang'}`;
  document.getElementById('laporan-periode-label').textContent = labelPeriode;
  document.getElementById('lap-omzet').textContent = formatRupiah(r.totalPenjualan);
  document.getElementById('lap-hpp').textContent = formatRupiah(r.totalHpp);
  document.getElementById('lap-laba-kotor').textContent = formatRupiah(r.labaKotor);
  document.getElementById('lap-biaya-tetap').textContent = formatRupiah(r.totalBiayaTetap);
  document.getElementById('lap-biaya-variabel').textContent = formatRupiah(r.totalBiayaVariabel);

  const elLapBersih = document.getElementById('lap-laba-bersih');
  elLapBersih.textContent = formatRupiah(r.labaBersih);
  elLapBersih.className = `dnc-angka ${r.labaBersih < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}`;
}

function jalankanSimulasiBepProduk(e) {
  e.preventDefault();
  const produkId = document.getElementById('sim-produk').value;
  const targetBiaya = angkaAman(document.getElementById('sim-target-biaya').value);

  const produk = stateMemori.produk.find(p => p.id === produkId);
  if (!produk) {
    tampilkanToast('Pilih produk terlebih dahulu.', 'error');
    return;
  }
  if (targetBiaya <= 0) {
    tampilkanToast('Target biaya harus lebih dari 0.', 'error');
    return;
  }

  const marginUnit = angkaAman(produk.hargaJual) - angkaAman(produk.hpp);
  if (marginUnit <= 0) {
    document.getElementById('sim-hasil-unit').textContent = 'Tidak valid';
    document.getElementById('sim-hasil-omzet').textContent = '-';
    document.getElementById('sim-hasil-ket').textContent =
      `Produk "${produk.namaProduk}" memiliki margin kontribusi ${formatRupiah(marginUnit)}. Naikkan harga jual atau turunkan HPP agar dapat mencapai BEP.`;
    return;
  }

  const targetUnit = Math.ceil(targetBiaya / marginUnit);
  const targetOmzet = targetUnit * angkaAman(produk.hargaJual);
  document.getElementById('sim-hasil-unit').textContent = `${targetUnit.toLocaleString('id-ID')} ${produk.satuan}`;
  document.getElementById('sim-hasil-omzet').textContent = formatRupiah(targetOmzet);
  document.getElementById('sim-hasil-ket').textContent =
    `Dengan margin ${formatRupiah(marginUnit)} per ${produk.satuan}, dibutuhkan penjualan minimal ${targetUnit.toLocaleString('id-ID')} ${produk.satuan} untuk menutup target ${formatRupiah(targetBiaya)}.`;
}

function eksporLaporanCsv() {
  const mulai = document.getElementById('filter-mulai-m5').value;
  const akhir = document.getElementById('filter-akhir-m5').value;
  const r = hitungRingkasanFinansial(mulai, akhir);

  const baris = [
    ['Komponen Laporan Laba Rugi & BEP', 'Nilai (Rp / Keterangan)'],
    ['Periode Mulai', mulai || 'Semua'],
    ['Periode Akhir', akhir || 'Semua'],
    ['Total Penjualan (Omzet)', r.totalPenjualan],
    ['Total HPP', r.totalHpp],
    ['Laba Kotor', r.labaKotor],
    ['Total Biaya Tetap', r.totalBiayaTetap],
    ['Total Biaya Variabel Operasional', r.totalBiayaVariabel],
    ['Laba Bersih Periode', r.labaBersih],
    ['Total Modal Investasi', r.totalModalInvestasi],
    ['Laba Bersih Kumulatif', r.labaBersihKumulatif],
    ['Status BEP Modal', r.statusBep],
    ['Progres BEP (%)', r.progresBep.toFixed(1)],
    ['Sisa Modal Belum Kembali', r.sisaModal],
    ['BEP Operasional (Rupiah)', r.bepOperasionalRupiah !== null ? Math.round(r.bepOperasionalRupiah) : 'Belum dapat dihitung']
  ];

  const csv = '\uFEFF' + baris.map(row =>
    row.map(sel => `"${String(sel).replace(/"/g, '""')}"`).join(',')
  ).join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `laporan-laba-rugi-bep-${tanggalHariIniIso()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  tampilkanToast('File CSV laporan berhasil diunduh.');
}
// ===== AKHIR BLOK: DNC_M5_BEP_LAPORAN =====

// ===== BLOK: DNC_BOOT =====
async function pindahMenu(kodeMenu, paksa = false) {
  stateMemori.menuAktif = kodeMenu;
  document.querySelectorAll('.dnc-seksi').forEach(s => s.classList.remove('aktif'));
  const targetSec = document.getElementById(`sec-${kodeMenu}`);
  if (targetSec) targetSec.classList.add('aktif');

  document.querySelectorAll('.dnc-nav-item, .dnc-tab-hp-item').forEach(b => {
    b.classList.toggle('aktif', b.dataset.menu === kodeMenu);
  });

  try {
    if (kodeMenu === 'DNC-M1') await muatDashboardM1(paksa || !sudahDimuat['DNC-M1']);
    else if (kodeMenu === 'DNC-M2') await muatModalBiayaM2(paksa || !sudahDimuat['DNC-M2']);
    else if (kodeMenu === 'DNC-M3') await muatProdukM3(paksa || !sudahDimuat['DNC-M3']);
    else if (kodeMenu === 'DNC-M4') await muatPenjualanM4(paksa || !sudahDimuat['DNC-M4']);
    else if (kodeMenu === 'DNC-M5') await muatAnalisisBepM5(paksa || !sudahDimuat['DNC-M5']);
  } catch (e) {
    tampilkanToast(e.message || 'Gagal memuat data menu.', 'error');
  }
}

function ikatEventAplikasi() {
  // Login & Keluar
  document.getElementById('form-login').addEventListener('submit', prosesLogin);
  document.getElementById('btn-toggle-login-pass').addEventListener('click', e => {
    togglePassword('login-password', e.currentTarget);
  });
  document.getElementById('btn-keluar-desktop').addEventListener('click', keluarAplikasi);
  document.getElementById('btn-keluar-hp').addEventListener('click', keluarAplikasi);

  // Navigasi Desktop & HP
  document.querySelectorAll('.dnc-nav-item, .dnc-tab-hp-item').forEach(btn => {
    btn.addEventListener('click', () => pindahMenu(btn.dataset.menu));
  });

  // Modal Universal & Konfirmasi
  document.getElementById('dnc-modal-tutup').addEventListener('click', tutupModalFormDnc);
  document.getElementById('dnc-modal-batal').addEventListener('click', tutupModalFormDnc);
  document.getElementById('dnc-modal-form-el').addEventListener('submit', async e => {
    e.preventDefault();
    if (!_aksiSubmitModalAktif) return;
    const btn = document.getElementById('dnc-modal-simpan');
    await denganLoading(btn, 'Menyimpan...', _aksiSubmitModalAktif);
  });

  document.getElementById('dnc-konfirmasi-tutup').addEventListener('click', tutupKonfirmasi);
  document.getElementById('dnc-konfirmasi-batal').addEventListener('click', tutupKonfirmasi);
  document.getElementById('dnc-konfirmasi-ya').addEventListener('click', async () => {
    if (!_aksiKonfirmasiAktif) return;
    const btn = document.getElementById('dnc-konfirmasi-ya');
    const aksi = _aksiKonfirmasiAktif;
    await denganLoading(btn, 'Menghapus...', async () => {
      await aksi();
      tutupKonfirmasi();
    });
  });

  // DNC-M1
  document.getElementById('btn-refresh-m1').addEventListener('click', e =>
    denganLoading(e.currentTarget, 'Memuat...', () => muatDashboardM1(true))
  );

  // DNC-M2
  document.getElementById('btn-refresh-m2').addEventListener('click', e =>
    denganLoading(e.currentTarget, 'Memuat...', () => muatModalBiayaM2(true))
  );
  document.getElementById('btn-tambah-m2').addEventListener('click', () => bukaFormModalBiaya());
  document.getElementById('cari-m2').addEventListener('input', buatDebounce(renderModalBiayaM2, 250));
  document.getElementById('filter-kategori-m2').addEventListener('change', renderModalBiayaM2);
  document.getElementById('filter-mulai-m2').addEventListener('change', renderModalBiayaM2);
  document.getElementById('filter-akhir-m2').addEventListener('change', renderModalBiayaM2);
  document.getElementById('btn-reset-m2').addEventListener('click', () => {
    document.getElementById('cari-m2').value = '';
    document.getElementById('filter-kategori-m2').value = '';
    document.getElementById('filter-mulai-m2').value = '';
    document.getElementById('filter-akhir-m2').value = '';
    renderModalBiayaM2();
  });
  document.getElementById('tbody-m2').addEventListener('click', e => {
    const btn = e.target.closest('button[data-aksi]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.aksi === 'ubah-m2') {
      const item = stateMemori.modalBiaya.find(x => x.id === id);
      if (item) bukaFormModalBiaya(item);
    } else if (btn.dataset.aksi === 'hapus-m2') {
      hapusModalBiaya(id);
    }
  });

  // DNC-M3
  document.getElementById('btn-refresh-m3').addEventListener('click', e =>
    denganLoading(e.currentTarget, 'Memuat...', () => muatProdukM3(true))
  );
  document.getElementById('btn-tambah-m3').addEventListener('click', () => bukaFormProduk());
  document.getElementById('cari-m3').addEventListener('input', buatDebounce(renderProdukM3, 250));
  document.getElementById('filter-status-m3').addEventListener('change', renderProdukM3);
  document.getElementById('tbody-m3').addEventListener('click', e => {
    const btn = e.target.closest('button[data-aksi]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.aksi === 'ubah-m3') {
      const item = stateMemori.produk.find(x => x.id === id);
      if (item) bukaFormProduk(item);
    } else if (btn.dataset.aksi === 'hapus-m3') {
      hapusProduk(id);
    }
  });

  // DNC-M4
  document.getElementById('btn-refresh-m4').addEventListener('click', e =>
    denganLoading(e.currentTarget, 'Memuat...', () => muatPenjualanM4(true))
  );
  document.getElementById('form-penjualan-baru').addEventListener('submit', simpanPenjualanBaru);
  document.getElementById('jual-produk').addEventListener('change', perbaruiPratinjauPenjualan);
  document.getElementById('jual-jumlah').addEventListener('input', perbaruiPratinjauPenjualan);
  document.getElementById('jual-diskon').addEventListener('input', perbaruiPratinjauPenjualan);
  document.getElementById('btn-reset-form-jual').addEventListener('click', () => {
    document.getElementById('form-penjualan-baru').reset();
    document.getElementById('jual-tanggal').value = tanggalHariIniIso();
    document.getElementById('jual-jumlah').value = 1;
    document.getElementById('jual-diskon').value = 0;
    perbaruiPratinjauPenjualan();
  });
  document.getElementById('cari-m4').addEventListener('input', buatDebounce(renderPenjualanM4, 250));
  document.getElementById('filter-metode-m4').addEventListener('change', renderPenjualanM4);
  document.getElementById('filter-mulai-m4').addEventListener('change', renderPenjualanM4);
  document.getElementById('filter-akhir-m4').addEventListener('change', renderPenjualanM4);
  document.getElementById('btn-reset-m4').addEventListener('click', () => {
    document.getElementById('cari-m4').value = '';
    document.getElementById('filter-metode-m4').value = '';
    document.getElementById('filter-mulai-m4').value = '';
    document.getElementById('filter-akhir-m4').value = '';
    renderPenjualanM4();
  });
  document.getElementById('tbody-m4').addEventListener('click', e => {
    const btn = e.target.closest('button[data-aksi]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.aksi === 'ubah-m4') {
      const item = stateMemori.penjualan.find(x => x.id === id);
      if (item) bukaFormUbahPenjualan(item);
    } else if (btn.dataset.aksi === 'hapus-m4') {
      hapusPenjualan(id);
    }
  });

  // DNC-M5
  document.getElementById('btn-terapkan-m5').addEventListener('click', renderAnalisisBepM5);
  document.getElementById('btn-semua-m5').addEventListener('click', () => {
    document.getElementById('filter-mulai-m5').value = '';
    document.getElementById('filter-akhir-m5').value = '';
    renderAnalisisBepM5();
  });
  document.getElementById('form-simulasi-bep').addEventListener('submit', jalankanSimulasiBepProduk);
  document.getElementById('btn-isi-sisa-modal').addEventListener('click', () => {
    document.getElementById('sim-target-biaya').value = Math.round(stateMemori.ringkasanBepTerakhir.sisaModal || 0);
  });
  document.getElementById('btn-isi-biaya-tetap').addEventListener('click', () => {
    document.getElementById('sim-target-biaya').value = Math.round(stateMemori.ringkasanBepTerakhir.biayaTetapPeriode || 0);
  });
  document.getElementById('btn-ekspor-csv').addEventListener('click', eksporLaporanCsv);
  document.getElementById('btn-cetak-laporan').addEventListener('click', () => window.print());
}

async function bootAplikasi() {
  inisialisasiPwaDnc();
  renderIndikatorPreview();
  ikatEventAplikasi();

  if (IS_PREVIEW) {
    tampilkanLayarLogin();
    return;
  }

  try {
    await inisialisasiFirebaseJikaProduksi();
    fbMod.onAuthStateChanged(fbAuth, async user => {
      if (!user) {
        tampilkanLayarLogin();
        return;
      }
      try {
        const snap = await fbMod.getDoc(fbMod.doc(fbDb, COLLECTIONS.pengguna, user.uid));
        if (snap.exists() && snap.data().role === 'Admin') {
          const p = snap.data();
          await tampilkanLayarAplikasi({
            id: user.uid,
            email: p.email || user.email,
            namaLengkap: p.namaLengkap || 'Administrator',
            role: p.role
          });
        } else {
          await fbMod.signOut(fbAuth);
          tampilkanLayarLogin();
        }
      } catch (_) {
        tampilkanLayarLogin();
      }
    });
  } catch (e) {
    tampilkanLayarLogin();
    tampilkanToast(e.message || 'Konfigurasi Firebase belum valid.', 'error');
  }
}

document.addEventListener('DOMContentLoaded', bootAplikasi);
// ===== AKHIR BLOK: DNC_BOOT =====
