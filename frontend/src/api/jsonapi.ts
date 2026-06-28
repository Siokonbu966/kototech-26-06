// Thin client over Drupal JSON:API + OAuth2 endpoints.
// All requests go through the Vite dev-server proxy (same-origin localhost:5173).
// Authentication uses OAuth2 Bearer tokens (stored in localStorage by pkce.ts).

import { getStoredToken } from '../auth/pkce';

const JSONAPI = '/jsonapi';

function readHeaders(): Record<string, string> {
  const token = getStoredToken();
  return {
    Accept: 'application/vnd.api+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function writeHeaders(): Record<string, string> {
  const token = getStoredToken();
  return {
    'Content-Type': 'application/vnd.api+json',
    Accept: 'application/vnd.api+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface Tag {
  id: string;
  name: string;
}

export interface Post {
  id: string;
  title: string;
  artist: string;
  url: string;
  comment: string;
  created: string;
  tags: Tag[];
}

export interface PostFilters {
  keyword?: string;
  artist?: string;
  tagId?: string;
}

export interface NewPost {
  title: string;
  artist: string;
  url: string;
  comment: string;
  tagNames: string[];
}

interface JsonApiResource {
  id: string;
  type: string;
  attributes: Record<string, unknown>;
  relationships?: Record<string, { data: Array<{ id: string; type: string }> | { id: string; type: string } | null }>;
}

// ---------------------------------------------------------------------------
// Reads (work for anonymous visitors too)
// ---------------------------------------------------------------------------

export async function getPosts(filters: PostFilters = {}): Promise<Post[]> {
  const params = new URLSearchParams();
  params.set('include', 'field_music_tags');
  params.set('sort', '-created');
  params.set('page[limit]', '50');

  if (filters.keyword) {
    params.set('filter[title][operator]', 'CONTAINS');
    params.set('filter[title][value]', filters.keyword);
  }
  if (filters.artist) {
    params.set('filter[field_artist][operator]', 'CONTAINS');
    params.set('filter[field_artist][value]', filters.artist);
  }
  if (filters.tagId) {
    params.set('filter[field_music_tags.id]', filters.tagId);
  }

  const res = await fetch(`${JSONAPI}/node/music_post?${params.toString()}`, {
    headers: readHeaders(),
  });
  if (!res.ok) throw new Error(`投稿の読み込みに失敗しました (${res.status})`);
  const json = (await res.json()) as { data: JsonApiResource[]; included?: JsonApiResource[] };

  const included: JsonApiResource[] = json.included ?? [];
  const tagById = new Map<string, Tag>(
    included
      .filter((r) => r.type === 'taxonomy_term--music_tags')
      .map((r) => [r.id, { id: r.id, name: r.attributes.name as string }]),
  );

  return json.data.map((node) => {
    const rel = node.relationships?.field_music_tags?.data;
    const refs = Array.isArray(rel) ? rel : rel ? [rel] : [];
    return {
      id: node.id,
      title: node.attributes.title as string,
      artist: node.attributes.field_artist as string,
      url: (node.attributes.field_music_url as { uri?: string } | null)?.uri ?? '',
      comment: (node.attributes.body as { value?: string } | null)?.value ?? '',
      created: node.attributes.created as string,
      tags: refs.map((r) => tagById.get(r.id)).filter((t): t is Tag => Boolean(t)),
    };
  });
}

export async function getTags(): Promise<Tag[]> {
  const res = await fetch(`${JSONAPI}/taxonomy_term/music_tags?sort=name&page[limit]=200`, {
    headers: readHeaders(),
  });
  if (!res.ok) throw new Error(`タグの読み込みに失敗しました (${res.status})`);
  const json = (await res.json()) as { data: JsonApiResource[] };
  return json.data.map((t) => ({ id: t.id, name: t.attributes.name as string }));
}

// ---------------------------------------------------------------------------
// Writes (require a valid Bearer token)
// ---------------------------------------------------------------------------

async function ensureTag(name: string): Promise<string> {
  const trimmed = name.trim();
  const params = new URLSearchParams();
  params.set('filter[name][value]', trimmed);
  const found = await fetch(`${JSONAPI}/taxonomy_term/music_tags?${params.toString()}`, {
    headers: readHeaders(),
  });
  if (found.ok) {
    const json = (await found.json()) as { data: JsonApiResource[] };
    if (json.data?.length) return json.data[0].id;
  }

  const res = await fetch(`${JSONAPI}/taxonomy_term/music_tags`, {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify({
      data: { type: 'taxonomy_term--music_tags', attributes: { name: trimmed } },
    }),
  });
  if (!res.ok) throw new Error(`タグ "${trimmed}" の作成に失敗しました (${res.status})`);
  const json = (await res.json()) as { data: JsonApiResource };
  return json.data.id;
}

export async function createPost(input: NewPost): Promise<string> {
  const tagIds: string[] = [];
  for (const name of input.tagNames) {
    if (name.trim()) tagIds.push(await ensureTag(name));
  }

  const body = {
    data: {
      type: 'node--music_post',
      attributes: {
        title: input.title,
        field_artist: input.artist,
        field_music_url: { uri: input.url },
        body: input.comment ? { value: input.comment, format: 'plain_text' } : null,
      },
      relationships: {
        field_music_tags: {
          data: tagIds.map((id) => ({ type: 'taxonomy_term--music_tags', id })),
        },
      },
    },
  };

  const res = await fetch(`${JSONAPI}/node/music_post`, {
    method: 'POST',
    headers: writeHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`投稿の作成に失敗しました (${res.status}): ${detail}`);
  }
  const json = (await res.json()) as { data: JsonApiResource };
  return json.data.id;
}
