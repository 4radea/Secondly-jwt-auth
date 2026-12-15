export default function Header({ user, onLogout }) {
  return (
    <header className="header">
      <h1>SECONDLY</h1>
      <p>Marketplace Barang Bekas Berkualitas</p>

      {user && (
        <div className="header-user">
          <span className="header-user-info">
            Masuk sebagai <strong>{user.nama}</strong> ({user.email})
          </span>
          <button type="button" className="btn-logout" onClick={onLogout}>
            Keluar
          </button>
        </div>
      )}
    </header>
  );
}
