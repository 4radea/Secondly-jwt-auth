import { useState } from 'react';
import { API_BASE_URL } from '../config/api';

const AUTH_API_URL = `${API_BASE_URL}/auth`;

export default function AuthForm({ onLoginSuccess, initialError = '' }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (targetMode) => {
    setMode(targetMode);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const isRegister = mode === 'register';
    if (isRegister && !nama.trim()) {
      setErrorMsg('Nama tidak boleh kosong.');
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg('Email dan password wajib diisi.');
      return;
    }

    const endpoint = isRegister ? `${AUTH_API_URL}/register` : `${AUTH_API_URL}/login`;
    const payload = isRegister
      ? { nama: nama.trim(), email: email.trim(), password }
      : { email: email.trim(), password };

    try {
      setSubmitting(true);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error(
            'Terlalu banyak percobaan (429 Too Many Requests). Silakan tunggu 1 menit lalu coba lagi.',
          );
        }
        const pesan = Array.isArray(data.message)
          ? data.message.join(', ')
          : data.message || 'Permintaan autentikasi gagal.';
        throw new Error(pesan);
      }

      if (isRegister) {
        setSuccessMsg('Registrasi berhasil! Silakan masuk dengan akun yang baru dibuat.');
        setNama('');
        setPassword('');
        setMode('login');
      } else {
        onLoginSuccess(data.accessToken, data.user);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Masuk
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Daftar Akun
          </button>
        </div>

        <h2>{mode === 'login' ? 'Masuk ke Katalog Secondly' : 'Buat Akun Baru'}</h2>
        <p className="auth-subtitle">
          {mode === 'login'
            ? 'Autentikasi JWT diperlukan untuk melihat dan mengelola katalog barang bekas.'
            : 'Password Anda akan di-hash menggunakan bcrypt sebelum disimpan ke PostgreSQL.'}
        </p>

        {errorMsg && <div className="alert-error">{errorMsg}</div>}
        {successMsg && <div className="alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-nama">Nama Lengkap:</label>
              <input
                id="auth-nama"
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Aradea Satria"
                autoComplete="name"
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email:</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@secondly.id"
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password:</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>

          <button type="submit" disabled={submitting}>
            {submitting
              ? 'Memproses...'
              : mode === 'login'
                ? 'Masuk'
                : 'Daftar Sekarang'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="auth-demo-hint">
            Akun demo (hasil seed): <code>demo@secondly.id</code> / <code>rahasia123</code>
          </div>
        )}
      </div>
    </section>
  );
}
