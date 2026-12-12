/** "04-logo_principal.png" → "Logo principal" */
export function titleFromFileName(fileName: string): string {
  const words = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/^\d+[\s._-]+/, "")
    .replace(/[\s._-]+/g, " ")
    .trim();
  if (!words) return fileName;
  return words.charAt(0).toLocaleUpperCase("es") + words.slice(1);
}
