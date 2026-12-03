
(() => {
  // ==============================
  // SUPABASE CONFIGURATION
  // ==============================

  const cfg = window.PORTFOLIO_CONFIG;

  if (!cfg || !cfg.SUPABASE_URL || !cfg.SUPABASE_KEY) {
    console.error("Supabase configuration is missing.");
    alert("Supabase is not configured. Check js/config.js.");
    return;
  }

  document.querySelectorAll('[data-bind="name"]').forEach(element => {
    element.textContent = cfg.name;
  });

  const db = window.supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_KEY
  );

  const BUCKET = "projects";
  const MAX_IMAGE_SIZE = 3 * 1024 * 1024;

  const $ = id => document.getElementById(id);

  const mk = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    kids.forEach(k => n.append(k));
    return n;
  };

  // ==============================
  // AUTHENTICATION
  // ==============================

  async function route() {
    const { data, error } = await db.auth.getSession();

    if (error) {
      console.error("Session error:", error);
      return;
    }

    const session = data.session;

    $("login-view").classList.toggle("show", !session);
    $("app-view").classList.toggle("show", !!session);
    $("logout").hidden = !session;

    if (session) {
      await Promise.all([
        loadProjects(),
        loadMessages()
      ]);
    }
  }

  $("login-form").addEventListener("submit", async e => {
    e.preventDefault();

    const status = $("login-status");
    status.className = "";
    status.textContent = "Logging in...";

    const { error } = await db.auth.signInWithPassword({
      email: $("email").value.trim(),
      password: $("password").value
    });

    if (error) {
      status.className = "err";
      status.textContent = "Login failed: " + error.message;
      return;
    }

    status.textContent = "";
    await route();
  });

  $("logout").addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      return;
    }

    resetForm();
    await route();
  });

  // ==============================
  // PROJECT MANAGEMENT
  // ==============================

  async function loadProjects() {
    const list = $("p-list");
    list.innerHTML = "Loading projects...";

    const { data, error } = await db
      .from("projects")
      .select("*")
      .order("sort", { ascending: true })
      .order("year", { ascending: false });

    list.innerHTML = "";

    if (error) {
      list.textContent = "Could not load projects: " + error.message;
      console.error(error);
      return;
    }

    if (!data || data.length === 0) {
      list.textContent = "No projects yet. Add your first one above.";
      return;
    }

    data.forEach(p => {
      const edit = mk("button", {
        className: "ghost",
        textContent: "Edit"
      });

      const del = mk("button", {
        className: "ghost danger",
        textContent: "Delete"
      });

      edit.onclick = () => fillForm(p);

      del.onclick = async () => {
        if (!confirm(`Delete "${p.title}"?`)) return;

        const { error } = await db
          .from("projects")
          .delete()
          .eq("id", p.id);

        if (error) {
          alert("Delete failed: " + error.message);
          return;
        }

        await loadProjects();
      };

      list.append(
        mk("div", { className: "row" },
          mk("div", {},
            mk("strong", { textContent: p.title }),
            mk("small", {
              textContent: `${p.year ?? ""} · ${(p.tech || []).join(", ")}`
            })
          ),
          mk("div", { className: "btns" }, edit, del)
        )
      );
    });
  }

  // ==============================
  // EDIT PROJECT
  // ==============================

  function detailForUrl(details, url) {
    const saved = details.find(photo => photo && photo.url === url) || {};
    return {
      url,
      title: typeof saved.title === "string" ? saved.title : "",
      description: typeof saved.description === "string" ? saved.description : "",
      date: typeof saved.date === "string" ? saved.date : "",
      location: typeof saved.location === "string" ? saved.location : ""
    };
  }

  function fillForm(p) {
    $("form-title").textContent = "Edit project";

    $("p-id").value = p.id;
    $("p-title").value = p.title || "";
    $("p-summary").value = p.summary || "";
    $("p-description").value = p.description || "";
    $("p-objectives").value = p.objectives || "";
    $("p-problems").value = p.problems || "";
    $("p-features").value = (p.features || []).join("\n");
    $("p-tech").value = (p.tech || []).join(", ");
    $("p-year").value = p.year ?? "";

    $("p-image-url").value = p.image_url || "";
    $("p-image").value = "";
    $("p-gallery").value = "";
    const galleryUrls = Array.isArray(p.gallery)
      ? p.gallery.filter(url => typeof url === "string" && url.trim())
      : [];
    const savedDetails = Array.isArray(p.gallery_details) ? p.gallery_details : [];
    const coverDetails = detailForUrl(savedDetails, p.image_url || "");
    $("p-image-title").value = coverDetails.title;
    $("p-image-description").value = coverDetails.description;
    $("p-image-date").value = coverDetails.date;
    $("p-image-location").value = coverDetails.location;
    const galleryDetails = galleryUrls.map(url => detailForUrl(savedDetails, url));
    $("p-gallery-urls").value = JSON.stringify(galleryUrls);
    $("p-gallery-details").value = JSON.stringify(galleryDetails);
    renderCurrentGallery();
    renderPendingGallery();
    updateCoverMetadataRequirements();

    $("p-image-note").textContent = p.image_url
      ? "Current image kept unless you choose a new file."
      : "No image yet.";

    $("p-live").value = p.live_url || "";
    $("p-repo").value = p.repo_url || "";
    $("p-sort").value = p.sort ?? 0;

    $("p-cancel").hidden = false;

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function resetForm() {
    $("project-form").reset();

    $("p-id").value = "";
    $("p-image-url").value = "";
    $("p-gallery-urls").value = "[]";
    $("p-gallery-details").value = "[]";
    $("p-gallery").value = "";
    $("p-image-title").value = "";
    $("p-image-description").value = "";
    $("p-image-date").value = "";
    $("p-image-location").value = "";
    $("p-gallery-current").replaceChildren();
    $("p-gallery-pending").replaceChildren();
    updateCoverMetadataRequirements();

    $("form-title").textContent = "Add project";
    $("p-image-note").textContent = "Choose an image for your project.";

    $("p-cancel").hidden = true;
  }

  $("p-cancel").onclick = resetForm;

  function updateCoverMetadataRequirements() {
    const hasCover = Boolean($("p-image-url").value || $("p-image").files.length);
    $("p-image-title").required = hasCover;
    $("p-image-description").required = hasCover;
  }

  function photoMetadataFields(photo, onInput) {
    const fields = mk("div", { className: "photo-metadata-fields" });
    const title = mk("input", {
      className: "photo-title",
      type: "text",
      value: photo.title || "",
      maxLength: 120,
      required: true
    });
    const description = mk("textarea", {
      className: "photo-description",
      rows: 3,
      value: photo.description || "",
      maxLength: 1000,
      required: true
    });
    const date = mk("input", {
      className: "photo-date",
      type: "text",
      value: photo.date || "",
      maxLength: 80
    });
    const location = mk("input", {
      className: "photo-location",
      type: "text",
      value: photo.location || "",
      maxLength: 120
    });
    [title, description, date, location].forEach(field => field.addEventListener("input", onInput));

    fields.append(
      mk("label", {}, "Photo title", title),
      mk("label", {}, "Photo description", description),
      mk("div", { className: "grid2" },
        mk("label", {}, "Date (optional)", date),
        mk("label", {}, "Location (optional)", location)
      )
    );
    return fields;
  }

  function metadataFromFields(fields, url) {
    return {
      url,
      title: fields.querySelector(".photo-title").value.trim(),
      description: fields.querySelector(".photo-description").value.trim(),
      date: fields.querySelector(".photo-date").value.trim(),
      location: fields.querySelector(".photo-location").value.trim()
    };
  }

  function renderCurrentGallery() {
    const urls = JSON.parse($("p-gallery-urls").value || "[]");
    const details = JSON.parse($("p-gallery-details").value || "[]");
    const current = $("p-gallery-current");
    current.replaceChildren();
    urls.forEach((url, index) => {
      const remove = mk("button", { type: "button", className: "ghost danger", textContent: "Remove photo" });
      remove.setAttribute("aria-label", `Remove project photo ${index + 1}`);
      remove.onclick = () => {
        urls.splice(index, 1);
        details.splice(index, 1);
        $("p-gallery-urls").value = JSON.stringify(urls);
        $("p-gallery-details").value = JSON.stringify(details);
        renderCurrentGallery();
      };
      const photo = detailForUrl(details, url);
      const fields = photoMetadataFields(photo, () => {
        details[index] = metadataFromFields(fields, url);
        $("p-gallery-details").value = JSON.stringify(details);
      });
      current.append(mk("li", {},
        mk("img", { src: url, alt: `Current project photo ${index + 1}` }),
        fields,
        remove
      ));
    });
  }

  function renderPendingGallery() {
    const files = Array.from($("p-gallery").files);
    const pending = $("p-gallery-pending");
    pending.replaceChildren(...files.map((file, index) => {
      const fields = photoMetadataFields({}, () => {});
      return mk("li", {},
        mk("strong", { textContent: file.name }),
        fields
      );
    }));
  }

  $("p-gallery").addEventListener("change", renderPendingGallery);
  $("p-image").addEventListener("change", updateCoverMetadataRequirements);

  // ==============================
  // IMAGE UPLOAD
  // ==============================

  async function uploadProjectImage(file) {
    if (!file) return { url: null, error: null };

    if (!file.type.startsWith("image/")) {
      return {
        url: null,
        error: "Please select a valid image file."
      };
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return {
        url: null,
        error: "Image is larger than 3 MB. Choose a smaller file."
      };
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      return {
        url: null,
        error: "Only PNG, JPG, and WebP images are allowed."
      };
    }

    const ext = file.type === "image/jpeg"
      ? "jpg"
      : file.type.split("/")[1];

    const path = `${crypto.randomUUID()}.${ext}`;

    const { data, error } = await db.storage
      .from(BUCKET)
      .upload(path, file, {
        contentType: file.type,
        upsert: false
      });

    if (error) {
      return {
        url: null,
        error: error.message
      };
    }

    const { data: publicData } = db.storage
      .from(BUCKET)
      .getPublicUrl(data.path);

    return {
      url: publicData.publicUrl,
      error: null
    };
  }

  // ==============================
  // SAVE PROJECT
  // ==============================

  $("project-form").addEventListener("submit", async e => {
    e.preventDefault();

    const form = $("project-form");
    const status = $("p-status");
    const button = form.querySelector('button[type="submit"]');

    status.className = "";
    status.textContent = "";

    updateCoverMetadataRequirements();
    const metadataFields = Array.from(form.querySelectorAll(
      "#p-image-title, #p-image-description, .photo-title, .photo-description"
    ));
    metadataFields.forEach(field => field.setCustomValidity(""));
    const emptyMetadataField = metadataFields.find(field => field.required && !field.value.trim());
    if (emptyMetadataField) {
      emptyMetadataField.setCustomValidity("Please provide a title and description for each photo.");
      form.reportValidity();
      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      const id = $("p-id").value;
      const galleryDetails = JSON.parse($("p-gallery-details").value || "[]");

      const row = {
        title: $("p-title").value.trim(),
        summary: $("p-summary").value.trim(),
        description: $("p-description").value.trim() || null,
        objectives: $("p-objectives").value.trim() || null,
        problems: $("p-problems").value.trim() || null,
        features: $("p-features").value
          .split(/\r?\n/)
          .map(feature => feature.trim())
          .filter(Boolean),

        tech: $("p-tech").value
          .split(",")
          .map(s => s.trim())
          .filter(Boolean),

        year: $("p-year").value
          ? Number($("p-year").value)
          : null,

        live_url: $("p-live").value.trim() || null,
        repo_url: $("p-repo").value.trim() || null,
        sort: Number($("p-sort").value) || 0,

        image_url: $("p-image-url").value || null,
        gallery: JSON.parse($("p-gallery-urls").value || "[]"),
        gallery_details: galleryDetails
      };

      // Upload new image if selected.
      const file = $("p-image").files[0];

      if (file) {
        status.textContent = "Uploading image...";

        const result = await uploadProjectImage(file);

        if (result.error) {
          throw new Error("Image upload failed: " + result.error);
        }

        row.image_url = result.url;
      }

      if (row.image_url) {
        row.gallery_details.unshift({
          url: row.image_url,
          title: $("p-image-title").value.trim(),
          description: $("p-image-description").value.trim(),
          date: $("p-image-date").value.trim(),
          location: $("p-image-location").value.trim()
        });
      }

      const galleryFiles = Array.from($("p-gallery").files);
      for (let i = 0; i < galleryFiles.length; i++) {
        status.textContent = `Uploading photo ${i + 1} of ${galleryFiles.length}...`;
        const result = await uploadProjectImage(galleryFiles[i]);
        if (result.error) {
          throw new Error("Gallery upload failed: " + result.error);
        }
        row.gallery.push(result.url);
        const fields = $("p-gallery-pending").children[i].querySelector(".photo-metadata-fields");
        row.gallery_details.push(metadataFromFields(fields, result.url));
      }

      // Insert or update project.
      status.textContent = "Saving project...";

      const { error } = id
        ? await db.from("projects").update(row).eq("id", id)
        : await db.from("projects").insert(row);

      if (error) {
        const migrationHint = error.message.includes("gallery_details")
          ? " Run supabase/gallery-metadata-migration.sql in Supabase SQL Editor, then try again."
          : "";
        throw new Error("Project not saved: " + error.message + migrationHint);
      }

      status.className = "ok";
      status.textContent = "Project saved successfully!";

      resetForm();
      await loadProjects();

    } catch (error) {
      console.error("Save error:", error);

      status.className = "err";
      status.textContent = error.message || "Something went wrong.";
    } finally {
      button.disabled = false;
      button.textContent = "Save project";
    }
  });

  // ==============================
  // CONTACT MESSAGES
  // ==============================

  async function loadMessages() {
    const list = $("m-list");
    list.innerHTML = "Loading messages...";

    const { data, error } = await db
      .from("messages")
      .select("*")
      .order("created_at", { ascending: false });

    list.innerHTML = "";

    if (error) {
      list.textContent = "Could not load messages: " + error.message;
      console.error(error);
      return;
    }

    if (!data || data.length === 0) {
      list.textContent = "No messages yet.";
      return;
    }

    data.forEach(m => {
      const del = mk("button", {
        className: "ghost danger",
        textContent: "Delete"
      });

      del.onclick = async () => {
        if (!confirm("Delete this message?")) return;

        const { error } = await db
          .from("messages")
          .delete()
          .eq("id", m.id);

        if (error) {
          alert("Delete failed: " + error.message);
          return;
        }

        await loadMessages();
      };

      list.append(
        mk("div", { className: "msg" },
          mk("strong", { textContent: m.name }),
          document.createTextNode(" "),
          mk("a", {
            href: "mailto:" + m.email,
            textContent: m.email
          }),
          mk("small", {
            textContent: " · " + new Date(m.created_at).toLocaleString(),
            style: "color:var(--muted)"
          }),
          mk("p", { textContent: m.message }),
          del
        )
      );
    });
  }

  // ==============================
  // INITIALIZE ADMIN
  // ==============================

  route();

})();
