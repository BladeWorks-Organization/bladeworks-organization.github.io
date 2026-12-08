(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Prevent empty anchor jumps */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href="#"]');
    if (a) e.preventDefault();
  });

  /* ---- Home Banner Carousel ---- */
  const banner = document.querySelector(".banner");
  if (banner) {
    const slides = [...banner.querySelectorAll(".slide")];
    if (slides.length > 0) {
      let current = 0;
      let timer = null;

      function show(i) {
        current = (i + slides.length) % slides.length;
        slides.forEach((s, n) => {
          const on = n === current;
          s.classList.toggle("is-active", on);
          s.toggleAttribute("inert", !on);
        });
      }
      function start() {
        if (reduceMotion || slides.length < 2) return;
        stop();
        timer = setInterval(() => show(current + 1), 7000);
      }
      function stop() {
        clearInterval(timer);
        timer = null;
      }

      const prevBtn = banner.querySelector(".arrow--prev");
      const nextBtn = banner.querySelector(".arrow--next");
      if (prevBtn) prevBtn.addEventListener("click", () => { show(current - 1); start(); });
      if (nextBtn) nextBtn.addEventListener("click", () => { show(current + 1); start(); });
      banner.addEventListener("mouseenter", stop);
      banner.addEventListener("mouseleave", start);
      banner.addEventListener("focusin", stop);
      banner.addEventListener("focusout", start);
      document.addEventListener("keydown", (e) => {
        if (e.target.closest("input, textarea, select")) return;
        if (e.key === "ArrowLeft") show(current - 1);
        if (e.key === "ArrowRight") show(current + 1);
      });
      show(0);
      start();

      document.querySelectorAll("[data-goto-slide]").forEach((link) =>
        link.addEventListener("click", () => {
          const idx = Number(link.dataset.gotoSlide);
          if (!Number.isNaN(idx)) {
            show(idx);
            start();
          }
        })
      );
    }
  }

  /* ---- Articles Listing Search, Filter & Pagination ---- */
  const blog = document.querySelector(".blog");
  if (blog) {
    const entries = [...document.querySelectorAll(".entry")];
    const status = document.getElementById("filter-status");
    const empty = document.getElementById("empty");
    const search = document.getElementById("search");
    const filterButtons = [...document.querySelectorAll("[data-filter]")];
    const labels = { cat: "in", tag: "tagged", month: "from" };
    const PER_PAGE = Number(blog.dataset.perPage) || 3;
    const pager = document.getElementById("pager");
    const pageInfo = document.getElementById("page-info");
    const prev = document.getElementById("prev");
    const next = document.getElementById("next");

    let filter = null;
    let query = "";
    let page = 1;
    let matched = [];

    const matches = (entry, type, value) =>
      type === "cat"
        ? entry.dataset.cat === value
        : type === "tag"
          ? (entry.dataset.tags || "").split(" ").includes(value)
          : entry.dataset.month === value;

    function labelFor(type, value) {
      const btn = document.querySelector(`.sidebar [data-filter="${CSS.escape(type + ":" + value)}"]`);
      return btn ? btn.firstChild.textContent.trim() : value;
    }

    function render() {
      const pages = Math.max(1, Math.ceil(matched.length / PER_PAGE));
      page = Math.min(Math.max(page, 1), pages);
      entries.forEach((entry) => {
        const i = matched.indexOf(entry);
        entry.hidden = i < (page - 1) * PER_PAGE || i >= page * PER_PAGE;
      });
      if (pageInfo) pageInfo.textContent = `Page ${page} of ${pages}`;
      if (prev) prev.disabled = page === 1;
      if (next) next.disabled = page === pages;
      if (pager) pager.hidden = pages < 2;
    }

    function apply() {
      matched = entries.filter(
        (entry) =>
          (!filter || matches(entry, filter.type, filter.value)) &&
          (!query || entry.textContent.toLowerCase().includes(query))
      );
      const shown = matched.length;
      page = 1;
      render();

      filterButtons.forEach((b) => {
        const on = !!filter && b.dataset.filter === `${filter.type}:${filter.value}`;
        b.setAttribute("aria-pressed", String(on));
      });

      if (status) {
        status.replaceChildren();
        if (entries.length === 0) {
          status.textContent = "";
        } else if (!filter && !query) {
          const noun = shown === 1 ? "article" : "articles";
          status.textContent = `Showing all ${shown} ${noun}.`;
        } else {
          const noun = shown === 1 ? "article" : "articles";
          status.append(`Showing ${shown} ${noun}`);
          if (filter) {
            const strong = document.createElement("strong");
            strong.textContent = filter.label;
            status.append(` ${labels[filter.type]} `, strong);
          }
          if (query && search) status.append(` matching “${search.value.trim()}”`);
          const clear = document.createElement("button");
          clear.type = "button";
          clear.className = "link-btn";
          clear.dataset.clear = "";
          clear.textContent = "Clear filter";
          status.append(" | ", clear);
        }
      }
      if (empty) empty.hidden = shown > 0;
    }

    if (prev) prev.addEventListener("click", () => { page -= 1; render(); });
    if (next) next.addEventListener("click", () => { page += 1; render(); });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (btn) {
        const [type, value] = btn.dataset.filter.split(":");
        const same = filter && filter.type === type && filter.value === value;
        filter = same ? null : { type, value, label: labelFor(type, value) };
        apply();
        return;
      }
      if (e.target.closest("[data-clear]")) {
        filter = null;
        query = "";
        if (search) search.value = "";
        apply();
      }
    });

    if (search) {
      search.addEventListener("input", () => {
        query = search.value.trim().toLowerCase();
        apply();
      });
    }

    const params = new URLSearchParams(location.search);
    const initialFilter = params.get("filter");
    if (initialFilter && initialFilter.includes(":")) {
      const [type, value] = initialFilter.split(":");
      if (labels[type] && value) {
        filter = { type, value, label: labelFor(type, value) };
      }
    }
    apply();
  }

  /* ---- Contact Form ---- */
  const form = document.getElementById("contact-form");
  if (form) {
    const notice = document.getElementById("notice");
    const submitBtn = form.querySelector(".send");
    const checks = {
      name: (v) => (v.trim() ? "" : "Please enter your name."),
      email: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
          ? ""
          : "Please enter a valid email address.",
      message: (v) => (v.trim() ? "" : "Please write a message."),
    };

    function validate(id) {
      const f = form.elements[id];
      const msg = checks[id](f.value);
      let err = document.getElementById(id + "-err");
      if (msg && !err) {
        err = document.createElement("p");
        err.className = "error";
        err.id = id + "-err";
        f.closest(".form-row").append(err);
        f.setAttribute("aria-describedby", err.id);
      }
      if (err) {
        err.textContent = msg;
        if (!msg) {
          err.remove();
          f.removeAttribute("aria-describedby");
        }
      }
      f.setAttribute("aria-invalid", String(!!msg));
      return !msg;
    }

    Object.keys(checks).forEach((id) =>
      form.elements[id].addEventListener("blur", () => validate(id))
    );

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.elements.botcheck && form.elements.botcheck.checked) return;

      const bad = Object.keys(checks).filter((id) => !validate(id));
      if (bad.length) {
        form.elements[bad[0]].focus();
        return;
      }

      const mode = form.dataset.mode || "mailto";
      const to = form.dataset.to || "hello@bladeworks.org";
      const endpoint = form.dataset.endpoint || "";
      const web3formsKey = form.dataset.web3formsKey || "";
      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const topic = form.elements.topic.value;
      const message = form.elements.message.value.trim();

      const openMailto = (statusText) => {
        const subject = `[${topic}] from ${name}`;
        const body = `${message}\n\n— ${name} <${email}>`;
        notice.hidden = false;
        notice.textContent = statusText;
        location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      };

      if (mode === "mailto" || (mode === "web3forms" && !web3formsKey) || ((mode === "formspree" || mode === "webhook") && !endpoint)) {
        openMailto("Opening your email app.");
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      notice.hidden = false;
      notice.textContent = "Sending…";

      try {
        let res;
        if (mode === "web3forms") {
          res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: web3formsKey,
              subject: `[BladeWorks Contact: ${topic}] from ${name}`,
              from_name: name,
              email,
              topic,
              message,
            }),
          });
        } else {
          res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name, email, topic, message }),
          });
        }
        if (!res.ok) throw new Error("HTTP " + res.status);
        notice.textContent = "Message sent.";
        form.reset();
      } catch {
        openMailto("Submission failed. Opening your email app instead.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
})();
