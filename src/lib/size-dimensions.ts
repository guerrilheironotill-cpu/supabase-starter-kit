/**
 * Height/width/length (cm) written in a product size label such as "60 cm x 60 cm x 60 cm" or
 * "G | 27 cm x 62 cm x 62 cm". Same order the catalog uses (altura x largura x comprimento).
 * Returns null unless the label has exactly three numbers (sets, diameters, "Baixa"… have none).
 */
export function sizeDimensions(size: {
  name?: string | null;
  size?: string | null;
}): { height: string; width: string; length: string } | null {
  const raw = String(size.name ?? size.size ?? "");
  const label = raw.includes("|") ? raw.slice(raw.indexOf("|") + 1) : raw;
  const numbers = label.match(/\d+(?:[.,]\d+)?/g);
  if (!numbers || numbers.length !== 3) return null;
  const [height, width, length] = numbers.map((n) => n.replace(",", "."));
  return { height, width, length };
}
