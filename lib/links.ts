// Link parsing only, no server imports, so the browser bundle can use it too.

const INSTAGRAM_LINK = /https?:\/\/(?:www\.)?instagram\.com\/[^\s]+/;
const YOUTUBE_LINK =
  /https?:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^\s]*?&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/;

/**
 * The first Instagram or YouTube link in whatever was pasted or shared, with the
 * text around it dropped. YouTube links are rewritten to the plain watch URL so
 * a playlist or timestamp riding along can't turn one video into a whole list.
 */
export function findVideoLink(text: string): string | null {
  const yt = text.match(YOUTUBE_LINK);
  const ig = text.match(INSTAGRAM_LINK);
  // If a share holds both, take whichever comes first.
  if (yt && (!ig || yt.index! < ig.index!)) return `https://www.youtube.com/watch?v=${yt[1]}`;
  return ig ? ig[0] : null;
}

/**
 * What names a post's cached video: the Instagram shortcode, or "yt-" plus the
 * YouTube id (the prefix keeps the two id spaces apart). Null if it isn't a post URL.
 */
export function shortcode(url: string): string | null {
  const ig = url.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reels?|tv)\/([\w-]+)/);
  if (ig) return ig[1];
  const yt = url.match(YOUTUBE_LINK);
  return yt ? `yt-${yt[1]}` : null;
}

/** YouTube videos aren't played in the app (the recipe links out to them instead). */
export const isYouTube = (url: string) => shortcode(url)?.startsWith("yt-") ?? false;
