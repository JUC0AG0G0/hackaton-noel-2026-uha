import * as THREE from 'three';
import type { Paquet, Tour } from './tour';

/** Couleurs des paquets, dans l'ordre de la pile (charte « pull moche »). */
const COULEURS = [0xc8102e, 0x0b5a34, 0xf5c518, 0xfff6e5, 0x2f8f4e, 0xff6b81];
const HAUTEUR_PAQUET = 0.6;

export type SceneTour = { dessiner: (tour: Tour) => void; liberer: () => void };

function paquet3d(p: Paquet, rang: number): THREE.Group {
  const groupe = new THREE.Group();
  const couleur = COULEURS[rang % COULEURS.length];
  const boite = new THREE.Mesh(new THREE.BoxGeometry(p.largeur, HAUTEUR_PAQUET, p.profondeur), new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.6 }));
  // Ruban en croix, d'une autre couleur que le papier
  const ruban = new THREE.MeshStandardMaterial({ color: couleur === 0xf5c518 ? 0xc8102e : 0xf5c518, roughness: 0.3 });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(p.largeur + 0.02, HAUTEUR_PAQUET + 0.02, Math.min(0.25, p.profondeur)), ruban);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(Math.min(0.25, p.largeur), HAUTEUR_PAQUET + 0.02, p.profondeur + 0.02), ruban);
  groupe.add(boite, r1, r2);
  groupe.position.set(p.x, rang * HAUTEUR_PAQUET, p.z);
  return groupe;
}

/** Crée la scène dans le canevas : caméra isométrique qui monte avec la pile. */
export function creerScene(canevas: HTMLCanvasElement): SceneTour {
  const rendu = new THREE.WebGLRenderer({ canvas: canevas, antialias: true, alpha: true });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const soleil = new THREE.DirectionalLight(0xffffff, 1.4);
  soleil.position.set(5, 10, 7);
  scene.add(soleil);
  const pile = new THREE.Group();
  scene.add(pile);
  let mobile: THREE.Group | null = null;
  let dejaDessines = 0;
  let hauteurCamera = 0;

  const redimensionner = () => {
    const { clientWidth: l, clientHeight: h } = canevas;
    rendu.setSize(l, h, false);
    const ratio = l / Math.max(h, 1);
    camera.left = -6 * ratio;
    camera.right = 6 * ratio;
    camera.updateProjectionMatrix();
  };
  redimensionner();

  return {
    dessiner(tour) {
      // On n'ajoute que les nouveaux paquets posés
      for (; dejaDessines < tour.pile.length; dejaDessines++) pile.add(paquet3d(tour.pile[dejaDessines], dejaDessines));
      if (mobile) scene.remove(mobile);
      mobile = tour.fini ? null : paquet3d(tour.mobile, tour.pile.length);
      if (mobile) scene.add(mobile);
      hauteurCamera += (tour.pile.length * HAUTEUR_PAQUET - hauteurCamera) * 0.08;
      camera.position.set(8, 8 + hauteurCamera, 8);
      camera.lookAt(0, hauteurCamera - 1, 0);
      redimensionner();
      rendu.render(scene, camera);
    },
    liberer() {
      rendu.dispose();
    },
  };
}
