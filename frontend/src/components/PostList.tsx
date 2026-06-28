import { useEffect, useMemo, useState } from 'react';
import { getPosts, getTags, type Post, type Tag } from '../api/jsonapi';
import { PostCard } from './PostCard';

export function PostList() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter inputs.
  const [keyword, setKeyword] = useState('');
  const [artist, setArtist] = useState('');
  const [tagId, setTagId] = useState('');

  // Debounce the free-text inputs so we don't hit JSON:API on every keystroke.
  const [debounced, setDebounced] = useState({ keyword: '', artist: '' });
  useEffect(() => {
    const t = setTimeout(() => setDebounced({ keyword, artist }), 300);
    return () => clearTimeout(t);
  }, [keyword, artist]);

  const filters = useMemo(
    () => ({ keyword: debounced.keyword, artist: debounced.artist, tagId }),
    [debounced, tagId],
  );

  useEffect(() => {
    getTags().then(setTags).catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPosts(filters)
      .then((data) => {
        if (active) {
          setPosts(data);
          setError(null);
        }
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <section>
      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <input
          className="filters__input"
          type="search"
          placeholder="キーワード（曲名）"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <input
          className="filters__input"
          type="search"
          placeholder="アーティスト"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
        />
        <select className="filters__input" value={tagId} onChange={(e) => setTagId(e.target.value)}>
          <option value="">すべてのタグ</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              #{tag.name}
            </option>
          ))}
        </select>
      </form>

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">読み込み中…</p>
      ) : posts.length === 0 ? (
        <p className="muted">まだ投稿がありません。</p>
      ) : (
        <div className="grid">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </section>
  );
}
