/** « le 24 décembre 2026 » si une date de fête est fixée, sinon rien. */
export function texteDate(date: string | null): string {
  return date ? ` le ${new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { dateStyle: 'long' })}` : '';
}
