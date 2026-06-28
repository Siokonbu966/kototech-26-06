import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createPost, getTags, type Tag } from '../api/jsonapi';
import { getEmbed } from '../lib/embed';
import { useAuth } from '../auth/useAuth';

export function NewPostForm() {
  const { loggedIn, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [url, setUrl] = useState('');
  const [comment, setComment] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [existingTags, setExistingTags] = useState<Tag[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getTags().then(setExistingTags).catch(() => undefined);
  }, []);

  if (authLoading) return <p className="muted">読み込み中…</p>;

  if (!loggedIn) {
    return (
      <div className="notice">
        <p>投稿するにはログインが必要です。</p>
        <Link to="/login" className="btn">ログイン / 新規登録</Link>
      </div>
    );
  }

  const preview = getEmbed(url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const tagNames = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      await createPost({ title, artist, url, comment, tagNames });
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <h2>新しい音楽を共有</h2>

      <label className="form__row">
        <span>曲名 *</span>
        <input required value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>

      <label className="form__row">
        <span>アーティスト *</span>
        <input required value={artist} onChange={(e) => setArtist(e.target.value)} />
      </label>

      <label className="form__row">
        <span>URL（Spotify / YouTube）*</span>
        <input
          required
          type="url"
          placeholder="https://open.spotify.com/track/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </label>
      {url && (
        <p className={preview.src ? 'hint hint--ok' : 'hint hint--warn'}>
          {preview.src
            ? `${preview.provider} のプレイヤーとして埋め込めます`
            : 'Spotify / YouTube の URL を認識できませんでした（リンクとして保存されます）'}
        </p>
      )}

      <label className="form__row">
        <span>ひとことコメント</span>
        <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>

      <label className="form__row">
        <span>タグ（カンマ区切り）</span>
        <input
          list="existing-tags"
          placeholder="例: J-POP, 作業用, 夏"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
        />
        <datalist id="existing-tags">
          {existingTags.map((tag) => (
            <option key={tag.id} value={tag.name} />
          ))}
        </datalist>
      </label>

      {error && <p className="error">{error}</p>}

      <button className="btn" type="submit" disabled={submitting}>
        {submitting ? '投稿中…' : '共有する'}
      </button>
    </form>
  );
}
