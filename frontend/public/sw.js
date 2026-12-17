/* Service worker de Lutin Codé : affiche les notifications web, même site fermé. */
self.addEventListener('push', (evenement) => {
  let contenu = { titre: 'Lutin Codé', texte: 'Du nouveau dans ton Secret Santa !', lien: '/espace' };
  try {
    contenu = { ...contenu, ...evenement.data.json() };
  } catch {
    // notification sans contenu lisible : message par défaut
  }
  evenement.waitUntil(
    self.registration.showNotification(contenu.titre, {
      body: contenu.texte,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'lutin-code',
      data: { lien: contenu.lien },
    }),
  );
});

/* Un clic ouvre directement l'espace de la personne (son lien personnel). */
self.addEventListener('notificationclick', (evenement) => {
  evenement.notification.close();
  const lien = evenement.notification.data?.lien || '/espace';
  evenement.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
      const ouverte = fenetres.find((f) => new URL(f.url).origin === self.location.origin);
      if (ouverte) return ouverte.focus().then(() => ouverte.navigate(lien));
      return self.clients.openWindow(lien);
    }),
  );
});
