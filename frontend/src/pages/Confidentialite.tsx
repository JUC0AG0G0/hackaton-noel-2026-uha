import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { legalInfo } from '../legal-info';

const DONNEES = [
  ['Le groupe', 'son nom, l’événement et l’heure d’ouverture des cadeaux', 'organiser la fête et savoir quand tout effacer'],
  ['Chaque membre', 'son prénom, à qui il refuse d’offrir, ses envies de cadeaux', 'faire le tirage et guider son père Noël'],
  ['Son énigme', 'le scénario, la question, les propositions et l’indice ; la solution seulement en empreinte chiffrée', 'la proposer à son destinataire sans pouvoir être lue'],
  ['Le jeu', 'le résultat du tirage, le nombre d’essais, si l’énigme est résolue', 'révéler le destinataire au bon moment'],
  ['Son lien personnel', 'une empreinte du lien, et une copie chiffrée', 'le reconnaître sans mot de passe, et lui renvoyer son lien dans les e-mails et notifications'],
  ['Son e-mail (facultatif)', 'l’adresse qu’il a donnée dans son espace', 'le prévenir du tirage, de la résolution de son énigme et des relances'],
  ['Son cadeau dématérialisé (facultatif)', 'le lien, l’image ou la vidéo offerts et le petit mot, stockés sur notre serveur', 'les remettre au destinataire au moment du déballage'],
  ['Ses appareils (facultatif)', 'l’adresse technique d’abonnement aux notifications de chaque appareil autorisé', 'lui envoyer les notifications web'],
] as const;

export default function Confidentialite() {
  return (
    <PageInfo
      titre="Politique de confidentialité"
      chapo={
        <p className="m-0 text-lg">
          En bref : un prénom suffit, pas de compte, pas d’e-mail, pas de publicité ni de statistiques de visite, et tout est effacé
          le lendemain de la fête.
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

      <Section titre="Données de ton groupe">
        <p className="m-0">Le serveur n’enregistre que ce qu’il faut pour organiser le Secret Santa :</p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="border-b-2 border-[var(--houx)] p-2">Quoi</th>
                <th scope="col" className="border-b-2 border-[var(--houx)] p-2">Ce qui est gardé</th>
                <th scope="col" className="border-b-2 border-[var(--houx)] p-2">Pourquoi</th>
              </tr>
            </thead>
            <tbody>
              {DONNEES.map(([quoi, garde, pourquoi]) => (
                <tr key={quoi}>
                  <th scope="row" className="border-b border-slate-200 p-2">{quoi}</th>
                  <td className="border-b border-slate-200 p-2">{garde}</td>
                  <td className="border-b border-slate-200 p-2">{pourquoi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0">
          Base légale : l’exécution du service que tu demandes en rejoignant le groupe. Évite d’écrire dans ton énigme ou ton
          prénom des informations sensibles sur toi ou sur d’autres.
        </p>
      </Section>

      <Section titre="Qui voit quoi">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>Les membres de ton groupe voient ton prénom.</li>
          <li>L’organisateur du groupe voit qui a préparé son énigme et qui a découvert son destinataire, mais pas qui offre à qui.</li>
          <li>Ton destinataire voit ton énigme, jamais ton nom. Tu ne vois son prénom et ses envies qu’après qu’il a résolu ton énigme.</li>
          <li>L’équipe d’administration du site voit la liste des groupes et de leurs membres, sans les énigmes ni le tirage.</li>
        </ul>
      </Section>

      <Section titre="Combien de temps">
        <p className="m-0">
          Tout est <strong>supprimé automatiquement une semaine après l’ouverture des cadeaux</strong> (le 25 décembre, ou
          l’heure choisie par l’organisateur), cadeaux dématérialisés compris. L’administration peut aussi supprimer un groupe à tout moment, sur demande. Si la fête est
          reconduite l’année suivante, un nouveau groupe est créé
          avec les mêmes prénoms, envies et refus, et les énigmes repartent de zéro.
        </p>
      </Section>

      <Section titre="Ce qui reste dans ton navigateur">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>
            Tes liens personnels (un par groupe rejoint), avec le nom du groupe et ton prénom, dans le stockage local
            (<code>localStorage</code>), pour te reconnaître à ta prochaine visite et passer d’un groupe à l’autre. Le bouton
            « Quitter mon espace » efface celui du groupe ouvert.
          </li>
          <li>Le jeton de l’équipe d’administration, le temps de la session, pour elle seule.</li>
          <li>Aucun cookie : ces stockages sont strictement nécessaires au service et ne demandent pas de consentement.</li>
        </ul>
      </Section>

      <Section titre="E-mails, notifications et Slack">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>
            <strong>E-mails</strong> : seulement si tu donnes ton adresse dans ton espace. Ils sont envoyés par notre prestataire
            d’envoi et contiennent ton lien personnel. Efface ton adresse dans « Me prévenir » pour ne plus en recevoir.
          </li>
          <li>
            <strong>Notifications web</strong> : seulement si tu les actives sur un appareil. Elles transitent, chiffrées, par le
            service de notification de ton navigateur (Google, Mozilla, Apple ou Microsoft). « Couper les notifications ici » ou
            les réglages du navigateur les arrêtent.
          </li>
          <li>
            <strong>Slack</strong> : si l’organisateur branche le canal de son groupe, les arrivées (prénoms), le tirage et
            l’avancement y sont annoncés. Jamais de lien personnel, d’énigme ni de « qui offre à qui ».
          </li>
        </ul>
      </Section>

      <Section titre="Contributeurs affichés depuis GitHub">
        <p className="m-0">
          La page <Link to="/a-propos" className="underline">À propos</Link> affiche les contributeurs du projet :
          leurs noms et photos sont chargés depuis l’API publique de GitHub, ce qui transmet ton adresse IP à
          GitHub. La liste est gardée le temps de ta visite (stockage de session) pour ne pas la redemander.
        </p>
      </Section>

      <Section titre="Journaux et hébergement">
        <p className="m-0">
          Comme tout serveur web, l’hébergement enregistre des journaux techniques (adresse IP, date et heure, page demandée),
          nécessaires au fonctionnement et à la sécurité du service, conservés pour une durée limitée. Les données sont hébergées
          par {legalInfo.hostName} ({legalInfo.hostAddress}), sans transfert hors de l’Union européenne.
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
