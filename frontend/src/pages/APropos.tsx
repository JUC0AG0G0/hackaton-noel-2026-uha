import { Link } from 'react-router-dom';
import PageInfo, { Section } from '../components/PageInfo';
import SiteInfo from '../components/SiteInfo';

export default function APropos() {
  return (
    <PageInfo
      titre="À propos"
      chapo={
        <p className="m-0 text-lg">
          Projet réalisé pendant le <strong>hackathon de Noël 2026</strong> de l'Université de Haute-Alsace (UHA).
        </p>
      }
    >
      <Section titre="Le projet">
        <p className="m-0">
          <strong>Super Secret Santa</strong> organise un Secret Santa où chaque père Noël écrit une énigme : il ne
          découvre à qui il offre que lorsque son destinataire l’a résolue. Crée ta famille depuis l’
          <Link to="/" className="underline">accueil</Link>.
        </p>
      </Section>

      <Section titre="Comment c’est fabriqué">
        <p className="m-0">
          Le site est construit avec React, une API NestJS et une base PostgreSQL. Le code est ouvert : tu peux le
          lire, et voir qui y a participé, juste en dessous.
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
