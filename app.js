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
  penjualan: 'penjualan',
  pengaturan: 'pengaturan'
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

let _tesseractPromise = null;
function muatTesseractJs() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (_tesseractPromise) return _tesseractPromise;
  _tesseractPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.onload = () => resolve(window.Tesseract);
    s.onerror = () => reject(new Error('Gagal memuat mesin OCR pembaca bukti transfer.'));
    document.head.appendChild(s);
  });
  return _tesseractPromise;
}

function ekstrakNominalDariTeksOcr(teksOcr) {
  if (!teksOcr) return null;
  const bersih = String(teksOcr).replace(/\r/g, '\n');
  const parseKandidat = str => {
    let s = String(str || '').trim();
    s = s.replace(/[.,]\d{2}$/, '');
    const digit = s.replace(/[^\d]/g, '');
    if (!digit || digit.length < 3 || digit.length > 10) return null;
    if (digit.startsWith('0')) return null;
    const val = Number(digit);
    if (!Number.isFinite(val) || val < 100 || (val >= 1990 && val <= 2100)) return null;
    return val;
  };

  const prioritas = [];
  const regexRp = /(?:rp\.?|idr)\s*([\d][\d.,\s]{1,16})/gi;
  let m;
  while ((m = regexRp.exec(bersih)) !== null) {
    const n = parseKandidat(m[1]);
    if (n) prioritas.push(n);
  }
  if (prioritas.length) return Math.max(...prioritas);

  const baris = bersih.split('\n');
  const kataKunci = /(total|nominal|jumlah|transfer|bayar|tagihan|amount|nilai)/i;
  const dariKunci = [];
  baris.forEach((b, idx) => {
    if (kataKunci.test(b)) {
      const gabung = `${b} ${baris[idx + 1] || ''}`;
      const cocok = gabung.match(/\b\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?\b/g) || [];
      cocok.forEach(c => {
        const n = parseKandidat(c);
        if (n) dariKunci.push(n);
      });
    }
  });
  if (dariKunci.length) return Math.max(...dariKunci);

  const umum = [];
  const cocokUmum = bersih.match(/\b\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?\b/g) || [];
  cocokUmum.forEach(c => {
    const n = parseKandidat(c);
    if (n) umum.push(n);
  });
  return umum.length ? Math.max(...umum) : null;
}

function kompresGambarKeBase64(file, maxDim = 1280, kualitas = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const rasio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * rasio);
          h = Math.round(h * rasio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', kualitas);
        resolve({
          dataUrl,
          base64: dataUrl.split(',')[1] || '',
          mimeType: 'image/jpeg',
          namaFile: (file.name || 'bukti-tf.jpg').replace(/\.[^.]+$/, '') + '.jpg'
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const stateMemori = {
  modalBiaya: [],
  penjualan: [],
  pengaturanDrive: {
    aktif: false,
    urlWebhookDrive: '',
    folderIdBeli: '',
    folderIdJual: ''
  },
  targetBep: {
    targetModalBep: 0,
    tanggalMulai: '',
    targetDurasiBulan: 0
  },
  skalaKurvaBep: 'auto',
  draftBukti: { beli: null, jual: null },
  menuAktif: 'DNC-M1',
  grafikBulanan: null,
  grafikBep: null
};

const sudahDimuat = {
  'DNC-M1': false,
  'DNC-M2': false,
  'DNC-M4': false,
  'PENGATURAN': false,
  'TARGET_BEP': false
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

function formatTanggalSingkat(tglIso) {
  const s = String(tglIso || '').slice(0, 10);
  const p = s.split('-');
  return p.length === 3 ? `${p[2]}/${p[1]}` : s || '-';
}

function tambahBulanYm(ym, offsetBulan) {
  const [yStr, mStr] = String(ym || tanggalHariIniIso().slice(0, 7)).split('-');
  const d = new Date(Number(yStr) || 2026, (Number(mStr) || 1) - 1 + Number(offsetBulan || 0), 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function tambahBulanIso(tglIso, jumlahBulan) {
  const s = String(tglIso || tanggalHariIniIso()).slice(0, 10);
  const p = s.split('-').map(Number);
  if (p.length !== 3 || !p[0] || !p[1] || !p[2]) return tanggalHariIniIso();
  const d = new Date(p[0], p[1] - 1 + Number(jumlahBulan || 0), p[2]);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatSumbuRupiah(angka) {
  const n = Number(angka) || 0;
  const abs = Math.abs(n);
  const tanda = n < 0 ? '-' : '';
  if (abs >= 1e9) return `${tanda}Rp${(abs / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })}M`;
  if (abs >= 1e6) return `${tanda}Rp${(abs / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`;
  if (abs >= 1e3) return `${tanda}Rp${(abs / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 })}rb`;
  return `${tanda}Rp${abs}`;
}

function normalisasiBotTelegram(input) {
  const rawVal = String(input === null || input === undefined ? '' : input).trim();
  if (!rawVal) return { bot: '', url: '', valid: true };

  const matchUrl = rawVal.match(/^(?:https?:\/\/)?(?:www\.)?(?:t\.me|telegram\.me)\/([a-zA-Z0-9_]{3,64})(\?[a-zA-Z0-9_=&%-]+)?\/?$/i);
  if (matchUrl) {
    const username = matchUrl[1];
    const query = matchUrl[2] || '';
    return {
      bot: `@${username}`,
      url: `https://t.me/${username}${query}`,
      valid: true
    };
  }

  const matchUser = rawVal.match(/^@?([a-zA-Z0-9_]{3,64})$/);
  if (matchUser) {
    const username = matchUser[1];
    return {
      bot: `@${username}`,
      url: `https://t.me/${username}`,
      valid: true
    };
  }

  return { bot: rawVal, url: '', valid: false };
}

function renderLinkTelegramHtml(item, kecil = false) {
  const botAsli = String((item && item.distributorBot) || '').trim();
  const urlAsli = String((item && item.distributorUrl) || '').trim();
  if (!botAsli && !urlAsli) {
    return kecil ? '' : '<span class="dnc-teks-redup">-</span>';
  }
  const info = normalisasiBotTelegram(urlAsli || botAsli);
  const label = botAsli || info.bot || '-';
  const href = /^https:\/\/t\.me\/[a-zA-Z0-9_]{3,64}(\?[a-zA-Z0-9_=&%-]+)?$/i.test(urlAsli)
    ? urlAsli
    : info.url;
  if (!href) return esc(label);
  const kelas = kecil ? 'dnc-link-telegram dnc-link-telegram-kecil' : 'dnc-link-telegram';
  return `<a class="${kelas}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" title="Buka Bot Telegram ${esc(label)} untuk beli lagi"><svg class="dnc-ikon dnc-ikon-kecil"><use href="#icon-telegram"></use></svg><span>${esc(label)}</span></a>`;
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
      namaPos: 'Pembelian Mesin & Perlengkapan Usaha',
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
  penjualan: [
    {
      id: 'pj-01',
      dibuat: '2026-01-20T11:00:00.000Z',
      nomorTransaksi: 'TRX-20260120-001',
      tanggal: '2026-01-20',
      namaProduk: 'Paket Kopi Susu 250ml',
      hargaBeli: 1330000,
      hargaJual: 3030000,
      totalHpp: 1330000,
      totalPenjualan: 3030000,
      labaKotor: 1700000,
      distributorBot: '@kopisusu_supplier_bot',
      distributorUrl: 'https://t.me/kopisusu_supplier_bot',
      buktiBeliUrl: '',
      buktiJualUrl: ''
    },
    {
      id: 'pj-02',
      dibuat: '2026-02-14T15:20:00.000Z',
      nomorTransaksi: 'TRX-20260214-002',
      tanggal: '2026-02-14',
      namaProduk: 'Paket Kue Kering Nastar',
      hargaBeli: 3040000,
      hargaJual: 5200000,
      totalHpp: 3040000,
      totalPenjualan: 5200000,
      labaKotor: 2160000,
      distributorBot: '@nastar_grosir_bot',
      distributorUrl: 'https://t.me/nastar_grosir_bot',
      buktiBeliUrl: '',
      buktiJualUrl: ''
    }
  ],
  pengaturan: [
    {
      id: 'gdrive',
      aktif: false,
      urlWebhookDrive: '',
      folderIdBeli: '',
      folderIdJual: ''
    },
    {
      id: 'target_bep',
      targetModalBep: 0,
      tanggalMulai: '2026-01-01',
      targetDurasiBulan: 6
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

async function dbGetDoc(namaKoleksi, docId) {
  if (IS_PREVIEW) {
    return (memoriPreview[namaKoleksi] || []).find(x => x.id === docId) || null;
  }
  await inisialisasiFirebaseJikaProduksi();
  const snap = await fbMod.getDoc(fbMod.doc(fbDb, namaKoleksi, docId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

async function dbSetDoc(namaKoleksi, docId, payload) {
  const diperbarui = new Date().toISOString();
  if (IS_PREVIEW) {
    if (!memoriPreview[namaKoleksi]) memoriPreview[namaKoleksi] = [];
    const idx = memoriPreview[namaKoleksi].findIndex(x => x.id === docId);
    const dataBaru = { ...payload, id: docId, diperbarui };
    if (idx === -1) memoriPreview[namaKoleksi].push(dataBaru);
    else memoriPreview[namaKoleksi][idx] = dataBaru;
    return dataBaru;
  }
  await inisialisasiFirebaseJikaProduksi();
  const dataSimpan = { ...payload, id: docId, diperbarui };
  await fbMod.setDoc(fbMod.doc(fbDb, namaKoleksi, docId), dataSimpan, { merge: true });
  return dataSimpan;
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
  stateMemori.penjualan = [];
  stateMemori.draftBukti = { beli: null, jual: null };
  stateMemori.pengaturanDrive = { aktif: false, urlWebhookDrive: '', folderIdBeli: '', folderIdJual: '' };
  stateMemori.targetBep = { targetModalBep: 0, tanggalMulai: '', targetDurasiBulan: 0 };
  stateMemori.skalaKurvaBep = 'auto';
  tandaiPerluMuatUlang(['DNC-M1', 'DNC-M2', 'DNC-M4', 'PENGATURAN', 'TARGET_BEP']);
  document.getElementById('form-login').reset();
  tampilkanLayarLogin();
  tampilkanToast('Anda telah keluar dari sistem.');
}
// ===== AKHIR BLOK: DNC_AUTH =====

// ===== BLOK: DNC_M1_DASHBOARD =====
function ambilHargaBeliItem(x) {
  return angkaAman(x.hargaBeli !== undefined ? x.hargaBeli : x.totalHpp);
}

function ambilHargaJualItem(x) {
  return angkaAman(x.hargaJual !== undefined ? x.hargaJual : x.totalPenjualan);
}

async function pastikanSemuaDataDimuat(paksa = false) {
  const perluModal = paksa || !sudahDimuat['DNC-M2'];
  const perluJual = paksa || !sudahDimuat['DNC-M4'];
  const perluDrive = paksa || !sudahDimuat['PENGATURAN'];
  const perluTargetBep = paksa || !sudahDimuat['TARGET_BEP'];

  const tugas = [];
  if (perluModal) {
    tugas.push(dbList(COLLECTIONS.modalBiaya, { limitCount: 500 }).then(d => {
      stateMemori.modalBiaya = d;
      sudahDimuat['DNC-M2'] = true;
    }));
  }
  if (perluJual) {
    tugas.push(dbList(COLLECTIONS.penjualan, { limitCount: 500 }).then(d => {
      stateMemori.penjualan = d;
      sudahDimuat['DNC-M4'] = true;
    }));
  }
  if (perluDrive) {
    tugas.push(muatPengaturanDrive(paksa).catch(() => {}));
  }
  if (perluTargetBep) {
    tugas.push(muatTargetBep(paksa).catch(() => {}));
  }
  if (tugas.length) await Promise.all(tugas);
}

function cariTanggalMulaiOtomatis() {
  const semuaTanggal = [
    ...stateMemori.modalBiaya.map(x => String(x.tanggal || '').slice(0, 10)),
    ...stateMemori.penjualan.map(x => String(x.tanggal || '').slice(0, 10))
  ].filter(t => /^\d{4}-\d{2}-\d{2}$/.test(t)).sort();
  return semuaTanggal.length ? semuaTanggal[0] : tanggalHariIniIso();
}

function hitungRingkasanFinansial() {
  const modalSemua = stateMemori.modalBiaya;
  const jualSemua = stateMemori.penjualan;

  const totalModalInvestasi = modalSemua
    .filter(x => x.kategori === 'Modal Awal' || x.kategori === 'Tambahan Modal')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);

  const semuaBiayaTetap = modalSemua
    .filter(x => x.kategori === 'Biaya Tetap')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const semuaBiayaVariabel = modalSemua
    .filter(x => x.kategori === 'Biaya Variabel Operasional')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const semuaBiayaOperasional = semuaBiayaTetap + semuaBiayaVariabel;

  const semuaHargaBeli = jualSemua.reduce((s, x) => s + ambilHargaBeliItem(x), 0);
  const semuaPenjualan = jualSemua.reduce((s, x) => s + ambilHargaJualItem(x), 0);
  const labaKotorKumulatif = semuaPenjualan - semuaHargaBeli;
  const labaBersihKumulatif = labaKotorKumulatif - semuaBiayaOperasional;

  // Progres BEP dihitung dari Modal (atau Target Modal BEP), Harga Beli, Harga Jual, dan Laba Bersih
  const cfgTarget = stateMemori.targetBep || {};
  const targetModalManual = Math.max(0, angkaAman(cfgTarget.targetModalBep));
  const targetModalEfektif = targetModalManual > 0 ? targetModalManual : totalModalInvestasi;
  const labelTargetModal = targetModalManual > 0 ? 'Target Modal BEP' : 'Modal';

  let progresBep = 0;
  let statusBep = 'Belum BEP';
  let sisaModal = 0;
  let basisTargetBep = targetModalEfektif;
  let rumusRincian = '';

  if (targetModalEfektif > 0) {
    basisTargetBep = targetModalEfektif;
    if (labaBersihKumulatif >= targetModalEfektif) {
      statusBep = 'Sudah BEP';
      sisaModal = 0;
      progresBep = (labaBersihKumulatif / targetModalEfektif) * 100;
    } else if (labaBersihKumulatif <= 0) {
      statusBep = 'Belum BEP';
      progresBep = 0;
      sisaModal = targetModalEfektif + Math.abs(labaBersihKumulatif);
    } else {
      statusBep = 'Belum BEP';
      progresBep = (labaBersihKumulatif / targetModalEfektif) * 100;
      sisaModal = targetModalEfektif - labaBersihKumulatif;
    }
    const infoDurasi = angkaAman(cfgTarget.targetDurasiBulan) > 0 ? ` • Target ${angkaAman(cfgTarget.targetDurasiBulan)} Bln` : '';
    rumusRincian = `Laba Bersih ${formatRupiah(labaBersihKumulatif)} (Jual ${formatRupiah(semuaPenjualan)} - Beli ${formatRupiah(semuaHargaBeli)} - Ops ${formatRupiah(semuaBiayaOperasional)}) / ${labelTargetModal} ${formatRupiah(targetModalEfektif)}${infoDurasi}`;
  } else if (semuaHargaBeli > 0 || semuaBiayaOperasional > 0) {
    basisTargetBep = semuaHargaBeli + semuaBiayaOperasional;
    progresBep = basisTargetBep > 0 ? Math.max(0, (semuaPenjualan / basisTargetBep) * 100) : 0;
    statusBep = semuaPenjualan >= basisTargetBep ? 'Sudah BEP' : 'Belum BEP';
    sisaModal = Math.max(0, basisTargetBep - semuaPenjualan);
    rumusRincian = `Jual ${formatRupiah(semuaPenjualan)} / (Harga Beli ${formatRupiah(semuaHargaBeli)} + Ops ${formatRupiah(semuaBiayaOperasional)}) | Laba Bersih ${formatRupiah(labaBersihKumulatif)}`;
  } else {
    statusBep = 'Belum Ada Data';
    progresBep = 0;
    sisaModal = 0;
    rumusRincian = 'Catat Modal & Input Penjualan untuk menghitung Progres BEP';
  }

  // Rekap bulanan untuk grafik
  const petaBulan = {};
  const pastikanBulan = ym => {
    if (!ym) return;
    if (!petaBulan[ym]) petaBulan[ym] = { penjualan: 0, beli: 0, operasional: 0 };
  };
  jualSemua.forEach(x => {
    const ym = String(x.tanggal || '').slice(0, 7);
    if (!ym) return;
    pastikanBulan(ym);
    petaBulan[ym].penjualan += ambilHargaJualItem(x);
    petaBulan[ym].beli += ambilHargaBeliItem(x);
  });
  modalSemua.forEach(x => {
    const ym = String(x.tanggal || '').slice(0, 7);
    if (!ym) return;
    pastikanBulan(ym);
    if (x.kategori === 'Biaya Tetap' || x.kategori === 'Biaya Variabel Operasional') {
      petaBulan[ym].operasional += angkaAman(x.nominal);
    }
  });

  const daftarBulan = Object.keys(petaBulan).sort();
  let akumulasi = 0;
  const seriBulanan = daftarBulan.map(ym => {
    const d = petaBulan[ym];
    const totalBiaya = d.beli + d.operasional;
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

  return {
    totalModalInvestasi,
    semuaHargaBeli,
    semuaPenjualan,
    semuaBiayaOperasional,
    jumlahTransaksiSemua: jualSemua.length,
    labaKotorKumulatif,
    labaBersihKumulatif,
    progresBep,
    statusBep,
    sisaModal,
    basisTargetBep,
    rumusRincian,
    seriBulanan
  };
}

async function muatDashboardM1(paksa = false) {
  await pastikanSemuaDataDimuat(paksa);
  const r = hitungRingkasanFinansial();

  // Kartu KPI 4 Kolom
  document.getElementById('kpi-total-modal').textContent = formatRupiah(r.totalModalInvestasi);
  document.getElementById('kpi-total-beli').textContent = formatRupiah(r.semuaHargaBeli);
  document.getElementById('kpi-total-penjualan').textContent = formatRupiah(r.semuaPenjualan);
  document.getElementById('kpi-total-penjualan-info').textContent = `${r.jumlahTransaksiSemua} transaksi tercatat`;

  const elLaba = document.getElementById('kpi-laba-bersih');
  elLaba.textContent = formatRupiah(r.labaBersihKumulatif);
  elLaba.className = `dnc-kpi-nilai ${r.labaBersihKumulatif < 0 ? 'dnc-teks-bahaya' : ''}`;

  // Kartu Banner Progres BEP
  const persenBar = Math.min(100, Math.max(0, r.progresBep));
  document.getElementById('kpi-progres-bep').textContent = formatPersen(r.progresBep);
  document.getElementById('kpi-bep-bar').style.width = `${persenBar}%`;

  const badgeBep = document.getElementById('kpi-bep-status-badge');
  badgeBep.textContent = r.statusBep;
  badgeBep.className = `dnc-badge ${r.statusBep === 'Sudah BEP' ? 'dnc-badge-sukses' : 'dnc-badge-peringatan'}`;

  document.getElementById('kpi-sisa-modal').textContent = r.statusBep === 'Sudah BEP'
    ? 'Status: Sudah BEP (Target balik modal tercapai 100%)'
    : (r.basisTargetBep <= 0
      ? 'Belum ada catatan modal maupun transaksi penjualan'
      : `Sisa target balik modal: ${formatRupiah(r.sisaModal)}`);
  document.getElementById('kpi-bep-rumus-rincian').textContent = r.rumusRincian;

  const ikonBox = document.getElementById('kpi-bep-ikon-box');
  ikonBox.className = `dnc-kpi-ikon ${r.statusBep === 'Sudah BEP' ? '' : 'peringatan'}`;

  // Tabel Penjualan Terbaru (5 terakhir)
  const terbaru = [...stateMemori.penjualan]
    .sort((a, b) => String(b.dibuat || '').localeCompare(String(a.dibuat || '')))
    .slice(0, 5);

  renderTabelDnc('tbody-dashboard-penjualan', terbaru, [
    { label: 'Tanggal', render: x => formatTanggal(x.tanggal) },
    {
      label: 'Produk',
      render: x => {
        const botHtml = renderLinkTelegramHtml(x, true);
        return `<div>${esc(x.namaProduk)}</div>${botHtml ? `<div>${botHtml}</div>` : ''}`;
      }
    },
    { label: 'Total', className: 'dnc-angka dnc-teks-kanan', render: x => formatRupiah(ambilHargaJualItem(x)) },
    {
      label: 'Laba Kotor',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => {
        const laba = ambilHargaJualItem(x) - ambilHargaBeliItem(x);
        return `<span class="${laba < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}">${formatRupiah(laba)}</span>`;
      }
    }
  ], 'Belum ada transaksi penjualan');

  // Peringatan Margin Penjualan (Harga Jual <= Harga Beli)
  const wadahPeringatan = document.getElementById('list-peringatan-margin');
  const transaksiBermasalah = stateMemori.penjualan.filter(x => (ambilHargaJualItem(x) - ambilHargaBeliItem(x)) <= 0);
  if (transaksiBermasalah.length === 0) {
    wadahPeringatan.innerHTML = `<div class="dnc-item-aman">Seluruh transaksi penjualan memiliki margin positif (Harga Jual lebih tinggi dari Harga Beli).</div>`;
  } else {
    wadahPeringatan.innerHTML = transaksiBermasalah.slice(0, 6).map(x => {
      const beli = ambilHargaBeliItem(x);
      const jual = ambilHargaJualItem(x);
      const margin = jual - beli;
      return `
        <div class="dnc-item-peringatan">
          <div>
            <div class="dnc-item-peringatan-nama">${esc(x.namaProduk)} (${esc(x.nomorTransaksi || '-')})</div>
            <div class="dnc-item-peringatan-info">Harga Beli ${formatRupiah(beli)} | Harga Jual ${formatRupiah(jual)}</div>
          </div>
          <span class="dnc-badge dnc-badge-peringatan dnc-angka">Margin ${formatRupiah(margin)}</span>
        </div>`;
    }).join('');
  }

  // Render 2 Grafik Analitik via Chart.js Lazy-Load
  try {
    const Chart = await muatChartJs();
    const labelBulan = r.seriBulanan.length ? r.seriBulanan.map(s => s.label) : ['Belum Ada Data'];
    const dataOmzet = r.seriBulanan.length ? r.seriBulanan.map(s => s.penjualan) : [0];
    const dataBiaya = r.seriBulanan.length ? r.seriBulanan.map(s => s.totalBiaya) : [0];
    const dataLaba = r.seriBulanan.length ? r.seriBulanan.map(s => s.labaBersih) : [0];

    if (stateMemori.grafikBulanan) stateMemori.grafikBulanan.destroy();
    const ctx1 = document.getElementById('chart-bulanan').getContext('2d');
    stateMemori.grafikBulanan = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: labelBulan,
        datasets: [
          { label: 'Harga Jual', data: dataOmzet, backgroundColor: '#16A34A', borderRadius: 6 },
          { label: 'Harga Beli & Ops', data: dataBiaya, backgroundColor: '#EAB308', borderRadius: 6 },
          { label: 'Laba Bersih', data: dataLaba, backgroundColor: '#14532D', borderRadius: 6 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Manrope', size: 11 } } },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.dataset.label}: ${formatRupiah(ctx.parsed.y)}`
            }
          }
        },
        scales: {
          y: { ticks: { font: { family: 'Manrope', size: 11 }, callback: v => formatSumbuRupiah(v) } },
          x: { ticks: { font: { family: 'Manrope', size: 11 } } }
        }
      }
    });

    await renderGrafikBepM1(r);
  } catch (err) {
    tampilkanToast(err.message || 'Gagal menampilkan grafik.', 'warning');
  }

  sudahDimuat['DNC-M1'] = true;
}

function bangunSeriKurvaBep(modeSkala, r) {
  const cfg = stateMemori.targetBep || {};
  const durasiCfg = Math.max(0, Math.round(angkaAman(cfg.targetDurasiBulan)));
  const targetGaris = r.basisTargetBep;

  // Kumpulkan seluruh kejadian yang mengubah laba bersih secara kronologis
  const kejadian = [];
  stateMemori.penjualan.forEach(x => {
    const tgl = String(x.tanggal || '').slice(0, 10);
    if (!tgl) return;
    kejadian.push({
      tanggal: tgl,
      urut: `${tgl}T${String(x.dibuat || '').slice(11) || '00:00:00'}`,
      laba: ambilHargaJualItem(x) - ambilHargaBeliItem(x),
      label: x.namaProduk || 'Penjualan'
    });
  });
  stateMemori.modalBiaya.forEach(x => {
    if (x.kategori !== 'Biaya Tetap' && x.kategori !== 'Biaya Variabel Operasional') return;
    const tgl = String(x.tanggal || '').slice(0, 10);
    if (!tgl) return;
    kejadian.push({
      tanggal: tgl,
      urut: `${tgl}T${String(x.dibuat || '').slice(11) || '00:00:00'}`,
      laba: -angkaAman(x.nominal),
      label: x.namaPos || x.kategori
    });
  });
  kejadian.sort((a, b) => a.urut.localeCompare(b.urut));

  const bulanUnik = [...new Set(kejadian.map(k => k.tanggal.slice(0, 7)))].sort();
  const hariUnik = [...new Set(kejadian.map(k => k.tanggal))].sort();

  let modeAktif = modeSkala || 'auto';
  if (modeAktif === 'auto') {
    if (durasiCfg > 0) modeAktif = 'target';
    else if (bulanUnik.length >= 2) modeAktif = 'bulanan';
    else if (hariUnik.length >= 2) modeAktif = 'harian';
    else modeAktif = 'transaksi';
  }

  let labels = [];
  let dataAkumulasi = [];
  let dataLintasanTarget = null;
  let keterangan = '';

  if (modeAktif === 'target') {
    const durasi = durasiCfg > 0 ? durasiCfg : 6;
    const tglMulai = cfg.tanggalMulai || cariTanggalMulaiOtomatis();
    const ymMulai = tglMulai.slice(0, 7);
    const tglAkhir = tambahBulanIso(tglMulai, durasi);
    const ymSekarang = tanggalHariIniIso().slice(0, 7);
    const ymTerakhirEvent = bulanUnik.length ? bulanUnik[bulanUnik.length - 1] : ymMulai;
    const ymBatasAktual = ymTerakhirEvent > ymSekarang ? ymTerakhirEvent : ymSekarang;

    const labaPerYm = {};
    let akumulasiSebelum = 0;
    kejadian.forEach(k => {
      const ym = k.tanggal.slice(0, 7);
      if (ym < ymMulai) {
        akumulasiSebelum += k.laba;
      } else {
        labaPerYm[ym] = (labaPerYm[ym] || 0) + k.laba;
      }
    });

    labels = ['Mulai'];
    dataAkumulasi = [akumulasiSebelum];
    dataLintasanTarget = [0];
    let jalan = akumulasiSebelum;

    for (let i = 1; i <= durasi; i++) {
      const ym = tambahBulanYm(ymMulai, i - 1);
      labels.push(namaBulanSingkat(ym));
      dataLintasanTarget.push(Math.round((targetGaris / durasi) * i));
      if (ym <= ymBatasAktual) {
        jalan += (labaPerYm[ym] || 0);
        dataAkumulasi.push(jalan);
      } else {
        dataAkumulasi.push(null);
      }
    }

    const butuhPerBulan = targetGaris > 0 ? Math.ceil(targetGaris / durasi) : 0;
    keterangan = durasiCfg > 0
      ? `Target waktu ${durasi} bulan (${formatTanggal(tglMulai)} s.d. ${formatTanggal(tglAkhir)}) • Perlu ${formatRupiah(butuhPerBulan)}/bulan`
      : `Simulasi 6 bulan otomatis — atur target waktu persis di menu Pencatatan Modal & Biaya > Atur Target BEP.`;
  } else if (modeAktif === 'transaksi') {
    labels = ['Mulai'];
    dataAkumulasi = [0];
    let jalan = 0;
    kejadian.forEach((k, idx) => {
      jalan += k.laba;
      labels.push(`#${idx + 1} (${formatTanggalSingkat(k.tanggal)})`);
      dataAkumulasi.push(jalan);
    });
    if (labels.length === 1) {
      labels.push('Hari Ini');
      dataAkumulasi.push(0);
    }
    keterangan = `Skala per transaksi (${kejadian.length} catatan laba/biaya) terhadap garis target ${formatRupiah(targetGaris)}.`;
  } else if (modeAktif === 'harian') {
    labels = ['Mulai'];
    dataAkumulasi = [0];
    const perHari = {};
    kejadian.forEach(k => {
      perHari[k.tanggal] = (perHari[k.tanggal] || 0) + k.laba;
    });
    let jalan = 0;
    Object.keys(perHari).sort().forEach(tgl => {
      jalan += perHari[tgl];
      labels.push(formatTanggalSingkat(tgl));
      dataAkumulasi.push(jalan);
    });
    if (labels.length === 1) {
      labels.push(formatTanggalSingkat(tanggalHariIniIso()));
      dataAkumulasi.push(0);
    }
    keterangan = `Skala harian terhadap garis target ${formatRupiah(targetGaris)}.`;
  } else {
    labels = ['Mulai'];
    dataAkumulasi = [0];
    r.seriBulanan.forEach(s => {
      labels.push(s.label);
      dataAkumulasi.push(s.akumulasiLaba);
    });
    if (labels.length === 1) {
      labels.push(namaBulanSingkat(tanggalHariIniIso().slice(0, 7)));
      dataAkumulasi.push(0);
    }
    keterangan = `Skala bulanan terhadap garis target ${formatRupiah(targetGaris)}.`;
  }

  const dataTargetModal = labels.map(() => targetGaris);
  return {
    labels,
    dataAkumulasi,
    dataLintasanTarget,
    dataTargetModal,
    targetGaris,
    keterangan
  };
}

async function renderGrafikBepM1(r) {
  const Chart = await muatChartJs();
  const selSkala = document.getElementById('filter-skala-bep');
  const modeSkala = selSkala ? selSkala.value : stateMemori.skalaKurvaBep;
  const kurva = bangunSeriKurvaBep(modeSkala, r);

  const subEl = document.getElementById('bep-kurva-sub');
  if (subEl) subEl.textContent = kurva.keterangan;

  const datasets = [
    {
      label: 'Akumulasi Laba Bersih',
      data: kurva.dataAkumulasi,
      borderColor: '#16A34A',
      backgroundColor: 'rgba(22, 163, 74, 0.12)',
      fill: true,
      tension: 0.25,
      borderWidth: 2.5,
      pointRadius: 3.5,
      pointHoverRadius: 5.5,
      pointBackgroundColor: '#16A34A'
    }
  ];

  if (kurva.dataLintasanTarget) {
    datasets.push({
      label: 'Lintasan Target Waktu',
      data: kurva.dataLintasanTarget,
      borderColor: '#0284C7',
      borderDash: [4, 4],
      borderWidth: 2,
      pointRadius: 2,
      pointHoverRadius: 4,
      fill: false
    });
  }

  datasets.push({
    label: 'Target Modal BEP',
    data: kurva.dataTargetModal,
    borderColor: '#EAB308',
    borderDash: [6, 5],
    pointRadius: 0,
    pointHitRadius: 8,
    borderWidth: 2.2,
    fill: false
  });

  if (stateMemori.grafikBep) stateMemori.grafikBep.destroy();
  const ctx2 = document.getElementById('chart-bep').getContext('2d');
  stateMemori.grafikBep = new Chart(ctx2, {
    type: 'line',
    data: {
      labels: kurva.labels,
      datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { position: 'bottom', labels: { boxWidth: 10, font: { family: 'Manrope', size: 11 } } },
        tooltip: {
          callbacks: {
            label: ctx => ctx.parsed.y === null
              ? `${ctx.dataset.label}: Belum berjalan`
              : `${ctx.dataset.label}: ${formatRupiah(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { font: { family: 'Manrope', size: 11 }, callback: v => formatSumbuRupiah(v) }
        },
        x: { ticks: { font: { family: 'Manrope', size: 11 } } }
      }
    }
  });
}
// ===== AKHIR BLOK: DNC_M1_DASHBOARD =====

// ===== BLOK: DNC_M2_MODAL_BIAYA =====
const KATEGORI_MODAL_BIAYA = [
  'Modal Awal',
  'Tambahan Modal',
  'Biaya Tetap',
  'Biaya Variabel Operasional'
];

async function muatTargetBep(paksa = false) {
  if (!paksa && sudahDimuat['TARGET_BEP']) {
    renderRingkasanTargetBepM2();
    return;
  }
  const doc = await dbGetDoc(COLLECTIONS.pengaturan, 'target_bep');
  if (doc) {
    stateMemori.targetBep = {
      targetModalBep: Math.max(0, angkaAman(doc.targetModalBep)),
      tanggalMulai: String(doc.tanggalMulai || '').slice(0, 10),
      targetDurasiBulan: Math.max(0, Math.round(angkaAman(doc.targetDurasiBulan)))
    };
  }
  sudahDimuat['TARGET_BEP'] = true;
  renderRingkasanTargetBepM2();
}

function renderRingkasanTargetBepM2() {
  const elRingkas = document.getElementById('m2-target-bep-ringkasan');
  const elBadge = document.getElementById('m2-target-bep-badge');
  const elPeriode = document.getElementById('m2-target-bep-periode');
  const elKebutuhan = document.getElementById('m2-target-bep-kebutuhan');
  if (!elRingkas || !elBadge || !elPeriode || !elKebutuhan) return;

  const cfg = stateMemori.targetBep || {};
  const totalModalAsli = stateMemori.modalBiaya
    .filter(x => x.kategori === 'Modal Awal' || x.kategori === 'Tambahan Modal')
    .reduce((s, x) => s + angkaAman(x.nominal), 0);
  const targetManual = Math.max(0, angkaAman(cfg.targetModalBep));
  const targetEfektif = targetManual > 0 ? targetManual : totalModalAsli;
  const durasi = Math.max(0, Math.round(angkaAman(cfg.targetDurasiBulan)));

  if (durasi > 0) {
    const tglMulai = cfg.tanggalMulai || cariTanggalMulaiOtomatis();
    const tglAkhir = tambahBulanIso(tglMulai, durasi);
    const butuhPerBulan = targetEfektif > 0 ? Math.ceil(targetEfektif / durasi) : 0;

    elRingkas.textContent = targetEfektif > 0
      ? `Target ${formatRupiah(targetEfektif)} dalam ${durasi} Bulan`
      : `Target Waktu ${durasi} Bulan (Catat Modal / Target Modal)`;
    elBadge.textContent = `Aktif • ${durasi} Bulan`;
    elBadge.className = 'dnc-badge dnc-badge-sukses';
    elPeriode.textContent = `Periode: ${formatTanggal(tglMulai)} s.d. ${formatTanggal(tglAkhir)} • Sumber target: ${targetManual > 0 ? 'Manual' : 'Otomatis Total Modal'}`;
    elKebutuhan.textContent = butuhPerBulan > 0
      ? `Target Laba/Bulan: ${formatRupiah(butuhPerBulan)}`
      : 'Target Laba/Bulan: Isi Modal Investasi dulu';
  } else if (targetManual > 0) {
    elRingkas.textContent = `Target Modal BEP Manual: ${formatRupiah(targetManual)}`;
    elBadge.textContent = 'Target Nominal Aktif';
    elBadge.className = 'dnc-badge dnc-badge-sukses';
    elPeriode.textContent = 'Isi Target Waktu (Bulan) jika ingin menampilkan garis lintasan target waktu pada Kurva BEP Dashboard.';
    elKebutuhan.textContent = 'Target Laba/Bulan: -';
  } else {
    elRingkas.textContent = totalModalAsli > 0
      ? `Mengikuti Total Modal (${formatRupiah(totalModalAsli)}) — Waktu BEP belum diatur`
      : 'Belum diatur — klik Atur Target BEP';
    elBadge.textContent = 'Otomatis dari Modal';
    elBadge.className = 'dnc-badge dnc-badge-netral';
    elPeriode.textContent = 'Tentukan target jangka waktu balik modal (bulan) untuk menampilkan garis lintasan target BEP di Dashboard.';
    elKebutuhan.textContent = 'Target Laba/Bulan: -';
  }
}

function bukaModalTargetBep() {
  const cfg = stateMemori.targetBep || {};
  const defaultMulai = cfg.tanggalMulai || cariTanggalMulaiOtomatis();
  bukaModalFormDnc({
    judul: 'Atur Target Modal & Waktu BEP',
    teksSimpan: 'Simpan Target BEP',
    fields: [
      {
        name: 'targetModalBep',
        label: 'Target Modal BEP (Rp) — Isi 0 untuk otomatis ikut Total Modal Investasi',
        type: 'number',
        min: 0,
        step: 1000,
        value: cfg.targetModalBep || 0,
        placeholder: '0 (otomatis dari Total Modal)'
      },
      {
        name: 'tanggalMulai',
        label: 'Tanggal Mulai Hitung Target BEP',
        type: 'date',
        value: defaultMulai,
        required: true
      },
      {
        name: 'targetDurasiBulan',
        label: 'Target Waktu Balik Modal (Bulan) — Isi 0 untuk nonaktifkan batas waktu',
        type: 'number',
        min: 0,
        step: 1,
        value: cfg.targetDurasiBulan || 6,
        placeholder: 'Contoh: 6 atau 12'
      }
    ],
    onSubmit: async data => {
      if (data.targetModalBep < 0) {
        tampilkanToast('Target Modal BEP tidak boleh negatif.', 'error');
        return false;
      }
      if (!data.tanggalMulai) {
        tampilkanToast('Tanggal mulai wajib diisi.', 'error');
        return false;
      }
      const durasi = Math.round(data.targetDurasiBulan);
      if (durasi < 0 || durasi > 120) {
        tampilkanToast('Target waktu balik modal harus antara 0 hingga 120 bulan.', 'error');
        return false;
      }
      const payload = {
        targetModalBep: data.targetModalBep,
        tanggalMulai: data.tanggalMulai,
        targetDurasiBulan: durasi
      };
      await dbSetDoc(COLLECTIONS.pengaturan, 'target_bep', payload);
      stateMemori.targetBep = payload;
      sudahDimuat['TARGET_BEP'] = true;
      tandaiPerluMuatUlang(['DNC-M1']);
      renderRingkasanTargetBepM2();
      tampilkanToast('Target Modal & Waktu BEP berhasil disimpan.');
      return true;
    }
  });
}

async function muatModalBiayaM2(paksa = false) {
  const tugas = [];
  if (paksa || !sudahDimuat['DNC-M2']) {
    tugas.push(dbList(COLLECTIONS.modalBiaya, { limitCount: 500 }).then(d => {
      stateMemori.modalBiaya = d;
      sudahDimuat['DNC-M2'] = true;
    }));
  }
  if (paksa || !sudahDimuat['TARGET_BEP']) {
    tugas.push(muatTargetBep(paksa).catch(() => {}));
  }
  if (tugas.length) await Promise.all(tugas);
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
  renderRingkasanTargetBepM2();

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
      tandaiPerluMuatUlang(['DNC-M1']);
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
    tandaiPerluMuatUlang(['DNC-M1']);
    renderModalBiayaM2();
    tampilkanToast('Data modal & biaya dihapus.');
  });
}
// ===== AKHIR BLOK: DNC_M2_MODAL_BIAYA =====

// ===== BLOK: DNC_M4_PENJUALAN =====
function buatNomorTransaksi(tanggalIso) {
  const tgl = String(tanggalIso || tanggalHariIniIso()).replace(/-/g, '');
  const d = new Date();
  const jam = String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
  const acak = String(Math.floor(10 + Math.random() * 90));
  return `TRX-${tgl}-${jam}${acak}`;
}

function perbaruiBadgeStatusDrive() {
  const badge = document.getElementById('status-koneksi-drive');
  if (!badge) return;
  const cfg = stateMemori.pengaturanDrive;
  if (cfg.aktif && cfg.urlWebhookDrive) {
    badge.textContent = 'Google Drive: Terhubung';
    badge.className = 'dnc-badge dnc-badge-sukses';
  } else {
    badge.textContent = 'Google Drive: Belum Diatur';
    badge.className = 'dnc-badge dnc-badge-netral';
  }
}

async function muatPengaturanDrive(paksa = false) {
  if (!paksa && sudahDimuat['PENGATURAN']) {
    perbaruiBadgeStatusDrive();
    return;
  }
  const doc = await dbGetDoc(COLLECTIONS.pengaturan, 'gdrive');
  if (doc) {
    stateMemori.pengaturanDrive = {
      aktif: Boolean(doc.aktif),
      urlWebhookDrive: String(doc.urlWebhookDrive || '').trim(),
      folderIdBeli: String(doc.folderIdBeli || '').trim(),
      folderIdJual: String(doc.folderIdJual || '').trim()
    };
  }
  sudahDimuat['PENGATURAN'] = true;
  perbaruiBadgeStatusDrive();
}

function bukaModalPengaturanDrive() {
  const cfg = stateMemori.pengaturanDrive;
  bukaModalFormDnc({
    judul: 'Pengaturan Google Drive (Arsip Bukti TF)',
    teksSimpan: 'Simpan Pengaturan',
    fields: [
      {
        name: 'aktif',
        label: 'Status Penyimpanan Google Drive',
        type: 'select',
        isBoolean: true,
        options: [
          { value: 'true', label: 'Aktif (Simpan gambar ke Google Drive)' },
          { value: 'false', label: 'Nonaktif (Hanya deteksi angka OCR)' }
        ],
        value: String(Boolean(cfg.aktif)),
        required: true
      },
      {
        name: 'urlWebhookDrive',
        label: 'URL Web App Google Apps Script Bridge',
        type: 'url',
        value: cfg.urlWebhookDrive || '',
        placeholder: 'https://script.google.com/macros/s/.../exec'
      },
      {
        name: 'folderIdBeli',
        label: 'ID Folder Google Drive (Bukti TF Harga Beli)',
        type: 'text',
        value: cfg.folderIdBeli || '',
        placeholder: 'Opsional: tempel ID folder khusus bukti beli'
      },
      {
        name: 'folderIdJual',
        label: 'ID Folder Google Drive (Bukti TF Harga Jual)',
        type: 'text',
        value: cfg.folderIdJual || '',
        placeholder: 'Opsional: tempel ID folder khusus bukti jual'
      }
    ],
    onSubmit: async data => {
      if (data.aktif && !data.urlWebhookDrive) {
        tampilkanToast('Isi URL Web App Google Apps Script Bridge terlebih dahulu untuk mengaktifkan arsip Drive.', 'error');
        return false;
      }
      await dbSetDoc(COLLECTIONS.pengaturan, 'gdrive', {
        aktif: Boolean(data.aktif),
        urlWebhookDrive: data.urlWebhookDrive,
        folderIdBeli: data.folderIdBeli,
        folderIdJual: data.folderIdJual
      });
      stateMemori.pengaturanDrive = {
        aktif: Boolean(data.aktif),
        urlWebhookDrive: data.urlWebhookDrive,
        folderIdBeli: data.folderIdBeli,
        folderIdJual: data.folderIdJual
      };
      sudahDimuat['PENGATURAN'] = true;
      perbaruiBadgeStatusDrive();
      tampilkanToast('Pengaturan Google Drive berhasil disimpan.');
      return true;
    }
  });
}

function renderPreviewBukti(jenis) {
  const box = document.getElementById(`preview-bukti-${jenis}`);
  const draft = stateMemori.draftBukti[jenis];
  if (!box) return;
  if (!draft) {
    box.classList.add('dnc-disembunyikan');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('dnc-disembunyikan');
  box.innerHTML = `
    <img class="dnc-upload-thumb" src="${draft.dataUrl}" alt="Pratinjau bukti transfer">
    <div class="dnc-upload-meta">${esc(draft.namaFile)}</div>
    <button type="button" class="dnc-tombol dnc-tombol-teks-bahaya dnc-tombol-aksi" data-hapus-draft="${esc(jenis)}">Hapus</button>
  `;
}

function resetDraftBukti(jenis) {
  stateMemori.draftBukti[jenis] = null;
  const inpFile = document.getElementById(`jual-bukti-${jenis}`);
  if (inpFile) inpFile.value = '';
  const statusEl = document.getElementById(`ocr-status-${jenis}`);
  if (statusEl) {
    statusEl.textContent = 'Opsional: scan angka otomatis';
    statusEl.className = 'dnc-ocr-status';
  }
  renderPreviewBukti(jenis);
}

async function tanganiUploadBuktiTf(jenis, file) {
  if (!file) return;
  if (!String(file.type || '').startsWith('image/')) {
    tampilkanToast('File bukti transfer wajib berupa gambar (JPG/PNG/WebP).', 'error');
    return;
  }
  const statusEl = document.getElementById(`ocr-status-${jenis}`);
  const inpNominal = document.getElementById(jenis === 'beli' ? 'jual-harga-beli' : 'jual-harga-jual');

  try {
    statusEl.textContent = 'Memproses gambar...';
    statusEl.className = 'dnc-ocr-status memindai';
    const hasilKompres = await kompresGambarKeBase64(file);
    stateMemori.draftBukti[jenis] = hasilKompres;
    renderPreviewBukti(jenis);

    statusEl.textContent = 'Memindai angka bukti TF (OCR)...';
    const Tesseract = await muatTesseractJs();
    const res = await Tesseract.recognize(hasilKompres.dataUrl, 'eng+ind');
    const teksTerbaca = res && res.data ? res.data.text : '';
    const nominal = ekstrakNominalDariTeksOcr(teksTerbaca);

    if (nominal && nominal > 0) {
      inpNominal.value = nominal;
      perbaruiPratinjauPenjualan();
      statusEl.textContent = `Angka terdeteksi: ${formatRupiah(nominal)}`;
      statusEl.className = 'dnc-ocr-status sukses';
      tampilkanToast(`Nominal ${jenis === 'beli' ? 'Harga Beli' : 'Harga Jual'} terdeteksi: ${formatRupiah(nominal)}`);
    } else {
      statusEl.textContent = 'Angka belum terbaca, ketik manual (gambar siap diarsipkan)';
      statusEl.className = 'dnc-ocr-status gagal';
    }
  } catch (err) {
    statusEl.textContent = 'Gagal memindai angka, silakan ketik manual';
    statusEl.className = 'dnc-ocr-status gagal';
    tampilkanToast(err.message || 'Gagal membaca gambar bukti TF.', 'warning');
  }
}

async function uploadBuktiKeDrive(jenis, nomorTransaksi, namaProduk) {
  const draft = stateMemori.draftBukti[jenis];
  const cfg = stateMemori.pengaturanDrive;
  if (!draft || !cfg.aktif || !cfg.urlWebhookDrive) return '';
  if (IS_PREVIEW) return '';

  const folderId = jenis === 'beli' ? cfg.folderIdBeli : cfg.folderIdJual;
  const slugProduk = String(namaProduk || 'produk').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 32);
  const namaFileDrive = `${nomorTransaksi}_${jenis.toUpperCase()}_${slugProduk}.jpg`;

  const resp = await fetch(cfg.urlWebhookDrive, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'uploadBukti',
      jenis,
      folderId: folderId || '',
      fileName: namaFileDrive,
      mimeType: draft.mimeType,
      base64: draft.base64
    })
  });
  const textResp = await resp.text();
  let json;
  try { json = JSON.parse(textResp); }
  catch (_) { throw new Error('Respon Google Drive Bridge tidak valid.'); }
  if (!json || !json.ok || !json.url) {
    throw new Error((json && json.message) || 'Gagal mengunggah bukti TF ke Google Drive.');
  }
  return json.url;
}

function perbaruiPreviewDistributor() {
  const inp = document.getElementById('jual-distributor');
  const btn = document.getElementById('btn-buka-bot-preview');
  if (!inp || !btn) return;
  const info = normalisasiBotTelegram(inp.value);
  if (info.url) {
    btn.href = info.url;
    btn.title = `Buka Bot Telegram ${info.bot}`;
    btn.classList.remove('dnc-disembunyikan');
  } else {
    btn.href = '#';
    btn.classList.add('dnc-disembunyikan');
  }
}

function isiDatalistDistributor() {
  const dl = document.getElementById('daftar-distributor-bot');
  if (!dl) return;
  const unik = [];
  const sudah = new Set();
  stateMemori.penjualan.forEach(x => {
    const bot = String(x.distributorBot || '').trim();
    const kunci = teks(bot);
    if (bot && !sudah.has(kunci)) {
      sudah.add(kunci);
      unik.push(bot);
    }
  });
  dl.innerHTML = unik.map(bot => `<option value="${esc(bot)}"></option>`).join('');
}

function perbaruiPratinjauPenjualan() {
  const hargaBeli = Math.max(0, angkaAman(document.getElementById('jual-harga-beli').value));
  const hargaJual = Math.max(0, angkaAman(document.getElementById('jual-harga-jual').value));
  const laba = hargaJual - hargaBeli;

  document.getElementById('preview-jual-beli').textContent = formatRupiah(hargaBeli);
  document.getElementById('preview-jual-total').textContent = formatRupiah(hargaJual);
  const elLaba = document.getElementById('preview-jual-laba');
  elLaba.textContent = formatRupiah(laba);
  elLaba.className = `dnc-live-item-nilai ${laba < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}`;
}

async function muatPenjualanM4(paksa = false) {
  await pastikanSemuaDataDimuat(paksa);
  perbaruiBadgeStatusDrive();
  isiDatalistDistributor();
  perbaruiPreviewDistributor();
  perbaruiPratinjauPenjualan();
  renderPenjualanM4();
  sudahDimuat['DNC-M4'] = true;
}

function renderPenjualanM4() {
  const kata = teks(document.getElementById('cari-m4').value).trim();
  const mulai = document.getElementById('filter-mulai-m4').value;
  const akhir = document.getElementById('filter-akhir-m4').value;

  const hasil = stateMemori.penjualan.filter(x => {
    if (!dalamRentangTanggal(x.tanggal, mulai, akhir)) return false;
    if (
      kata
      && !teks(x.nomorTransaksi).includes(kata)
      && !teks(x.namaProduk).includes(kata)
      && !teks(x.distributorBot).includes(kata)
    ) return false;
    return true;
  }).sort((a, b) => String(b.dibuat || '').localeCompare(String(a.dibuat || '')));

  const sumOmzet = hasil.reduce((s, x) => s + ambilHargaJualItem(x), 0);
  const sumBeli = hasil.reduce((s, x) => s + ambilHargaBeliItem(x), 0);
  const sumLaba = sumOmzet - sumBeli;

  document.getElementById('sum-m4-omzet').textContent = formatRupiah(sumOmzet);
  document.getElementById('sum-m4-hpp').textContent = formatRupiah(sumBeli);
  const elSumLaba = document.getElementById('sum-m4-laba');
  elSumLaba.textContent = formatRupiah(sumLaba);
  elSumLaba.className = `dnc-kpi-nilai ${sumLaba < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}`;

  renderTabelDnc('tbody-m4', hasil, [
    { label: 'No. Transaksi', render: x => `<strong>${esc(x.nomorTransaksi || '-')}</strong>` },
    { label: 'Tanggal', render: x => formatTanggal(x.tanggal) },
    { label: 'Nama Produk', render: x => esc(x.namaProduk) },
    { label: 'Distributor', render: x => renderLinkTelegramHtml(x, false) },
    {
      label: 'Harga Beli',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => {
        const link = x.buktiBeliUrl
          ? `<div><a class="dnc-link-bukti" href="${esc(x.buktiBeliUrl)}" target="_blank" rel="noopener noreferrer">Bukti TF Beli</a></div>`
          : '';
        return `<div>${formatRupiah(ambilHargaBeliItem(x))}</div>${link}`;
      }
    },
    {
      label: 'Harga Jual',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => {
        const link = x.buktiJualUrl
          ? `<div><a class="dnc-link-bukti" href="${esc(x.buktiJualUrl)}" target="_blank" rel="noopener noreferrer">Bukti TF Jual</a></div>`
          : '';
        return `<div>${formatRupiah(ambilHargaJualItem(x))}</div>${link}`;
      }
    },
    {
      label: 'Laba',
      className: 'dnc-angka dnc-teks-kanan',
      render: x => {
        const laba = ambilHargaJualItem(x) - ambilHargaBeliItem(x);
        return `<span class="${laba < 0 ? 'dnc-teks-bahaya' : 'dnc-teks-sukses'}">${formatRupiah(laba)}</span>`;
      }
    },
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

function resetFormInputPenjualan() {
  document.getElementById('form-penjualan-baru').reset();
  resetDraftBukti('beli');
  resetDraftBukti('jual');
  perbaruiPreviewDistributor();
  perbaruiPratinjauPenjualan();
}

async function simpanPenjualanBaru(e) {
  e.preventDefault();
  const btn = document.getElementById('btn-simpan-penjualan');
  const namaProduk = document.getElementById('jual-nama-produk').value.trim();
  const distributorInput = document.getElementById('jual-distributor').value.trim();
  const hargaBeli = angkaAman(document.getElementById('jual-harga-beli').value);
  const hargaJual = angkaAman(document.getElementById('jual-harga-jual').value);

  await denganLoading(btn, 'Menyimpan...', async () => {
    if (!namaProduk) throw new Error('Nama Produk wajib diisi.');
    const infoBot = normalisasiBotTelegram(distributorInput);
    if (distributorInput && !infoBot.valid) {
      throw new Error('Format Bot Telegram tidak valid. Gunakan @username_bot atau tautan t.me/username_bot.');
    }
    if (hargaBeli < 0 || hargaJual < 0) throw new Error('Harga Beli dan Harga Jual tidak boleh bernilai negatif.');
    if (hargaBeli === 0 && hargaJual === 0) throw new Error('Isi Harga Beli atau Harga Jual terlebih dahulu.');

    // Tanggal & Nomor Transaksi otomatis terdeteksi saat input selesai
    const tanggal = tanggalHariIniIso();
    let nomorTransaksi = buatNomorTransaksi(tanggal);
    const duplikat = await dbCekUnik(COLLECTIONS.penjualan, 'nomorTransaksi', nomorTransaksi);
    if (duplikat) nomorTransaksi = `${nomorTransaksi}-${Date.now().toString().slice(-3)}`;

    let buktiBeliUrl = '';
    let buktiJualUrl = '';
    const adaDraft = Boolean(stateMemori.draftBukti.beli || stateMemori.draftBukti.jual);
    if (adaDraft && stateMemori.pengaturanDrive.aktif && stateMemori.pengaturanDrive.urlWebhookDrive) {
      btn.textContent = 'Mengunggah ke Drive...';
      try {
        if (stateMemori.draftBukti.beli) {
          buktiBeliUrl = await uploadBuktiKeDrive('beli', nomorTransaksi, namaProduk);
        }
        if (stateMemori.draftBukti.jual) {
          buktiJualUrl = await uploadBuktiKeDrive('jual', nomorTransaksi, namaProduk);
        }
      } catch (errDrive) {
        tampilkanToast(`Transaksi tetap disimpan, namun unggah Drive gagal: ${errDrive.message}`, 'warning');
      }
      btn.textContent = 'Menyimpan...';
    } else if (adaDraft && !stateMemori.pengaturanDrive.aktif) {
      tampilkanToast('Gambar bukti TF tidak diarsipkan karena Pengaturan Google Drive belum diaktifkan.', 'warning');
    }

    const labaKotor = hargaJual - hargaBeli;
    const payload = {
      nomorTransaksi,
      tanggal,
      namaProduk,
      distributorBot: infoBot.bot,
      distributorUrl: infoBot.url,
      hargaBeli,
      hargaJual,
      totalHpp: hargaBeli,
      totalPenjualan: hargaJual,
      labaKotor,
      buktiBeliUrl,
      buktiJualUrl
    };

    const baru = await dbCreate(COLLECTIONS.penjualan, payload);
    stateMemori.penjualan.unshift(baru);
    resetFormInputPenjualan();
    isiDatalistDistributor();
    tandaiPerluMuatUlang(['DNC-M1']);
    renderPenjualanM4();
    tampilkanToast(`Penjualan ${nomorTransaksi} (${formatTanggal(tanggal)}) berhasil disimpan.`);
  });
}

function bukaFormUbahPenjualan(itemEdit) {
  bukaModalFormDnc({
    judul: `Ubah Penjualan ${itemEdit.nomorTransaksi || ''}`,
    fields: [
      { name: 'namaProduk', label: 'Nama Produk', type: 'text', value: itemEdit.namaProduk || '', required: true },
      { name: 'distributorBot', label: 'Nama Distributor (Bot Telegram)', type: 'text', value: itemEdit.distributorBot || '', placeholder: 'Contoh: @namabot_distributor atau t.me/namabot' },
      { name: 'hargaBeli', label: 'Harga Beli Produk (Rp)', type: 'number', min: 0, step: 1, value: ambilHargaBeliItem(itemEdit), required: true },
      { name: 'hargaJual', label: 'Harga Jual Produk (Rp)', type: 'number', min: 0, step: 1, value: ambilHargaJualItem(itemEdit), required: true }
    ],
    onSubmit: async data => {
      if (!data.namaProduk) {
        tampilkanToast('Nama Produk wajib diisi.', 'error');
        return false;
      }
      const infoBot = normalisasiBotTelegram(data.distributorBot);
      if (data.distributorBot && !infoBot.valid) {
        tampilkanToast('Format Bot Telegram tidak valid. Gunakan @username_bot atau tautan t.me/username_bot.', 'error');
        return false;
      }
      if (data.hargaBeli < 0 || data.hargaJual < 0) {
        tampilkanToast('Harga Beli dan Harga Jual tidak boleh negatif.', 'error');
        return false;
      }
      const labaKotor = data.hargaJual - data.hargaBeli;
      const updatePayload = {
        namaProduk: data.namaProduk,
        distributorBot: infoBot.bot,
        distributorUrl: infoBot.url,
        hargaBeli: data.hargaBeli,
        hargaJual: data.hargaJual,
        totalHpp: data.hargaBeli,
        totalPenjualan: data.hargaJual,
        labaKotor
      };
      await dbUpdate(COLLECTIONS.penjualan, itemEdit.id, updatePayload);
      const idx = stateMemori.penjualan.findIndex(x => x.id === itemEdit.id);
      if (idx !== -1) stateMemori.penjualan[idx] = { ...stateMemori.penjualan[idx], ...updatePayload };
      isiDatalistDistributor();
      tandaiPerluMuatUlang(['DNC-M1']);
      renderPenjualanM4();
      tampilkanToast('Data penjualan diperbarui.');
      return true;
    }
  });
}

function hapusPenjualan(id) {
  const item = stateMemori.penjualan.find(x => x.id === id);
  if (!item) return;
  bukaKonfirmasi(`Hapus penjualan ${item.nomorTransaksi || ''} (${item.namaProduk})?`, async () => {
    await dbDelete(COLLECTIONS.penjualan, id);
    stateMemori.penjualan = stateMemori.penjualan.filter(x => x.id !== id);
    isiDatalistDistributor();
    tandaiPerluMuatUlang(['DNC-M1']);
    renderPenjualanM4();
    tampilkanToast('Data penjualan dihapus.');
  });
}
// ===== AKHIR BLOK: DNC_M4_PENJUALAN =====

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
    else if (kodeMenu === 'DNC-M4') await muatPenjualanM4(paksa || !sudahDimuat['DNC-M4']);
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
  document.getElementById('filter-skala-bep').addEventListener('change', e => {
    stateMemori.skalaKurvaBep = e.target.value;
    renderGrafikBepM1(hitungRingkasanFinansial()).catch(() => {});
  });

  // DNC-M2
  document.getElementById('btn-target-bep-m2').addEventListener('click', async () => {
    await muatTargetBep(false).catch(() => {});
    bukaModalTargetBep();
  });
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

  // DNC-M4: Input Penjualan & Pengaturan Google Drive
  document.getElementById('btn-pengaturan-drive').addEventListener('click', async () => {
    await muatPengaturanDrive(false).catch(() => {});
    bukaModalPengaturanDrive();
  });
  document.getElementById('btn-refresh-m4').addEventListener('click', e =>
    denganLoading(e.currentTarget, 'Memuat...', () => muatPenjualanM4(true))
  );
  document.getElementById('form-penjualan-baru').addEventListener('submit', simpanPenjualanBaru);
  document.getElementById('jual-distributor').addEventListener('input', perbaruiPreviewDistributor);
  document.getElementById('jual-distributor').addEventListener('change', perbaruiPreviewDistributor);
  document.getElementById('jual-harga-beli').addEventListener('input', perbaruiPratinjauPenjualan);
  document.getElementById('jual-harga-jual').addEventListener('input', perbaruiPratinjauPenjualan);
  document.getElementById('jual-bukti-beli').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (file) tanganiUploadBuktiTf('beli', file);
  });
  document.getElementById('jual-bukti-jual').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    if (file) tanganiUploadBuktiTf('jual', file);
  });
  document.getElementById('preview-bukti-beli').addEventListener('click', e => {
    const btn = e.target.closest('button[data-hapus-draft]');
    if (btn) resetDraftBukti(btn.dataset.hapusDraft);
  });
  document.getElementById('preview-bukti-jual').addEventListener('click', e => {
    const btn = e.target.closest('button[data-hapus-draft]');
    if (btn) resetDraftBukti(btn.dataset.hapusDraft);
  });
  document.getElementById('btn-reset-form-jual').addEventListener('click', resetFormInputPenjualan);
  document.getElementById('cari-m4').addEventListener('input', buatDebounce(renderPenjualanM4, 250));
  document.getElementById('filter-mulai-m4').addEventListener('change', renderPenjualanM4);
  document.getElementById('filter-akhir-m4').addEventListener('change', renderPenjualanM4);
  document.getElementById('btn-reset-m4').addEventListener('click', () => {
    document.getElementById('cari-m4').value = '';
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
