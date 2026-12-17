import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import { legalInfo } from '../legal-info';

export default function MentionsLegales() {
  return (
    <PageInfo titre="Mentions légales">
      <Section titre="Éditeur du site">
        <p className="m-0">
          Le site {legalInfo.siteName} ({legalInfo.siteUrl}) est édité par {legalInfo.publisherName}, à titre non
          professionnel, dans le cadre du hackathon de Noël 2026.
        </p>
        <p className="m-0">
          Contact : <a href={`mailto:${legalInfo.publisherEmail}`} className="underline">{legalInfo.publisherEmail}</a>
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
          Les textes, images et logos du site appartiennent à leurs auteurs. Tu ne peux pas les reproduire sans
          leur accord, sauf mention contraire. Le code source est publié sur{' '}
          <a href={`https://github.com/${legalInfo.repo}`} target="_blank" rel="noreferrer" className="underline">
            GitHub
          </a>
          .
        </p>
      </Section>

      <Section titre="Responsabilité">
        <p className="m-0">
          Ce site a été réalisé pendant un événement : il peut contenir des erreurs ou être indisponible à tout
          moment. L’éditeur ne peut être tenu responsable de l’usage des informations qu’il contient.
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
