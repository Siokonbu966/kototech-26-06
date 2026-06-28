import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

export function Login() {
  const { loggedIn, loading, login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && loggedIn) void navigate('/', { replace: true });
  }, [loggedIn, loading, navigate]);

  if (loading) return null;

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon" aria-hidden="true">🎵</div>

        <h1 className="login-title">Music Share</h1>
        <p className="login-desc">好きな音楽を友達とシェアしよう</p>

        <button className="btn login-cta" onClick={() => void login()}>
          ログイン / 新規登録
        </button>

        <p className="login-note">
          Drupal のアカウントで認証します。<br />
          アカウントをお持ちでない方はログイン画面から作成できます。
        </p>
      </div>
    </div>
  );
}
