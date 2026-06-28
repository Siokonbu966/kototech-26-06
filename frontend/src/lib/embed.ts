// Turn a Spotify/YouTube watch URL into an embeddable player URL.
// This is the front-end replacement for what would have been a Drupal field
// formatter in the monolithic design.

export type EmbedProvider = 'spotify' | 'youtube';

export interface EmbedInfo {
  provider: EmbedProvider | null;
  src: string | null;
}

const SPOTIFY_TYPES = ['track', 'album', 'playlist', 'artist', 'episode', 'show'];

export function getEmbed(rawUrl: string): EmbedInfo {
  const none: EmbedInfo = { provider: null, src: null };
  if (!rawUrl) return none;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return none;
  }

  const host = url.hostname.replace(/^www\./, '');

  // Spotify: open.spotify.com/<type>/<id> (optionally with an /intl-xx/ prefix)
  if (host === 'open.spotify.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    const typeIndex = parts.findIndex((p) => SPOTIFY_TYPES.includes(p));
    if (typeIndex !== -1 && parts[typeIndex + 1]) {
      const id = parts[typeIndex + 1].split('?')[0];
      return {
        provider: 'spotify',
        src: `https://open.spotify.com/embed/${parts[typeIndex]}/${id}`,
      };
    }
    return { provider: 'spotify', src: null };
  }

  // YouTube: youtube.com/watch?v=<id> or youtu.be/<id>
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const id = url.searchParams.get('v');
    if (id) return { provider: 'youtube', src: `https://www.youtube.com/embed/${id}` };
  }
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    if (id) return { provider: 'youtube', src: `https://www.youtube.com/embed/${id}` };
  }

  return none;
}
