(() => {
  const cfg = window.PORTFOLIO_CONFIG;
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-PROJECT");
  const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY) : null;
  const status = document.getElementById("project-status");
  const content = document.getElementById("project-content");
  const sampleProjects = [
    {
      id: "sample-equipment-borrowing-system",
      title: "Equipment Borrowing System",
      summary: "Inventory and borrowing tracker with role-based access for staff and admins.",
      description: "An inventory and borrowing tracker designed to make equipment checkout easier to manage. Staff can track available items and borrowing activity, while role-based access gives administrators the controls they need to manage the system.",
      objectives: "Make equipment availability and borrowing activity easier to track for staff and administrators.",
      problems: "Replaces informal or disconnected equipment checkout tracking with a clear inventory and borrowing workflow.",
      features: ["Inventory tracking", "Borrowing records", "Role-based staff and admin access"],
      tech: ["JavaScript", "Supabase", "RLS"],
      year: 2026,
      live_url: "#",
      repo_url: "#"
    },
    {
      id: "sample-small-business-landing-page",
      title: "Small Business Landing Page",
      summary: "Responsive marketing site with a working contact form.",
      description: "A responsive marketing site built to introduce a small business, present its services clearly, and make it easy for prospective customers to get in touch through a working contact form.",
      objectives: "Present the business and its services clearly, then help potential customers make contact.",
      problems: "Gives a small business a simple, mobile-friendly way to explain its offer and receive enquiries.",
      features: ["Responsive layout", "Service information", "Contact form"],
      tech: ["HTML", "CSS", "Vercel"],
      year: 2025
    }
  ];

  document.querySelectorAll("[data-bind]").forEach(element => {
    const key = element.dataset.bind;
    element.textContent = cfg[key] || element.textContent;
  });
  document.getElementById("year").textContent = new Date().getFullYear();

  const projectImages = project => {
    const details = Array.isArray(project.gallery_details) ? project.gallery_details : [];
    const urls = [...new Set([
      project.image_url,
      ...(Array.isArray(project.gallery) ? project.gallery : [])
    ].filter(url => typeof url === "string" && url.trim()))];

    return urls.map((url, index) => {
      const photo = details.find(item => item && item.url === url) || {};
      return {
        url,
        title: typeof photo.title === "string" && photo.title.trim()
          ? photo.title.trim()
          : `${project.title} — Photo ${index + 1}`,
        description: typeof photo.description === "string" && photo.description.trim()
          ? photo.description.trim()
          : `Description not added yet for photo ${index + 1}.`,
        date: typeof photo.date === "string" ? photo.date.trim() : "",
        location: typeof photo.location === "string" ? photo.location.trim() : ""
      };
    });
  };

  function renderProject(project) {
    document.title = `${project.title} · ${cfg.name}`;
    document.getElementById("project-title").textContent = project.title;
    document.getElementById("project-year").textContent = project.year ?? "Project";
    document.getElementById("project-summary").textContent = project.summary || "";
    document.getElementById("project-description").textContent = project.description || project.summary || "A detailed overview has not been added yet.";
    document.getElementById("project-objectives").textContent = project.objectives || "";
    document.getElementById("project-problems").textContent = project.problems || "";
    document.getElementById("objectives-section").hidden = !project.objectives;
    document.getElementById("problems-section").hidden = !project.problems;

    const features = Array.isArray(project.features) ? project.features.filter(Boolean) : [];
    const featureList = document.getElementById("project-features");
    featureList.replaceChildren(...features.map(feature => {
      const item = document.createElement("li");
      item.textContent = feature;
      return item;
    }));
    document.getElementById("features-section").hidden = features.length === 0;

    const technologies = Array.isArray(project.tech) ? project.tech : [];
    const techList = document.getElementById("project-tech");
    techList.replaceChildren(...technologies.map(technology => {
      const item = document.createElement("li");
      item.textContent = technology;
      return item;
    }));
    document.getElementById("technologies-section").hidden = technologies.length === 0;

    const links = document.getElementById("project-links");
    links.replaceChildren();
    if (project.live_url) links.append(createLink(project.live_url, "View live site"));
    if (project.repo_url) links.append(createLink(project.repo_url, "View source code"));

    renderGallery(project);
    status.hidden = true;
    content.hidden = false;
  }

  function createLink(url, label) {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = label;
    link.rel = "noopener";
    link.target = "_blank";
    return link;
  }

  function renderGallery(project) {
    const images = projectImages(project);
    const image = document.getElementById("gallery-image");
    const empty = document.getElementById("gallery-empty");
    const navigation = document.getElementById("gallery-navigation");
    const count = document.getElementById("gallery-count");
    const thumbnails = document.getElementById("gallery-thumbnails");
    const photoTitle = document.getElementById("gallery-photo-title");
    const photoDescription = document.getElementById("gallery-photo-description");
    const photoMeta = document.getElementById("gallery-photo-meta");
    const photoCopy = document.querySelector(".gallery-copy");
    const previous = document.getElementById("gallery-previous");
    const next = document.getElementById("gallery-next");
    const lightbox = document.getElementById("gallery-lightbox");
    const lightboxImage = document.getElementById("gallery-lightbox-image");
    const lightboxCaption = document.getElementById("gallery-lightbox-caption");
    const lightboxClose = document.getElementById("gallery-lightbox-close");
    const lightboxPrevious = document.getElementById("gallery-lightbox-previous");
    const lightboxNext = document.getElementById("gallery-lightbox-next");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const imageTransitionTimers = new WeakMap();
    let activeIndex = 0;
    let imageTransitionId = 0;
    let lightboxCloseTimer = 0;

    function transitionImage(target, photo, transitionId) {
      const previousTimer = imageTransitionTimers.get(target);
      if (previousTimer) window.clearTimeout(previousTimer);
      target.classList.remove("is-changing");

      const currentSource = target.getAttribute("src");
      if (currentSource === photo.url) {
        target.alt = photo.title;
        target.classList.add("is-visible");
        return;
      }

      const preload = new Image();
      const showNextImage = () => {
        if (transitionId !== imageTransitionId) return;
        const delay = currentSource ? (reducedMotion ? 0 : 160) : 0;
        if (currentSource) target.classList.add("is-changing");
        const timer = window.setTimeout(() => {
          if (transitionId !== imageTransitionId) return;
          target.src = photo.url;
          target.alt = photo.title;
          window.requestAnimationFrame(() => {
            target.classList.remove("is-changing");
            target.classList.add("is-visible");
          });
          imageTransitionTimers.delete(target);
        }, delay);
        imageTransitionTimers.set(target, timer);
      };

      preload.onload = showNextImage;
      preload.onerror = showNextImage;
      preload.src = photo.url;
    }

    function closeLightbox() {
      if (!lightbox.open) return;
      lightbox.classList.remove("is-visible");
      if (lightboxCloseTimer) window.clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = window.setTimeout(() => {
        lightboxCloseTimer = 0;
        if (lightbox.open) lightbox.close();
      }, reducedMotion ? 0 : 430);
    }

    function openLightbox() {
      if (lightboxCloseTimer) window.clearTimeout(lightboxCloseTimer);
      lightboxCloseTimer = 0;
      if (!lightbox.open) lightbox.showModal();
      const photo = images[activeIndex];
      const transitionId = ++imageTransitionId;
      image.setAttribute("aria-expanded", "true");
      transitionImage(image, photo, transitionId);
      transitionImage(lightboxImage, photo, transitionId);
      lightboxCaption.textContent = photo.title;
      lightboxCaption.classList.remove("gallery-update");
      window.requestAnimationFrame(() => lightboxCaption.classList.add("gallery-update"));
      window.requestAnimationFrame(() => lightbox.classList.add("is-visible"));
    }

    function showImage(index) {
      activeIndex = index;
      const photo = images[activeIndex];
      const transitionId = ++imageTransitionId;
      [photoTitle, photoDescription, photoMeta, count].forEach(element => {
        element.classList.remove("gallery-update");
        window.requestAnimationFrame(() => element.classList.add("gallery-update"));
      });
      transitionImage(image, photo, transitionId);
      photoTitle.textContent = photo.title;
      photoDescription.textContent = photo.description;
      const metadata = [photo.date, photo.location].filter(Boolean).join(" · ");
      photoMeta.textContent = metadata;
      photoMeta.hidden = !metadata;
      count.textContent = `${activeIndex + 1} / ${images.length}`;
      lightboxCaption.textContent = photo.title;
      if (lightbox.open) {
        transitionImage(lightboxImage, photo, transitionId);
        lightboxCaption.classList.remove("gallery-update");
        window.requestAnimationFrame(() => lightboxCaption.classList.add("gallery-update"));
      }
      thumbnails.querySelectorAll("button").forEach((button, buttonIndex) => {
        button.setAttribute("aria-current", String(buttonIndex === activeIndex));
      });
    }

    if (!images.length) {
      image.hidden = true;
      empty.hidden = false;
      navigation.hidden = true;
      count.textContent = "";
      photoCopy.hidden = true;
      thumbnails.replaceChildren();
      return;
    }

    image.hidden = false;
    empty.hidden = true;
    photoCopy.hidden = false;
    navigation.hidden = images.length < 2;
    lightboxPrevious.hidden = images.length < 2;
    lightboxNext.hidden = images.length < 2;
    thumbnails.replaceChildren(...images.map((photo, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Show photo ${index + 1}: ${photo.title}`);
      button.setAttribute("aria-current", "false");
      const thumbnail = document.createElement("img");
      thumbnail.src = photo.url;
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      button.append(thumbnail);
      button.addEventListener("click", () => showImage(index));
      return button;
    }));

    previous.onclick = () => showImage((activeIndex - 1 + images.length) % images.length);
    next.onclick = () => showImage((activeIndex + 1) % images.length);
    lightboxPrevious.onclick = () => showImage((activeIndex - 1 + images.length) % images.length);
    lightboxNext.onclick = () => showImage((activeIndex + 1) % images.length);
    image.addEventListener("click", openLightbox);
    image.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openLightbox();
    });
    lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) closeLightbox();
    });
    lightbox.addEventListener("cancel", event => {
      event.preventDefault();
      closeLightbox();
    });
    lightbox.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeLightbox();
    });
    lightbox.addEventListener("close", () => {
      image.setAttribute("aria-expanded", "false");
      lightbox.classList.remove("is-visible");
      lightboxImage.classList.remove("is-visible", "is-changing");
    });
    showImage(0);
  }

  async function loadProject() {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      status.textContent = "No project was specified. Return to the portfolio and choose a project.";
      return;
    }

    let project;
    if (db) {
      const { data, error } = await db.from("projects").select("*").eq("id", id).maybeSingle();
      if (error) {
        console.error("Project could not be loaded:", error);
        status.textContent = "This project could not be loaded. Please try again later.";
        return;
      }
      project = data;
    } else {
      project = sampleProjects.find(item => item.id === id);
    }

    if (!project) {
      status.textContent = "Project not found. It may have been removed.";
      return;
    }
    renderProject(project);
  }

  loadProject();
})();
