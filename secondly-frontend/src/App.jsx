import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import Ringkasan from './components/Ringkasan';
import FormTambahProduk from './components/FormTambahProduk';
import DaftarProduk from './components/DaftarProduk';
import AuthForm from './components/AuthForm';
import './App.css';

const API_BASE_URL = 'http://localhost:3000';
const PRODUK_URL = `${API_BASE_URL}/produk`;
const AUTH_ME_URL = `${API_BASE_URL}/auth/me`;
const AI_DRAFT_URL = `${API_BASE_URL}/ai/draft-produk`;
const TOKEN_STORAGE_KEY = 'secondly_access_token';
const USER_STORAGE_KEY = 'secondly_user';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authNotice, setAuthNotice] = useState('');

  const [daftarProduk, setDaftarProduk] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorServer, setErrorServer] = useState(null);

  const clearSession = useCallback((pesan = '') => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setDaftarProduk([]);
    setAuthNotice(pesan);
  }, []);

  const handleLoginSuccess = (accessToken, userData) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, accessToken);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    setToken(accessToken);
    setUser(userData);
    setAuthNotice('');
  };

  const handleLogout = () => {
    clearSession('');
  };

  // GET: Verifikasi sesi (/auth/me) & ambil daftar produk (/produk) dengan Bearer token
  useEffect(() => {
    if (!token) return;

    const authHeaders = {
      Authorization: `Bearer ${token}`,
    };

    const fetchDataPrivat = async () => {
      try {
        setLoading(true);
        setErrorServer(null);

        const [meResponse, produkResponse] = await Promise.all([
          fetch(AUTH_ME_URL, { headers: authHeaders }),
          fetch(PRODUK_URL, { headers: authHeaders }),
        ]);

        if (meResponse.status === 401 || produkResponse.status === 401) {
          clearSession('Sesi login tidak valid atau telah berakhir. Silakan masuk kembali.');
          return;
        }

        if (meResponse.ok) {
          const profil = await meResponse.json();
          setUser(profil);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profil));
        }

        if (!produkResponse.ok) {
          throw new Error('Gagal memuat data produk dari server.');
        }

        const data = await produkResponse.json();
        setDaftarProduk(data);
      } catch (err) {
        setErrorServer(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDataPrivat();
  }, [token, clearSession]);

  // POST: Minta draf produk terstruktur dari backend AI (TIDAK menyimpan ke DB — human-in-the-loop)
  const handleBuatDraftAi = async (deskripsi) => {
    const response = await fetch(AI_DRAFT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ deskripsi }),
    });

    if (response.status === 401) {
      clearSession('Sesi login telah berakhir. Silakan masuk kembali.');
      return null;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(
          'Terlalu banyak permintaan ke layanan AI (429). Tunggu 1 menit atau isi form secara manual.',
        );
      }
      const pesanError = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || `Layanan AI gagal merespons (HTTP ${response.status}).`;
      throw new Error(pesanError);
    }

    return data;
  };

  // POST: Tambah produk baru ke backend (endpoint privat dengan JWT)
  const handleTambahProduk = async (produkBaru) => {
    const response = await fetch(PRODUK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(produkBaru),
    });

    if (response.status === 401) {
      clearSession('Sesi login telah berakhir. Silakan masuk kembali.');
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      const pesanError = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Gagal menambahkan produk.';
      throw new Error(pesanError);
    }

    setDaftarProduk((prev) => [data, ...prev]);
  };

  // PATCH: Ubah status Tersedia <-> Terjual di backend (endpoint privat dengan JWT)
  const handleUbahStatus = async (id, statusSekarang) => {
    const statusBaru = statusSekarang === 'Tersedia' ? 'Terjual' : 'Tersedia';
    try {
      const response = await fetch(`${PRODUK_URL}/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: statusBaru }),
      });

      if (response.status === 401) {
        clearSession('Sesi login telah berakhir. Silakan masuk kembali.');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Gagal mengubah status.');

      setDaftarProduk((prev) =>
        prev.map((item) => (item.id === id ? data : item)),
      );
    } catch (err) {
      alert(err.message);
    }
  };

  // DELETE: Hapus produk dari backend (endpoint privat dengan JWT)
  const handleHapusProduk = async (id, nama) => {
    if (!window.confirm(`Yakin ingin menghapus "${nama}" dari katalog?`)) return;

    try {
      const response = await fetch(`${PRODUK_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        clearSession('Sesi login telah berakhir. Silakan masuk kembali.');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Gagal menghapus produk.');

      setDaftarProduk((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const totalTersedia = daftarProduk.filter((p) => p.status === 'Tersedia').length;

  return (
    <div className="app-container">
      <Header user={token ? user : null} onLogout={handleLogout} />

      {!token ? (
        <AuthForm onLoginSuccess={handleLoginSuccess} initialError={authNotice} />
      ) : (
        <>
          <Ringkasan totalProduk={daftarProduk.length} totalTersedia={totalTersedia} />

          <div className="main-content">
            <FormTambahProduk
              onTambahProduk={handleTambahProduk}
              onBuatDraftAi={handleBuatDraftAi}
            />
            <DaftarProduk
              daftarProduk={daftarProduk}
              loading={loading}
              errorServer={errorServer}
              onUbahStatus={handleUbahStatus}
              onHapusProduk={handleHapusProduk}
            />
          </div>
        </>
      )}
    </div>
  );
}
