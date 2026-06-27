// Client-safe types shared by the feed pipeline (server) and the UI (client).
// No server imports here — both src/lib/teaching/news/feed.ts and the client
// components import these.

export interface FeedArticle {
  id: string;
  title: string;
  source: string;
  level: string;
  minutes: number;
  image: string | null;
  /** Taller tile in the masonry grid (assigned by the UI for rhythm). */
  tall?: boolean;
}

export interface ReadableArticle {
  title: string;
  source: string;
  sourceUrl: string | null;
  level: string;
  minutes: number;
  image: string | null;
  paragraphs: string[];
}
