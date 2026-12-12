/**
 * Типографическая обработка текста для предотвращения висячих предлогов,
 * союзов и одиночных букв на конце строки.
 */

const SHORT_WORDS_RE =
  /(^|[\s\u00A0(«„"])([а-яёА-ЯЁa-zA-Z]{1,2}|для|при|без|про|над|под|или|что|как|the|and|for)\s+/g;

export function formatTypography(text: string): string {
  if (!text) return "";

  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line;

      // Два прохода для подряд идущих коротких слов: "и в доме" -> "и\u00A0в\u00A0доме"
      let out = line.replace(SHORT_WORDS_RE, "$1$2\u00A0");
      out = out.replace(SHORT_WORDS_RE, "$1$2\u00A0");

      // Неразрывный пробел перед тире
      out = out.replace(/\s+([—–-])\s+/g, "\u00A0$1 ");

      // Запрет одиночной буквы / короткого хвоста (<= 3 символов) в самом конце строки
      out = out.replace(/\s+([^\s\u00A0]{1,3})([.!?…,;:»")]*)$/u, "\u00A0$1$2");

      return out;
    })
    .join("\n");
}

export function stripNonBreakingSpaces(text: string): string {
  return text.replace(/\u00A0/g, " ");
}

export function formatListLines(
  text: string,
  listType: "none" | "bullet" | "numbered" = "none"
): string[] {
  const lines = text.split("\n");
  if (listType === "none") {
    return lines.map((line) => formatTypography(line));
  }
  return lines
    .filter((line, idx) => line.trim().length > 0 || idx === 0)
    .map((line) => formatTypography(line.replace(/^\s*(?:[•\-–*]|\d+[.)])\s+/, "")));
}
