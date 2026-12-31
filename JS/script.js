/* Menu mobile (burger) + curseur point bleu.
   Le burger est un vrai bouton : aria-expanded est synchronisé,
   Échap referme, et le menu se referme après un clic sur un lien. */
const burger = document.getElementById('burger');
const navMenu = document.querySelector('.nav-menu');

if (burger && navMenu) {
  const definirMenu = (ouvert) => {
    burger.classList.toggle('active', ouvert);
    navMenu.classList.toggle('active', ouvert);
    burger.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
    burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
  };

  burger.addEventListener('click', () => {
    definirMenu(!navMenu.classList.contains('active'));
  });

  navMenu.querySelectorAll('a').forEach((lien) => {
    lien.addEventListener('click', () => definirMenu(false));
  });

  document.addEventListener('keydown', (evenement) => {
    if (evenement.key === 'Escape' && navMenu.classList.contains('active')) {
      definirMenu(false);
      burger.focus();
    }
  });
}

/* Curseur point bleu : seulement si les éléments existent sur la page
   (sinon, aucune erreur console au déplacement de la souris). */
const cursor = document.querySelector('.cursor');
const trail = document.querySelector('.cursor-trail');

if (cursor && trail) {
  document.addEventListener('mousemove', (e) => {
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
    trail.style.left = e.clientX - 20 + 'px';
    trail.style.top = e.clientY - 20 + 'px';
  });
}
