import { getEmbed } from '../lib/embed';
import type { Post } from '../api/jsonapi';

export function PostCard({ post }: { post: Post }) {
  const embed = getEmbed(post.url);

  return (
    <article className="card">
      <header className="card__head">
        <h3 className="card__title">{post.title}</h3>
        <p className="card__artist">{post.artist}</p>
      </header>

      {embed.src ? (
        <div className={`player player--${embed.provider}`}>
          <iframe
            src={embed.src}
            title={post.title}
            loading="lazy"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <a className="card__link" href={post.url} target="_blank" rel="noreferrer">
          {post.url || 'リンクなし'}
        </a>
      )}

      {post.comment && <p className="card__comment">{post.comment}</p>}

      {post.tags.length > 0 && (
        <ul className="tags">
          {post.tags.map((tag) => (
            <li key={tag.id} className="tags__item">
              #{tag.name}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
