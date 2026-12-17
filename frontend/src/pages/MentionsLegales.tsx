import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { adresseDuSite, legalInfo } from '../legal-info';

export default function MentionsLegales() {
  return (
    <PageInfo titre="Mentions légales">
      <Section titre="Éditeur du site">
        <p className="m-0">
          Le site {legalInfo.siteName} ({adresseDuSite()}) est édité par {legalInfo.publisherName}, à titre non professionnel,
          dans le cadre du {legalInfo.contexte}.
        </p>
        <p className="m-0">
          Directeur de la publication : {legalInfo.publisherName}. Contact :{' '}
          <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>
        </p>
        <p className="m-0">
          Pour en savoir plus sur le projet et l’équipe : <Link to="/a-propos" className="underline">À propos</Link>.
        </p>
      </Section>

      <Section titre="Hébergeur">
        <p className="m-0">
          Le site est hébergé par {legalInfo.hostName}, {legalInfo.hostAddress}.
        </p>
      </Section>

      <Section titre="Propriété intellectuelle">
        <p className="m-0">
          Les textes, modèles d’énigmes et éléments graphiques du site ont été créés par l’équipe pour ce projet. Les énigmes
          rédigées par les membres restent les leurs et sont effacées avec leur groupe. Le code source est publié sur{' '}
          <a href={`https://github.com/${legalInfo.repo}`} target="_blank" rel="noreferrer" className="underline">
            GitHub
          </a>
          . « Escape Santa corp » est l’entreprise fictive du sujet du hackathon ; « Lutin Codé » est le nom de notre projet.
        </p>
      </Section>

      <Section titre="Responsabilité">
        <p className="m-0">
          Ce site a été réalisé en une journée pendant un hackathon : il peut contenir des erreurs ou être indisponible à tout
          moment. L’éditeur ne peut être tenu responsable du contenu des énigmes écrites par les membres, ni des cadeaux offerts
          (ou oubliés) grâce au tirage.
        </p>
      </Section>

      <Section titre="Données personnelles">
        <p className="m-0">
          Tout est expliqué dans la <Link to="/confidentialite" className="underline">politique de
          confidentialité</Link>.
        </p>
      </Section>
    </PageInfo>
  );
}
