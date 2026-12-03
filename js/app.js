(() => {
  const cfg = window.PORTFOLIO_CONFIG;
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR-PROJECT");
  const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY) : null;

  // ---------- static content from config ----------
  const initials = cfg.name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
  document.querySelectorAll("[data-bind]").forEach(el => {
    const key = el.dataset.bind;
    el.textContent = key === "initials" ? initials : (cfg[key] ?? el.textContent);
  });
  const profileImage = document.getElementById("profile-image");
  const portraitPlaceholder = document.getElementById("portrait-placeholder");
  profileImage.alt = `Portrait of ${cfg.name}`;
  if (cfg.profileImage) {
    profileImage.addEventListener("load", () => {
      profileImage.hidden = false;
      portraitPlaceholder.hidden = true;
    }, { once: true });
    profileImage.addEventListener("error", () => {
      console.error(`Profile photo could not be loaded: ${cfg.profileImage}`);
      profileImage.hidden = true;
      portraitPlaceholder.hidden = false;
    }, { once: true });
    profileImage.src = cfg.profileImage;
  }
  document.title = `${cfg.name} · ${cfg.role}`;
  document.getElementById("year").textContent = new Date().getFullYear();

  const social = document.getElementById("social");
  cfg.social.forEach(s => {
    const a = document.createElement("a");
    a.href = s.url;
    a.textContent = s.label;
    if (s.target) a.target = s.target;
    a.rel = "noopener noreferrer";
    social.appendChild(a);
  });

  // ---------- projects ----------
  const sample = [
    { id: "sample-equipment-borrowing-system", title: "Equipment Borrowing System", summary: "Inventory and borrowing tracker with role-based access for staff and admins.", description: "An inventory and borrowing tracker designed to make equipment checkout easier to manage. Staff can track available items and borrowing activity, while role-based access gives administrators the controls they need to manage the system.", tech: ["JavaScript", "Supabase", "RLS"], year: 2026, live_url: "#", repo_url: "#" },
    { id: "sample-small-business-landing-page", title: "Small Business Landing Page", summary: "Responsive marketing site with a working contact form.", description: "A responsive marketing site built to introduce a small business, present its services clearly, and make it easy for prospective customers to get in touch through a working contact form.", tech: ["HTML", "CSS", "Vercel"], year: 2025, live_url: "#", repo_url: "" }
  ];

  async function loadProjects() {
    const list = document.getElementById("projects");
    let rows = sample;
    if (db) {
      const { data, error } = await db.from("projects").select("*").order("sort", { ascending: true }).order("year", { ascending: false });
      if (error) { list.innerHTML = ""; list.append(emptyItem("Travel entries could not be loaded. Please refresh the page.")); console.error(error); return; }
      rows = data;
    }
    list.innerHTML = "";
    if (!rows.length) { list.append(emptyItem("No travel entries yet. Add one from the admin page.")); return; }
    rows.forEach(p => list.append(projectItem(p)));
  }

  function emptyItem(text) { const li = document.createElement("li"); li.className = "empty"; li.textContent = text; return li; }

  function el(tag, props = {}, ...kids) {
    const n = Object.assign(document.createElement(tag), props);
    kids.forEach(k => n.append(k)); return n;
  }

  function projectItem(p) {
    const images = projectImages(p);
    const thumb = images.length
      ? el("img", { className: "thumb", src: images[0], alt: `Screenshot of ${p.title}`, loading: "lazy" })
      : el("div", { className: "thumb none", textContent: (p.title || "?").charAt(0).toUpperCase(), ariaHidden: "true" });
    const head = el("h3", { textContent: p.title });
    const year = el("span", { className: "year", textContent: p.year ?? "" });
    const tech = el("ul", { className: "tech" }, ...(p.tech || []).map(t => el("li", { textContent: t })));
    const description = typeof p.summary === "string" && p.summary.trim()
      ? p.summary.trim()
      : typeof p.description === "string" ? p.description.trim() : "";
    const summary = description
      ? description.length > 180 ? `${description.slice(0, 177).trimEnd()}…` : description
      : "Project overview coming soon.";
    const actions = el("div", { className: "actions" });
    if (p.live_url) actions.append(el("a", { href: p.live_url, textContent: "View live site", target: "_blank", rel: "noopener" }));
    if (p.repo_url) actions.append(el("a", { href: p.repo_url, textContent: "View code", target: "_blank", rel: "noopener" }));
    const projectOpen = el("a", {
      className: "project-open",
      href: `project.html?id=${encodeURIComponent(p.id)}`,
      textContent: "→"
    });
    projectOpen.setAttribute("aria-label", `View full project: ${p.title}`);
    actions.append(projectOpen);
    const body = el("div", { className: "body" }, head, year, el("p", { textContent: summary }), tech, actions);
    return el("li", {}, el("article", { className: "proj" }, thumb, body));
  }

  function projectImages(project) {
    const gallery = Array.isArray(project.gallery) ? project.gallery : [];
    return [...new Set([project.image_url, ...gallery].filter(url => typeof url === "string" && url.trim()))];
  }

  // ---------- contact form ----------
  const form = document.getElementById("contact-form");
  const statusEl = document.getElementById("form-status");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    statusEl.className = ""; statusEl.textContent = "";
    const fd = new FormData(form);
    if (fd.get("website")) return; // honeypot caught a bot
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!db) { statusEl.className = "err"; statusEl.textContent = "Supabase isn’t configured yet. Add your keys in js/config.js."; return; }
    const btn = form.querySelector("button"); btn.disabled = true; btn.textContent = "Sending…";
    const { error } = await db.from("messages").insert({
      name: fd.get("name").trim(), email: fd.get("email").trim(), message: fd.get("message").trim()
    });
    btn.disabled = false; btn.textContent = "Send message";
    if (error) { statusEl.className = "err"; statusEl.textContent = "Message not sent. Check your details and try again."; console.error(error); return; }
    form.reset(); statusEl.className = "ok"; statusEl.textContent = "Message sent. Thank you!";
  });

  loadProjects();
})();
