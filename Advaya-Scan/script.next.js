const nav = document.getElementById("siteNav");
const year = document.getElementById("year");
const revealTargets = [...document.querySelectorAll(".reveal")];
const navLinks = [...document.querySelectorAll('.site-nav__links a[href^="#"]')];
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

function setYear() {
  if (year) {
    year.textContent = String(new Date().getFullYear());
  }
}

function toggleScrolledNav() {
  if (!nav) {
    return;
  }

  nav.classList.toggle("is-scrolled", window.scrollY > 20);
}

function showRevealsImmediately() {
  revealTargets.forEach((target) => {
    target.classList.add("is-visible");
  });
}

function initRevealObserver() {
  if (!("IntersectionObserver" in window) || reducedMotionQuery.matches) {
    showRevealsImmediately();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -10% 0px",
    },
  );

  revealTargets.forEach((target) => observer.observe(target));
}

function setActiveLink(activeLink) {
  navLinks.forEach((link) => {
    if (link === activeLink) {
      link.setAttribute("aria-current", "true");
      return;
    }

    link.removeAttribute("aria-current");
  });
}

function initSectionSpy() {
  if (!("IntersectionObserver" in window) || navLinks.length === 0) {
    return;
  }

  const observedSections = navLinks
    .map((link) => {
      const targetId = link.getAttribute("href");
      const section = targetId ? document.querySelector(targetId) : null;
      if (!section) {
        return null;
      }

      return { link, section };
    })
    .filter(Boolean);

  if (observedSections.length === 0) {
    return;
  }

  const linkMap = new Map(observedSections.map(({ link, section }) => [section, link]));

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((entryA, entryB) => entryB.intersectionRatio - entryA.intersectionRatio)[0];

      if (!visibleEntry) {
        return;
      }

      const activeLink = linkMap.get(visibleEntry.target);
      if (activeLink) {
        setActiveLink(activeLink);
      }
    },
    {
      threshold: [0.2, 0.45, 0.7],
      rootMargin: "-35% 0px -40% 0px",
    },
  );

  observedSections.forEach(({ section }) => observer.observe(section));
}

function handleReducedMotionChange(event) {
  if (event.matches) {
    showRevealsImmediately();
  }
}

window.addEventListener("scroll", toggleScrolledNav, { passive: true });
window.addEventListener("load", () => {
  setYear();
  toggleScrolledNav();
  initRevealObserver();
  initSectionSpy();
});

if (typeof reducedMotionQuery.addEventListener === "function") {
  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
} else if (typeof reducedMotionQuery.addListener === "function") {
  reducedMotionQuery.addListener(handleReducedMotionChange);
}
