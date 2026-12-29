import { useState } from 'react';

export default function FormTambahProduk({ onTambahProduk, onBuatDraftAi }) {
  const [deskripsiAi, setDeskripsiAi] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiDraftMeta, setAiDraftMeta] = useState(null);

  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Elektronik');
  const [harga, setHarga] = useState('');
  const [kondisi, setKondisi] = useState('Bekas - Baik');
  const [errorForm, setErrorForm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Memanggil endpoint AI backend untuk mengisi form sebagai DRAF saja (human-in-the-loop)
  const handleGenerateDraft = async () => {
    setAiError('');
    setErrorForm('');

    if (deskripsiAi.trim().length < 5) {
      setAiError('Tulis deskripsi barang minimal 5 karakter terlebih dahulu.');
      return;
    }

    try {
      setAiLoading(true);
      const hasil = await onBuatDraftAi(deskripsiAi.trim());
      if (!hasil || !hasil.draft) return;

      // Hanya mengisi input form sebagai draf — TIDAK langsung disimpan ke database
      setNama(hasil.draft.nama);
      setKategori(hasil.draft.kategori);
      setHarga(String(hasil.draft.harga));
      setKondisi(hasil.draft.kondisi);
      setAiDraftMeta(hasil.meta ?? null);
    } catch (err) {
      setAiError(err.message || 'Gagal membuat draf dengan AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorForm('');

    if (!nama.trim() || !harga) {
      setErrorForm('Mohon isi nama dan harga barang!');
      return;
    }

    const payload = {
      nama: nama.trim(),
      kategori,
      harga: Number(harga),
      kondisi,
    };

    try {
      setSubmitting(true);
      await onTambahProduk(payload);
      setNama('');
      setHarga('');
      setDeskripsiAi('');
      setAiDraftMeta(null);
      setAiError('');
    } catch (err) {
      setErrorForm(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form-tambah" onSubmit={handleSubmit}>
      <h2>Tambah Barang Bekas</h2>

      {/* Bagian Asisten AI — Prinsip Human-in-the-Loop */}
      <div className="ai-box">
        <div className="ai-box-header">
          <span className="ai-badge">Asisten AI</span>
          <span className="ai-hint">Isi form otomatis sebagai draf</span>
        </div>

        <div className="form-group">
          <label htmlFor="ai-deskripsi">Deskripsi bebas barang:</label>
          <textarea
            id="ai-deskripsi"
            rows={3}
            value={deskripsiAi}
            onChange={(e) => setDeskripsiAi(e.target.value)}
            placeholder="Contoh: Jual sepatu lari Nike size 42 bekas pemakaian wajar masih sangat bagus, harga 350rb"
            maxLength={500}
          />
        </div>

        {aiError && <div className="alert-error">{aiError}</div>}

        <button
          type="button"
          className="btn-ai"
          onClick={handleGenerateDraft}
          disabled={aiLoading}
        >
          {aiLoading ? 'Mengekstrak draf dengan AI...' : 'Buat Draf dengan AI'}
        </button>
      </div>

      {aiDraftMeta && (
        <div
          className={
            aiDraftMeta.usedFallback ? 'alert-ai-fallback' : 'alert-ai-draft'
          }
        >
          <strong>
            {aiDraftMeta.usedFallback
              ? 'Draf AI (Menggunakan Fallback — Belum Tersimpan)'
              : 'Draf AI Terisi — Belum Tersimpan'}
          </strong>
          <p>{aiDraftMeta.notice}</p>
        </div>
      )}

      {errorForm && <div className="alert-error">{errorForm}</div>}

      <div className="form-group">
        <label htmlFor="produk-nama">Nama Barang:</label>
        <input
          id="produk-nama"
          type="text"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          placeholder="Contoh: Keyboard Mechanical"
        />
      </div>

      <div className="form-group">
        <label htmlFor="produk-kategori">Kategori:</label>
        <select
          id="produk-kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value)}
        >
          <option value="Elektronik">Elektronik</option>
          <option value="Pakaian">Pakaian</option>
          <option value="Sepatu">Sepatu</option>
          <option value="Buku">Buku</option>
          <option value="Aksesoris">Aksesoris</option>
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="produk-harga">Harga (Rp):</label>
        <input
          id="produk-harga"
          type="number"
          value={harga}
          onChange={(e) => setHarga(e.target.value)}
          placeholder="450000"
        />
      </div>

      <div className="form-group">
        <label htmlFor="produk-kondisi">Kondisi:</label>
        <select
          id="produk-kondisi"
          value={kondisi}
          onChange={(e) => setKondisi(e.target.value)}
        >
          <option value="Bekas - Seperti Baru">Bekas - Seperti Baru</option>
          <option value="Bekas - Sangat Baik">Bekas - Sangat Baik</option>
          <option value="Bekas - Baik">Bekas - Baik</option>
        </select>
      </div>

      <button type="submit" disabled={submitting}>
        {submitting
          ? 'Menyimpan...'
          : aiDraftMeta
            ? 'Konfirmasi & Tambah Produk'
            : 'Tambah Produk'}
      </button>
    </form>
  );
}
