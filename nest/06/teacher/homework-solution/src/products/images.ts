// Проверка «по-настоящему»: первые байты файла (подпись формата), а не то, что сказал клиент
const SIGNS: [string, number[]][] = [
  [".png", [0x89, 0x50, 0x4e, 0x47]],
  [".jpg", [0xff, 0xd8, 0xff]],
];

export function imageExt(buffer: Buffer): string | null {
  for (const [ext, sign] of SIGNS) if (sign.every((b, i) => buffer[i] === b)) return ext;
  // webp: "RIFF" … "WEBP"
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return ".webp";
  return null;
}
