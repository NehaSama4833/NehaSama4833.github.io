// Nyx reads my newest article by herself. Every night the pipeline fetches my Medium feed,
// and these two lines on her fact sheet are rewritten from it. No training needed: she reads her facts, she doesn't learn them by heart.
export type Article = { title: string; url: string; date: string };
const NEWEST = '- Her newest article is ', LINK = '- Read her newest article: ';

export const newestOf = (articles: Article[] = []): Article | undefined => [...articles].sort((a, b) => b.date.localeCompare(a.date))[0];
export const titleOf = (a: Article): string => a.title.replace(/https?:\/\/\S+/g, '').replace(/"/g, "'").replace(/\s+/g, ' ').trim().slice(0, 140);

/** The sheet with my newest article on it. Without one (Medium didn't answer) she doesn't claim to know. */
export function withNewest(sheet: string, articles?: Article[]): string {
  const a = newestOf(articles), day = a && new Date(a.date).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric' });
  return sheet.split('\n').flatMap((l) => (l.startsWith(NEWEST) ? (a ? [`${NEWEST}"${titleOf(a)}", from ${day}.`] : []) : l.startsWith(LINK) ? (a ? [LINK + a.url] : []) : [l])).join('\n');
}
