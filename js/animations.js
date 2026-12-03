(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;
  const clickFeedbackTimers = new WeakMap();

  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest("a, button, input[type='button'], input[type='submit'], [role='button']");
    if (!control || control.disabled || control.getAttribute("aria-disabled") === "true") return;

    const previousTimer = clickFeedbackTimers.get(control);
    if (previousTimer) window.clearTimeout(previousTimer);
    control.classList.remove("click-fade");
    window.requestAnimationFrame(() => {
      control.classList.add("click-fade");
      const timer = window.setTimeout(() => {
        control.classList.remove("click-fade");
        clickFeedbackTimers.delete(control);
      }, 420);
      clickFeedbackTimers.set(control, timer);
    });
  });

  if (!reducedMotion) {
    let ambientFrame = 0;
    const updateAmbientParallax = () => {
      if (ambientFrame) return;
      ambientFrame = window.requestAnimationFrame(() => {
        ambientFrame = 0;
        const scrollRange = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, window.scrollY / scrollRange));
        const root = document.documentElement;
        root.style.setProperty("--ambient-grid-parallax", `${(-progress * 14).toFixed(1)}px`);
        root.style.setProperty("--ambient-detail-parallax", `${(progress * 24).toFixed(1)}px`);
      });
    };

    window.addEventListener("scroll", updateAmbientParallax, { passive: true });
    window.addEventListener("resize", updateAmbientParallax);
    window.addEventListener("load", updateAmbientParallax, { once: true });
    updateAmbientParallax();
  }

  if (!reducedMotion && canObserve) {
    document.documentElement.classList.add("motion-enabled");
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { threshold: 0.05, rootMargin: "-6% 0px -6% 0px" });

    const reveal = element => {
      if (element.classList.contains("reveal")) return;
      element.classList.add("reveal");
      revealObserver.observe(element);
    };

    document.querySelectorAll(
      ".top, .hero, .work > h2, .about > h2, .about-body, .contact > h2, .contact-body > p, .contact-body form, .detail-main > .detail-back, .detail-hero, .project-gallery, .gallery-stage, .gallery-copy, .gallery-thumbnails, .detail-section, #login-view, #app-view .panel, footer"
    ).forEach(reveal);

    const projects = document.getElementById("projects");
    if (projects) {
      const revealProjectCards = () => {
        projects.querySelectorAll(".proj:not(.reveal)").forEach((card, index) => {
          card.style.setProperty("--reveal-delay", `${Math.min(index * 80, 240)}ms`);
          reveal(card);
        });
      };
      new MutationObserver(revealProjectCards).observe(projects, { childList: true, subtree: true });
      revealProjectCards();
    }

    const thumbnails = document.getElementById("gallery-thumbnails");
    if (thumbnails) {
      const revealGalleryPhotos = () => {
        thumbnails.querySelectorAll("button:not(.reveal)").forEach((photo, index) => {
          photo.style.setProperty("--reveal-delay", `${Math.min(index * 70, 350)}ms`);
          reveal(photo);
        });
      };
      new MutationObserver(revealGalleryPhotos).observe(thumbnails, { childList: true });
      revealGalleryPhotos();
    }

    ["#p-list", "#m-list"].forEach(selector => {
      const root = document.querySelector(selector);
      if (!root) return;
      const revealItems = () => root.querySelectorAll(".row, .msg").forEach(reveal);
      new MutationObserver(revealItems).observe(root, { childList: true, subtree: true });
      revealItems();
    });
  }

  const navLinks = Array.from(document.querySelectorAll('.top nav a[href^="#"]'));
  const sections = navLinks
    .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.section);

  if (!sections.length) return;

  const heroLayout = document.querySelector(".hero-layout");

  function updateHeroParallax() {
    if (!heroLayout || reducedMotion) return;
    const hero = heroLayout.closest(".hero");
    const bounds = hero.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, -bounds.top / Math.max(1, bounds.height)));
    heroLayout.style.setProperty("--hero-parallax-y", `${(progress * 12).toFixed(1)}px`);
  }

  function setCurrentSection(section) {
    sections.forEach(item => {
      if (item.section === section) item.link.setAttribute("aria-current", "location");
      else item.link.removeAttribute("aria-current");
    });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      const target = document.getElementById(link.hash.slice(1));
      if (target) setCurrentSection(target);
    });
  });

  let scheduled = false;
  function updateCurrentSection() {
    scheduled = false;
    updateHeroParallax();
    const marker = window.innerHeight * 0.38;
    const current = sections
      .filter(item => {
        const bounds = item.section.getBoundingClientRect();
        return bounds.top <= marker && bounds.bottom > marker;
      })
      .sort((a, b) => b.section.offsetTop - a.section.offsetTop)[0];
    if (current) setCurrentSection(current.section);
  }

  function scheduleCurrentSectionUpdate() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(updateCurrentSection);
  }

  window.addEventListener("scroll", scheduleCurrentSectionUpdate, { passive: true });
  window.addEventListener("resize", scheduleCurrentSectionUpdate);
  window.addEventListener("load", scheduleCurrentSectionUpdate, { once: true });
  scheduleCurrentSectionUpdate();
})();
