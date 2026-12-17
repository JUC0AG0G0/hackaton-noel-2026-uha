import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import SiteInfo from '../components/SiteInfo';
import { legalInfo } from '../legal-info';
import { MODELES, TYPES } from '../modeles-enigmes';

const ETAPES = [
  ['🎄', 'Un groupe, une fête', 'Famille, amis, collègues ou classe : l’organisateur crée le groupe et partage un lien commun, chacun s’inscrit avec son prénom.'],
  ['🙅', 'Des refus respectés', 'Chacun peut dire à qui il ne veut pas offrir. Le tirage les respecte toujours, et prévient si quelqu’un risque d’être oublié.'],
  ['🧩', 'Une énigme par père Noël', 'Chaque membre écrit l’énigme que devra résoudre la personne à qui il offrira son cadeau, au moment de le déballer.'],
  ['🎲', 'Le tirage', 'Chacun devient le père Noël d’une seule personne. Personne ne sait encore qui il gâte.'],
  ['🔓', 'Le déballage', 'Au tirage, tu découvres à qui tu offres. À l’ouverture, ton cadeau reste ficelé tant que tu n’as pas résolu l’énigme de ton père Noël.'],
  ['🧹', 'Le grand ménage', 'Une semaine après l’ouverture des cadeaux, le groupe et toutes ses données disparaissent.'],
] as const;

export default function APropos() {
  return (
    <PageInfo
      titre="À propos"
      chapo={
        <p className="m-0 text-lg">
          <strong>Lutin Codé</strong>, c’est le Secret Santa des familles, bandes d’amis, équipes et classes trop nombreuses… et fans d’escape game : ton cadeau
          reste ficelé tant que tu n’as pas <strong>résolu l’énigme de ton père Noël</strong>.
        </p>
      }
    >
      <Section titre="Le projet">
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {ETAPES.map(([icone, titre, texte]) => (
            <li key={titre} className="flex gap-3">
              <span className="text-2xl" aria-hidden="true">{icone}</span>
              <span>
                <strong className="block">{titre}</strong>
                {texte}
              </span>
            </li>
          ))}
        </ol>
        <p className="m-0">
          Envie d’essayer ? Crée ton groupe depuis l’<Link to="/" className="underline">accueil</Link>.
        </p>
      </Section>

      <Section titre="Sept façons de faire chauffer les méninges">
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {TYPES.map((type) => (
            <li key={type}>
              <strong>{MODELES[type].nom}</strong> : {MODELES[type].description}
            </li>
          ))}
        </ul>
        <p className="m-0 text-sm">Chaque forme a plusieurs modèles originaux, à personnaliser, avec un aperçu en direct. Un indice apparaît après trois essais ratés.</p>
      </Section>

      <Section titre="Pas de triche possible">
        <ul className="m-0 flex flex-col gap-2 pl-5">
          <li>La solution de ton énigme n’est jamais envoyée à ton navigateur : le serveur n’en garde qu’une empreinte chiffrée et vérifie lui-même les réponses.</li>
          <li>Ton cadeau ne s’ouvre qu’après la bonne réponse, vérifiée par le serveur, et le nom de ton père Noël ne t’est jamais montré.</li>
          <li>Même l’équipe d’administration ne voit ni les énigmes, ni qui offre à qui.</li>
        </ul>
      </Section>

      <Section titre="Qui sommes-nous ?">
        <p className="m-0">
          Lutin Codé a été imaginé et développé en une journée pendant le {legalInfo.contexte}, sur le sujet « Super Secret Santa » proposé par
          la fictive « Escape Santa corp ». C’est un projet étudiant, sans but commercial.
        </p>
      </Section>

      <Section titre="Comment c’est fabriqué">
        <p className="m-0">
          Une interface React et Tailwind, une API NestJS et une base PostgreSQL, le tout dans des conteneurs Docker et déployé
          automatiquement à chaque mise à jour. Le code est ouvert : tu peux le lire, et voir qui y a participé, juste en dessous.
        </p>
        <SiteInfo />
      </Section>

      <Section titre="Informations légales">
        <p className="m-0">
          Retrouve l’éditeur et l’hébergeur dans les <Link to="/mentions-legales" className="underline">mentions
          légales</Link>, et ce que le site fait (ou ne fait pas) de tes données dans la{' '}
          <Link to="/confidentialite" className="underline">politique de confidentialité</Link>.
        </p>
      </Section>
    </PageInfo>
  );
}
