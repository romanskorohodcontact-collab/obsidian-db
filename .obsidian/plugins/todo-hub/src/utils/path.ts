export function noteNameFromPath(path: string): string {
  const base = path.split("/").pop() ?? path;
  return base.replace(/\.md$/i, "");
}

export function isMarkdownPath(path: string): boolean {
  return /\.md$/i.test(path);
}
