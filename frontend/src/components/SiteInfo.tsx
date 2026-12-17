import { legalInfo } from '../legal-info';

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Paris',
});

// Date de dernière mise en ligne et lien du dépôt
export default function SiteInfo() {
  return (
    <section>
      <p>Dernière mise en ligne : {dateFormat.format(new Date(__BUILD_DATE__))}</p>
      <p>
        <a href={`https://github.com/${legalInfo.repo}`} target="_blank" rel="noreferrer">
          Code source sur GitHub
        </a>
      </p>
    </section>
  );
}
