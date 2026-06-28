import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/useAuth';
import { PostList } from './components/PostList';
import { NewPostForm } from './components/NewPostForm';
import { Callback } from './pages/Callback';
import { Login } from './pages/Login';

function Header() {
  const { loggedIn, loading, logout } = useAuth();
  return (
    <header className="topbar">
      <Link to="/" className="topbar__brand">
        🎵 Music Share
      </Link>
      <nav className="topbar__nav">
        <Link to="/">一覧</Link>
        <Link to="/new">投稿する</Link>
        {loading ? null : loggedIn ? (
          <button className="btn btn--ghost" onClick={() => void logout()}>
            ログアウト
          </button>
        ) : (
          <Link to="/login" className="btn btn--ghost">
            ログイン
          </Link>
        )}
      </nav>
    </header>
  );
}

export default function App() {
  const location = useLocation();
  // These pages render full-screen without the app shell
  const fullscreen = location.pathname === '/login' || location.pathname === '/callback';

  if (fullscreen) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/callback" element={<Callback />} />
      </Routes>
    );
  }

  return (
    <div className="app">
      <Header />
      <main className="container">
        <Routes>
          <Route path="/" element={<PostList />} />
          <Route path="/new" element={<NewPostForm />} />
        </Routes>
      </main>
    </div>
  );
}
