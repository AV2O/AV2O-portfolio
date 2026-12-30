document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".accordion-header").forEach((header) => {
    let dernier = 0;
    const basculer = () => {
      const maintenant = Date.now();
      if (maintenant - dernier < 350) return;
      dernier = maintenant;
      const item = header.parentElement;
      const etaitActif = item.classList.contains("active");
      document.querySelectorAll(".accordion-item").forEach((it) => {
        it.classList.remove("active");
        it.querySelector(".accordion-header").setAttribute("aria-expanded", "false");
      });
      if (!etaitActif) {
        item.classList.add("active");
        header.setAttribute("aria-expanded", "true");
      }
    };
    header.addEventListener("mousedown", basculer);
    header.addEventListener("click", basculer);
  });
});

/* Filet de securite : clic dans la zone fleche, meme si une couche couvre */
document.addEventListener("mousedown", (e) => {
  document.querySelectorAll(".accordion-header").forEach((header) => {
    const r = header.getBoundingClientRect();
    if (e.clientX >= r.right - 90 && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      if (!e.target.closest(".accordion-header")) header.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    }
  });
}, true);
