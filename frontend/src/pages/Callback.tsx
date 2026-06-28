import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { exchangeCodeForToken } from '../auth/pkce';
import { useAuth } from '../auth/useAuth';

export function Callback() {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const oauthError = params.get('error');
    const errorDesc = params.get('error_description');

    if (oauthError) {
      setError(`認証エラー: ${errorDesc ?? oauthError}`);
      return;
    }

    if (!code) {
      setError('認証コードが見つかりません。ログインをやり直してください。');
      return;
    }

    exchangeCodeForToken(code)
      .then(() => {
        refresh();
        void navigate('/', { replace: true });
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'ログインに失敗しました');
      });
  }, [navigate, refresh]);

  if (error) {
    return (
      <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--error, #f87171)' }}>{error}</p>
        <button className="btn" onClick={() => void navigate('/')}>
          トップに戻る
        </button>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: '4rem', textAlign: 'center' }}>
      <p>ログイン中...</p>
    </div>
  );
}
