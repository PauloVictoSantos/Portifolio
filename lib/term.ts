/**
 * Período atual do curso, virando em janeiro e julho no fuso de Manaus.
 * Referência: 2º semestre de 2026 = 5º período. O 10º é o último.
 */
export function termAt(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Manaus",
    year: "numeric",
    month: "numeric",
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Math.min(10, 5 + (get("year") - 2026) * 2 + (get("month") >= 7 ? 0 : -1));
}
