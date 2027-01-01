// Modernisation du portfolio : titre animé, carrousel de l'écran de PC,
// inclinaison 3D (desktop uniquement) et révélations au scroll.
// Respecte prefers-reduced-motion : pas d'animations automatiques dans ce cas.

document.addEventListener("DOMContentLoaded", () => {
  const mouvementReduit = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ===== Titre animé : les mots défilent en fondu ===== */
  const motElement = document.querySelector(".hero-mot");

  if (motElement && !mouvementReduit) {
    const mots = ["Full-Stack", "Laravel", "Symfony", "sur mesure"];
    let indexMot = 0;

    setInterval(() => {
      motElement.classList.add("mot-sort");
      setTimeout(() => {
        indexMot = (indexMot + 1) % mots.length;
        motElement.textContent = mots[indexMot];
        motElement.classList.remove("mot-sort");
      }, 350);
    }, 2600);
  }

  /* ===== Carrousel de l'écran de PC ===== */
  const slides = document.querySelectorAll(".ecran-slide");
  const points = document.querySelectorAll(".ecran-nav-point");
  const zoneEcran = document.querySelector(".hero-ecran-zone");
  let indexSlide = 0;
  let minuteurCarrousel = null;

  const videosSlides = document.querySelectorAll(".ecran-video");
  let survolOuFocus = false;

  const slideVideoActive = () =>
    slides[indexSlide] && slides[indexSlide].querySelector(".ecran-video");
  // Certains navigateurs n'appliquent l'autoplay muet que si muted est
  // aussi posé en JS avant play() : on le force ici.
  videosSlides.forEach((video) => {
    video.muted = true;
    video.playsInline = true;
    // Si la vidéo n'était pas encore prête au premier play(), on réessaie
    // dès qu'elle peut démarrer, sinon le poster reste affiché.
  });
  const gererVideo = () => {
    videosSlides.forEach((video) => {
      const active = slides[indexSlide] && slides[indexSlide].contains(video);
      if (active && !mouvementReduit && !document.hidden) {
        video.muted = true;
        const lecture = video.play();
        if (lecture) lecture.catch(() => {});
      } else {
        video.pause();
      }
    });
  };

  videosSlides.forEach((video) => {
    video.addEventListener("canplay", () => gererVideo());
  });

  const afficherSlide = (index) => {
    // En boucle : après la dernière slide, on recommence au début.
    indexSlide = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("slide-active", i === indexSlide);
      slide.setAttribute("aria-hidden", i === indexSlide ? "false" : "true");
    });
    points.forEach((point, i) => {
      point.classList.toggle("point-actif", i === indexSlide);
      point.setAttribute("aria-current", i === indexSlide ? "true" : "false");
    });
    // La vidéo de la slide affichée repart du début à chaque passage.
    const video = slideVideoActive();
    if (video && video.readyState > 0) {
      try { video.currentTime = 0; } catch (e) { /* pas encore prête */ }
    }
    gererVideo();
  };

  /* Rotation toutes les 3 secondes, vidéo CaptainHook comprise :
     les 3 secondes prennent le dessus, la slide change même si la
     vidéo n'est pas terminée. Pause au survol, au focus et pendant
     la présentation agrandie, reprise ensuite avec un délai complet. */
  const DELAI_CARROUSEL = 3000;
  const carrouselEnPause = () =>
    mouvementReduit ||
    slides.length < 2 ||
    survolOuFocus ||
    document.hidden ||
    document.body.classList.contains("presentation-captainhook-active");

  const arreterCarrousel = () => {
    clearTimeout(minuteurCarrousel);
    minuteurCarrousel = null;
  };

  const demarrerCarrousel = () => {
    arreterCarrousel();
    if (carrouselEnPause()) return;
    minuteurCarrousel = setTimeout(() => {
      minuteurCarrousel = null;
      if (carrouselEnPause()) return;
      afficherSlide(indexSlide + 1);
      demarrerCarrousel();
    }, DELAI_CARROUSEL);
  };

  if (mouvementReduit) {
    videosSlides.forEach((video) => {
      video.removeAttribute("autoplay");
      video.pause();
    });
  }

  if (slides.length > 0) {
    afficherSlide(0);
    demarrerCarrousel();

    // Survol souris : zoom centré hors header, fond flouté (voir CSS),
    // défilement automatique en pause mais vidéo en lecture.
    // Pas de zoom au tactile : pointeur fin uniquement.
    const voile = document.createElement("div");
    voile.className = "carrousel-voile";
    voile.setAttribute("aria-hidden", "true");
    document.body.appendChild(voile);
    const sourisFine = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
    if (zoneEcran) {
      let zoomRects = null;
      const desactiverZoom = () => {
        zoomRects = null;
        document.body.classList.remove("carrousel-zoom-actif");
      };
      zoneEcran.addEventListener("mouseenter", () => {
        survolOuFocus = true;
        arreterCarrousel();
        if (sourisFine.matches && !document.body.classList.contains("presentation-captainhook-active")) {
          const cadre = zoneEcran.getBoundingClientRect();
          const largeurMax = Math.min(1100, window.innerWidth - 80);
          const hauteurMax = window.innerHeight - 120 - 80;
          const echelle = Math.max(1, Math.min(largeurMax / cadre.width, hauteurMax / cadre.height));
          const centreEcranX = window.innerWidth / 2;
          const centreEcranY = 120 + (window.innerHeight - 120) / 2;
          const decalageX = centreEcranX - (cadre.left + cadre.width / 2);
          const decalageY = centreEcranY - (cadre.top + cadre.height / 2);
          zoneEcran.style.setProperty("--carrousel-zoom-echelle", echelle);
          zoneEcran.style.setProperty("--carrousel-zoom-x", decalageX.toFixed(2) + "px");
          zoneEcran.style.setProperty("--carrousel-zoom-y", decalageY.toFixed(2) + "px");
          // Anti-clignotement : le zoom déplace l'élément sous le curseur,
          // mouseleave ne doit pas couper. On garde le zoom tant que le
          // pointeur reste dans l'union zone d'origine + zone zoomée.
          zoomRects = [
            { left: cadre.left, right: cadre.right, top: cadre.top, bottom: cadre.bottom },
            {
              left: centreEcranX - (cadre.width * echelle) / 2,
              right: centreEcranX + (cadre.width * echelle) / 2,
              top: centreEcranY - (cadre.height * echelle) / 2,
              bottom: centreEcranY + (cadre.height * echelle) / 2,
            },
          ];
          document.body.classList.add("carrousel-zoom-actif");
          const ecranZoom = zoneEcran.querySelector(".ecran-pc");
          if (ecranZoom) ecranZoom.style.transform = "";
        }
        gererVideo();
      });
      document.addEventListener("mousemove", (e) => {
        if (!zoomRects) return;
        const marge = 24;
        const dedans = zoomRects.some((r) =>
          e.clientX >= r.left - marge && e.clientX <= r.right + marge &&
          e.clientY >= r.top - marge && e.clientY <= r.bottom + marge);
        if (!dedans) {
          survolOuFocus = false;
          desactiverZoom();
          demarrerCarrousel();
          gererVideo();
        }
      });
      zoneEcran.addEventListener("mouseleave", () => {
        if (zoomRects) return; // géré par le suivi pointeur ci-dessus
        survolOuFocus = false;
        desactiverZoom();
        demarrerCarrousel();
        gererVideo();
      });
      zoneEcran.addEventListener("focusin", () => {
        survolOuFocus = true;
        arreterCarrousel();
        gererVideo();
      });
      zoneEcran.addEventListener("focusout", (e) => {
        // Le focus reste dans le carrousel (points, boutons) : pause gardée.
        if (e.relatedTarget && zoneEcran.contains(e.relatedTarget)) return;
        survolOuFocus = false;
        demarrerCarrousel();
        gererVideo();
      });
    }

    points.forEach((point, i) => {
      point.addEventListener("click", () => {
        afficherSlide(i);
        // Relance le minuteur pour garder un rythme propre après un clic
        arreterCarrousel();
        demarrerCarrousel();
      });
    });

    // Pause quand l'onglet est masqué, reprise au retour
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        arreterCarrousel();
      } else {
        demarrerCarrousel();
      }
      gererVideo();
    });

    // Pause pendant la présentation agrandie, reprise à sa fermeture
    // (sauf si le survol ou le focus gardent la pause).
    if ("MutationObserver" in window) {
      new MutationObserver(() => {
        if (document.body.classList.contains("presentation-captainhook-active")) {
          arreterCarrousel();
        } else {
          demarrerCarrousel();
        }
        gererVideo();
      }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }
  }

  /* ===== Inclinaison 3D de l'écran : desktop + souris uniquement ===== */
  const ecran = document.querySelector(".ecran-pc");
  const pointeurFin = window.matchMedia("(pointer: fine)").matches;
  const grandEcran = window.matchMedia("(min-width: 1024px)");

  if (ecran && zoneEcran && pointeurFin && !mouvementReduit) {
    zoneEcran.addEventListener("mousemove", (evenement) => {
      if (!grandEcran.matches || document.body.classList.contains("carrousel-zoom-actif")) return;
      const rect = zoneEcran.getBoundingClientRect();
      const x = (evenement.clientX - rect.left) / rect.width - 0.5;
      const y = (evenement.clientY - rect.top) / rect.height - 0.5;
      ecran.style.transform =
        "rotateY(" + (x * 10).toFixed(2) + "deg) rotateX(" + (-y * 8).toFixed(2) + "deg)";
    });

    zoneEcran.addEventListener("mouseleave", () => {
      ecran.style.transform = "";
    });
  }

  /* ===== Révélations au scroll : fondu + montée ===== */
  const elementsAReveler = document.querySelectorAll(
    ".about-container, .skills-container, .projects-section, " +
      ".gallery-section, .contact-section, .barre, .project-card, .photo-cv"
  );

  if (mouvementReduit || !("IntersectionObserver" in window)) {
    return; // Le contenu reste visible, sans animation
  }

  elementsAReveler.forEach((element) => element.classList.add("reveal"));

  const observateur = new IntersectionObserver(
    (entrees) => {
      entrees.forEach((entree) => {
        if (entree.isIntersecting) {
          entree.target.classList.add("reveal-visible");
          observateur.unobserve(entree.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  elementsAReveler.forEach((element) => observateur.observe(element));
});

/* ===== GALERIE : TOURNIQUET 3D ===== */
document.addEventListener("DOMContentLoaded", () => {
  const scene = document.getElementById("tourniquet-scene");
  const anneau = document.getElementById("tourniquet");
  if (!scene || !anneau) return;

  const mouvementReduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DELAI_ROTATION = 3000; /* une carte toutes les 3 secondes */
  let angle = 0;
  let cible = null;
  let survol = false;
  let focus = false;
  let glissement = null;
  let dernierTemps = null;
  let tempsDepuisRotation = 0;

  const appliquer = () => {
    anneau.style.transform = "rotateY(" + angle.toFixed(2) + "deg)";
  };
  appliquer();

  const pas = (sens) => {
    const pasAngle = 360 / anneau.children.length;
    const baseAngle = cible !== null ? cible : Math.round(angle / pasAngle) * pasAngle;
    cible = baseAngle + sens * pasAngle;
    tempsDepuisRotation = 0;
  };

  const boucle = (temps) => {
    if (dernierTemps === null) dernierTemps = temps;
    const delta = Math.min(temps - dernierTemps, 50);
    dernierTemps = temps;
    if (cible !== null) {
      const ecart = cible - angle;
      angle += ecart * Math.min(1, delta / 220);
      if (Math.abs(ecart) < 0.05) { angle = cible; cible = null; }
      appliquer();
    } else if (!survol && !focus && !glissement && !mouvementReduit && !document.hidden) {
      tempsDepuisRotation += delta;
      if (tempsDepuisRotation >= DELAI_ROTATION) pas(-1);
    }
    requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);

  /* Pause au survol et au focus, reprise avec un delai complet de 3 s. */
  const zoneGalerie = document.getElementById("galerie") || scene;
  zoneGalerie.addEventListener("mouseenter", () => { survol = true; });
  zoneGalerie.addEventListener("mouseleave", () => {
    survol = false;
    tempsDepuisRotation = 0;
  });
  zoneGalerie.addEventListener("focusin", () => { focus = true; });
  zoneGalerie.addEventListener("focusout", (e) => {
    if (zoneGalerie.contains(e.relatedTarget)) return;
    focus = false;
    tempsDepuisRotation = 0;
  });

  scene.addEventListener("pointerdown", (e) => {
    glissement = { x: e.clientX, angleDepart: angle };
    cible = null;
    tempsDepuisRotation = 0;
    scene.setPointerCapture(e.pointerId);
  });
  scene.addEventListener("pointermove", (e) => {
    if (!glissement) return;
    angle = glissement.angleDepart + (e.clientX - glissement.x) * 0.35;
    appliquer();
  });
  const finGlissement = () => {
    if (!glissement) return;
    glissement = null;
    tempsDepuisRotation = 0;
    var pasAngle = 360 / anneau.children.length; cible = Math.round(angle / pasAngle) * pasAngle;
  };
  scene.addEventListener("pointerup", finGlissement);
  scene.addEventListener("pointercancel", finGlissement);

  const precedent = document.getElementById("tourniquet-precedent");
  const suivant = document.getElementById("tourniquet-suivant");
  if (precedent) precedent.addEventListener("click", () => pas(1));
  if (suivant) suivant.addEventListener("click", () => pas(-1));
});

/* Details premium legers, sans librairie */
document.addEventListener("DOMContentLoaded", () => {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = document.querySelectorAll("main section:not(.hero) h2, main section:not(.hero) h3, main section:not(.hero) p, main section:not(.hero) .carte-projet, main section:not(.hero) .offre-carte, main section:not(.hero) .competence-carte, main section:not(.hero) img:not(.tourniquet-carte img)");
  sections.forEach((element, index) => { element.classList.add("reveal-premium"); element.style.transitionDelay = ((index % 4) * 90) + "ms"; });
  if (reduit || !("IntersectionObserver" in window)) {
    sections.forEach((element) => element.classList.add("visible"));
  } else {
    const observateur = new IntersectionObserver((entrees) => {
      entrees.forEach((entree) => {
        if (entree.isIntersecting) {
          entree.target.classList.add("visible");
          observateur.unobserve(entree.target);
        }
      });
    }, { threshold: 0.12 });
    sections.forEach((element) => observateur.observe(element));
  }

  const hero = document.querySelector(".hero");
  if (hero && !reduit) {
    hero.addEventListener("pointermove", (evenement) => {
      const zone = hero.getBoundingClientRect();
      hero.style.setProperty("--curseur-x", ((evenement.clientX - zone.left) / zone.width * 100) + "%");
      hero.style.setProperty("--curseur-y", ((evenement.clientY - zone.top) / zone.height * 100) + "%");
    });
    let ticking = false;
    window.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        hero.style.setProperty("--parallaxe-hero", Math.min(window.scrollY * 0.16, 90) + "px");
        ticking = false;
      });
    }, { passive: true });
  }

  document.querySelectorAll(".carte-projet, .offre-carte, .competence-carte").forEach((carte) => {
    carte.classList.add("carte-premium");
    if (reduit) return;
    carte.addEventListener("pointermove", (evenement) => {
      const zone = carte.getBoundingClientRect();
      const x = (evenement.clientX - zone.left) / zone.width - 0.5;
      const y = (evenement.clientY - zone.top) / zone.height - 0.5;
      carte.style.setProperty("--tilt-x", (-y * 5) + "deg");
      carte.style.setProperty("--tilt-y", (x * 5) + "deg");
    });
    carte.addEventListener("pointerleave", () => {
      carte.style.setProperty("--tilt-x", "0deg");
      carte.style.setProperty("--tilt-y", "0deg");
    });
  });
});

/* Grande ombre bleue qui suit le curseur, PC uniquement */
document.addEventListener("DOMContentLoaded", () => {
  const pc = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
  if (!pc.matches) return;
  window.addEventListener("pointermove", (evenement) => {
    document.body.classList.add("ombre-bleue-active");
    document.body.style.setProperty("--ombre-x", evenement.clientX + "px");
    document.body.style.setProperty("--ombre-y", evenement.clientY + "px");
  }, { passive: true });
  document.addEventListener("mouseleave", () => document.body.classList.remove("ombre-bleue-active"));
});

/* Voile flou + zoom leger sur la section survolee, tout le main, PC uniquement */
document.addEventListener("DOMContentLoaded", () => {
  const pc = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine)");
  if (!pc.matches) return;
  document.querySelectorAll("main > section:not(.hero)").forEach((section) => {
    section.addEventListener("mouseenter", () => {
      section.classList.add("section-zoom-voile");
      document.body.classList.add("voile-main-actif");
    });
    section.addEventListener("mouseleave", () => {
      section.classList.remove("section-zoom-voile");
      document.body.classList.remove("voile-main-actif");
    });
  });
});

/* La section du dessous pousse celle du dessus vers le haut */
document.addEventListener("DOMContentLoaded", () => {
  const sections = [...document.querySelectorAll("main > section")];
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.matchMedia("(max-width: 1023px), (hover: none), (pointer: coarse)").matches) return;
  let ticking = false;
  const pousser = () => {
    sections.forEach((section, index) => {
      const suivante = sections[index + 1];
      if (!suivante || section.classList.contains("section-zoom-voile")) return;
      const hautSuivante = suivante.getBoundingClientRect().top;
      const hauteur = window.innerHeight;
      const progression = Math.min(Math.max((hauteur - hautSuivante) / hauteur, 0), 1);
      section.style.transform = progression > 0
        ? `translateY(${-progression * 90}px) scale(${1 - progression * 0.035})`
        : "";
      section.style.opacity = progression > 0 ? String(1 - progression * 0.25) : "";
    });
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(pousser); }
  }, { passive: true });
  pousser();
});

/* En descendant aussi : la section qui entre est floue et petite, puis nette et grossit */
document.addEventListener("DOMContentLoaded", () => {
  const sections = [...document.querySelectorAll("main > section:not(.hero)")];
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.matchMedia("(max-width: 1023px), (hover: none), (pointer: coarse)").matches) return;
  let ticking = false;
  const entree = () => {
    sections.forEach((section) => {
      if (section.classList.contains("section-zoom-voile")) return;
      const zone = section.getBoundingClientRect();
      const hauteur = window.innerHeight;
      if (zone.top > hauteur || zone.bottom < 0) return;
      const progression = Math.min(Math.max((hauteur - zone.top) / (hauteur * 0.75), 0), 1);
      if (progression < 1 && zone.top > 120) {
        section.style.filter = `blur(${(1 - progression) * 7}px)`;
        section.style.transform = `scale(${0.965 + progression * 0.035})`;
        section.style.opacity = String(0.55 + progression * 0.45);
      } else if (zone.top <= 120) {
        section.style.filter = ""; section.style.opacity = "";
      }
    });
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(entree); }
  }, { passive: true });
  entree();
});

/* Nettoyage anti-flou : rien ne reste flou dans le viewport, meme en scroll rapide */
document.addEventListener("DOMContentLoaded", () => {
  const sections = [...document.querySelectorAll("main > section")];
  const nettoyer = () => {
    sections.forEach((section) => {
      const zone = section.getBoundingClientRect();
      const visible = zone.bottom > 140 && zone.top < window.innerHeight - 80;
      if (visible && zone.top < window.innerHeight * 0.55) {
        section.style.filter = "";
        section.style.opacity = "";
        if (!section.classList.contains("section-zoom-voile")) section.style.transform = "";
      }
    });
  };
  let minuteur;
  window.addEventListener("scroll", () => {
    clearTimeout(minuteur);
    minuteur = setTimeout(nettoyer, 16);
  }, { passive: true });
  setInterval(nettoyer, 120);
});

/* Texte Qui suis-je : apparition mot par mot avec zoom */
(function () {
  var bloc = document.querySelector('#qui-suis-je .propos');
  if (!bloc || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var paragraphes = bloc.querySelectorAll('p');
  if (!paragraphes.length) return;
  var compteur = 0;
  paragraphes.forEach(function (p) {
    var mots = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    mots.forEach(function (mot) {
      var s = document.createElement('span');
      s.className = 'mot-zoom';
      s.textContent = mot;
      s.style.transitionDelay = (compteur * 110) + 'ms'; s.style.animationDelay = (compteur * 110) + 'ms';
      compteur += 1;
      p.appendChild(s);
      p.appendChild(document.createTextNode(' '));
    });
  });
  if (!("IntersectionObserver" in window)) {
    bloc.querySelectorAll('.mot-zoom').forEach(function (s) { s.classList.add('visible'); });
    return;
  }
  var obs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        bloc.querySelectorAll('.mot-zoom').forEach(function (s) { s.classList.remove('efface'); void s.offsetWidth; s.classList.add('visible'); });
      } else {
        bloc.querySelectorAll('.mot-zoom').forEach(function (s) { s.classList.add('efface'); s.classList.remove('visible'); });
      }
    });
  }, { threshold: 0, rootMargin: '-35% 0px -35% 0px' });
  obs.observe(bloc);
})();


/* ===== Presentations projets : CaptainHook (videos) + FormePlus, Agent IA, AlloCine (en attente des videos d'Abou) ===== */
(function () {
  var zone = document.getElementById('presentation-captainhook');
  if (!zone) return;
  var points = zone.querySelectorAll('.ecran-nav-point');
  var slides = zone.querySelectorAll('.ecran-slide');
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var configs = [
    { lien: 'lien-demo-captainhook', nom: 'CaptainHook', desktop: 0, mobile: 1 },
    { lien: 'lien-demo-formeplus', nom: 'FormePlus', desktop: 2, mobile: 2 },
    { lien: 'lien-demo-agent-ia', nom: 'Agent IA personnel', desktop: 5, mobile: 5 },
    { lien: 'lien-demo-allocine', nom: 'AlloCiné', desktop: 6, mobile: 6 }
  ];
  var fleche = document.createElement('button');
  fleche.type = 'button';
  fleche.className = 'fleche-demo-mobile';
  fleche.textContent = 'Version mobile';
  zone.appendChild(fleche);
  var fermer = document.createElement('button');
  fermer.type = 'button';
  fermer.className = 'fermer-presentation';
  fermer.textContent = '✕';
  fermer.setAttribute('aria-label', 'Fermer la présentation');
  zone.appendChild(fermer);
  var minuteurFleche = null;
  var zoomAuto = false;
  var configActive = configs[0];
  var lienActif = null;
  var versionMobile = false;
  function appliquerZoom() {
    document.body.classList.add('presentation-captainhook-active');
    zone.classList.add('presentation-agrandie');
    zoomAuto = true;
    zone.focus({ preventScroll: true });
  }
  function relacherZoom() {
    if (!zoomAuto) return;
    zoomAuto = false;
    document.body.classList.remove('presentation-captainhook-active');
    zone.classList.remove('presentation-agrandie');
    fleche.classList.remove('visible');
    clearTimeout(minuteurFleche);
  }
  ['wheel', 'touchmove'].forEach(function (ev) {
    window.addEventListener(ev, relacherZoom, { passive: true });
  });
  window.addEventListener('keydown', function (e) {
    if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].indexOf(e.key) !== -1) relacherZoom();
    if (e.key === 'Escape' && zoomAuto) { relacherZoom(); if (lienActif) lienActif.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (zoomAuto && !zone.contains(e.target)) relacherZoom();
  });
  function majVersion() {
    fleche.textContent = versionMobile ? 'Version ordi' : 'Version mobile';
    fleche.setAttribute('aria-label', versionMobile
      ? 'Revenir à la présentation ' + configActive.nom + ' en version ordi'
      : 'Voir la même présentation ' + configActive.nom + ' en version mobile');
    var slide = slides[versionMobile ? configActive.mobile : configActive.desktop];
    if (slide) {
      var label = slide.querySelector('.video-attente-version');
      if (label) label.textContent = versionMobile ? 'Version mobile' : 'Version ordi';
    }
  }
  function montrer(index, avecFleche) {
    if (points[index]) points[index].click();
    zone.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
    setTimeout(function () {
      appliquerZoom();
      if (avecFleche) {
        clearTimeout(minuteurFleche);
        minuteurFleche = setTimeout(function () {
          if (zoomAuto || reduit) fleche.classList.add('visible');
        }, 3000);
      }
    }, reduit ? 50 : 750);
  }
  fermer.addEventListener('click', function () { relacherZoom(); if (lienActif) lienActif.focus(); });
  fleche.addEventListener('click', function () {
    versionMobile = !versionMobile;
    majVersion();
    montrer(versionMobile ? configActive.mobile : configActive.desktop, false);
  });
  configs.forEach(function (config) {
    var lien = document.getElementById(config.lien);
    if (!lien) return;
    lien.addEventListener('click', function (e) {
      e.preventDefault();
      configActive = config;
      lienActif = lien;
      versionMobile = false;
      majVersion();
      montrer(config.desktop, true);
    });
  });
})();

/* Zoom carrousel : jamais au tactile, relache immediat au scroll/clic/Echap */
(function(){
  var zone=document.querySelector('.hero-ecran-zone'); if(!zone) return;
  function relacher(){
    if(document.body.classList.contains('presentation-captainhook-active')) return;
    if(!document.body.classList.contains('carrousel-zoom-actif')) return;
    document.body.classList.add('carrousel-zoom-relache');
    document.body.classList.remove('carrousel-zoom-actif');
    setTimeout(function(){document.body.classList.remove('carrousel-zoom-relache')},450);
  }
  window.addEventListener('wheel',relacher,{passive:true});
  window.addEventListener('scroll',relacher,{passive:true});
  window.addEventListener('touchstart',relacher,{passive:true});
  document.addEventListener('keydown',function(e){
    if(['Escape','ArrowDown','ArrowUp','PageDown','PageUp',' ','Home','End'].includes(e.key)) relacher();
  });
  document.addEventListener('click',function(e){ if(!zone.contains(e.target)) relacher(); },true);
})();

/* Galerie : clic image ou titre vers la carte Mes Projets, bouton qui clignote.
   Glisser distingue du clic par la distance parcourue. */
document.addEventListener("DOMContentLoaded", () => {
  const scene = document.getElementById("tourniquet-scene");
  if (!scene) return;
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cibles = {
    "CaptainHook": "projet-captainhook",
    "FormePlus": "projet-formeplus",
    "AlloCiné": "projet-allocine",
    "Agent IA personnel": "projet-agent-ia",
    "GourmeTech": "projet-gourmetech",
    "CityPulse": "projet-citypulse"
  };
  function aller(nom) {
    const carte = document.getElementById(cibles[nom] || "");
    if (!carte) return;
    history.replaceState(null, "", "#" + carte.id);
    carte.scrollIntoView({ behavior: reduit ? "auto" : "smooth", block: "center" });
    const bouton = carte.querySelector(".project-links a");
    if (bouton) {
      bouton.classList.remove("bouton-clignote");
      void bouton.offsetWidth;
      bouton.classList.add("bouton-clignote");
      setTimeout(() => bouton.classList.remove("bouton-clignote"), reduit ? 2000 : 1700);
    }
    setTimeout(() => carte.focus({ preventScroll: true }), reduit ? 50 : 650);
  }
  scene.querySelectorAll(".tourniquet-carte").forEach((figure) => {
    const titre = figure.querySelector("figcaption");
    const devant = figure.querySelector(".tourniquet-devant");
    if (!titre || !devant || !cibles[titre.textContent.trim()]) return;
    figure.removeAttribute("aria-hidden");
    devant.setAttribute("tabindex", "0");
    devant.setAttribute("role", "link");
    devant.setAttribute("aria-label", "Voir " + titre.textContent.trim() + " dans Mes Projets");
    devant.classList.add("tourniquet-lien-projet");
    devant.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aller(titre.textContent.trim()); }
    });
  });
  let depart = null;
  scene.addEventListener("pointerdown", (e) => {
    depart = { x: e.clientX, y: e.clientY, t: Date.now(), cible: e.target };
  }, true);
  scene.addEventListener("pointerup", (e) => {
    if (!depart) return;
    const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
    const clic = Math.hypot(dx, dy) < 8 && Date.now() - depart.t < 600;
    const cible = depart.cible;
    depart = null;
    if (!clic || !cible.closest) return;
    /* Toute la carte visible compte, devant comme dos pendant la
       rotation ; en cas de clic dans un interstice, on prend la
       premiere carte reellement sous le pointeur. */
    let figure = cible.closest(".tourniquet-carte");
    if (!figure && document.elementsFromPoint) {
      const pile = document.elementsFromPoint(e.clientX, e.clientY);
      for (const el of pile) {
        if (el === scene) break;
        if (el.closest) { figure = el.closest(".tourniquet-carte"); if (figure) break; }
      }
    }
    if (!figure) return;
    const titre = figure.querySelector("figcaption");
    if (titre) aller(titre.textContent.trim());
  }, true);
});
