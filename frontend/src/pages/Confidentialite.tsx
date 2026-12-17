import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { legalInfo } from '../legal-info';

export default function Confidentialite() {
  return (
    <PageInfo
      titre="Politique de confidentialité"
      chapo={
        <p className="m-0 text-lg">
          En bref : pas de compte, pas de cookie publicitaire, pas de statistiques de visite, et tout est effacé après la fête.
        </p>
      }
    >
      <Section titre="Responsable du traitement">
        <p className="m-0">
          {legalInfo.publisherName}, éditeur du site {legalInfo.siteName}. Contact :{' '}
          <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>. Voir
          aussi les <Link to="/mentions-legales" className="underline">mentions légales</Link>.
        </p>
      </Section>

      <Section titre="Données de ta famille">
        <p className="m-0">
          Pour organiser le tirage, le serveur enregistre le nom de la famille, l’événement et sa date, puis pour
          chaque membre : son prénom, ses refus, ses centres d’intérêt et son énigme. La solution de l’énigme n’est
          gardée que sous forme d’empreinte chiffrée. Ton lien personnel est mémorisé dans ton navigateur (
          <code>localStorage</code>) pour te reconnaître.
        </p>
        <p className="m-0">
          Tout est <strong>supprimé automatiquement le lendemain de l’événement</strong>.
        </p>
      </Section>

      <Section titre="Contributeurs affichés depuis GitHub">
        <p className="m-0">
          La page <Link to="/a-propos" className="underline">À propos</Link> affiche les contributeurs du projet :
          leurs noms et photos sont chargés depuis l’API publique de GitHub, ce qui transmet ton adresse IP à
          GitHub. La liste est gardée le temps de ta visite (stockage de session) pour ne pas la redemander.
        </p>
      </Section>

      <Section titre="Journaux du serveur">
        <p className="m-0">
          Comme tout serveur web, l’hébergement enregistre des journaux techniques (adresse IP, date et heure, page
          demandée), nécessaires au fonctionnement et à la sécurité du service. Ils ne servent à rien d’autre et
          sont conservés pour une durée limitée.
        </p>
      </Section>

      <Section titre="Hébergement">
        <p className="m-0">
          Les données sont hébergées par {legalInfo.hostName} ({legalInfo.hostAddress}).
        </p>
      </Section>

      <Section titre="Tes droits">
        <p className="m-0">
          Conformément au RGPD, tu disposes d’un droit d’accès, de rectification, d’effacement, d’opposition et de
          limitation du traitement de tes données. Pour les exercer, écris à{' '}
          <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>. En
          cas de désaccord, tu peux adresser une réclamation à la CNIL (
          <a href="https://www.cnil.fr" target="_blank" rel="noreferrer" className="underline">cnil.fr</a>).
        </p>
      </Section>
    </PageInfo>
  );
}
