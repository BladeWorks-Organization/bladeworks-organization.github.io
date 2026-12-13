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
    const submitBtn = form.querySelector(".send");
    const defaultBtnText = submitBtn ? submitBtn.textContent : "Send";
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

      const mode = form.dataset.mode || "apps-script";
      const endpoint = (form.dataset.endpoint || "").trim();
      const web3formsKey = (form.dataset.web3formsKey || "").trim();
      const turnstileKey = (form.dataset.turnstileSitekey || "").trim();
      const gfName = (form.dataset.gfName || "").trim();
      const gfEmail = (form.dataset.gfEmail || "").trim();
      const gfTopic = (form.dataset.gfTopic || "").trim();
      const gfMessage = (form.dataset.gfMessage || "").trim();
      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const topic = form.elements.topic.value;
      const message = form.elements.message.value.trim();
      const tsField = form.querySelector('[name="cf-turnstile-response"]');
      const turnstileToken = tsField ? String(tsField.value || "").trim() : "";

      const TOPIC_META = {
        "bug report": { key: "bug-report", label: "Bug report", tag: "[BUG REPORT]", priority: "High" },
        "collaboration": { key: "collaboration", label: "Collaboration", tag: "[COLLABORATION]", priority: "Medium" },
        "general": { key: "general", label: "General", tag: "[GENERAL]", priority: "Normal" },
        "other": { key: "other", label: "Other", tag: "[OTHER]", priority: "Normal" },
      };
      const meta = TOPIC_META[String(topic || "General").trim().toLowerCase()] || {
        key: "other",
        label: String(topic || "Other").trim(),
        tag: `[${String(topic || "OTHER").trim().toUpperCase().slice(0, 24)}]`,
        priority: "Normal",
      };
      const submittedAt = new Date().toISOString();
      const categorizedSummary = `${meta.tag} Category: ${meta.label} (Priority: ${meta.priority})\nFrom: ${name} <${email}>\nSubmitted: ${submittedAt}\n\n${message}`;

      const isLocalOrigin = location.hostname === "localhost" || location.hostname === "127.0.0.1";

      if (
        (mode === "apps-script" && !endpoint) ||
        (mode === "googleforms" && (!endpoint || (!gfName && !gfEmail && !gfMessage))) ||
        (mode === "web3forms" && !web3formsKey) ||
        ((mode === "formspree" || mode === "webhook") && !endpoint) ||
        mode === "mailto"
      ) {
        window.alert("Submission failed: contact form API is not configured yet.");
        return;
      }

      if (turnstileKey && !turnstileToken) {
        window.alert("Please complete the human verification check first.");
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending…";
      }

      try {
        if (mode === "apps-script") {
          if (!/^https:\/\/script\.google\.com\/macros\//i.test(endpoint)) {
            throw new Error("Invalid Apps Script URL");
          }
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              name,
              email,
              topic: meta.label,
              categoryKey: meta.key,
              categoryTag: meta.tag,
              priority: meta.priority,
              message,
              categorizedSummary,
              turnstileToken,
              botcheck: "",
              submittedAt,
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || (data && data.ok === false)) {
            throw new Error((data && data.error) || ("HTTP " + res.status));
          }
          if (isLocalOrigin) {
            fetch("/api/contact/submit", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name,
                email,
                topic: meta.label,
                categoryKey: meta.key,
                categoryTag: meta.tag,
                priority: meta.priority,
                message,
                categorizedSummary,
                source: "apps-script-local",
                submittedAt,
              }),
            }).catch(() => {});
          }
        } else if (mode === "googleforms") {
          const gfUrl = endpoint.replace(/\/viewform(?:\?.*)?$/i, "/formResponse");
          if (!/^https:\/\/docs\.google\.com\/forms\//i.test(gfUrl)) {
            throw new Error("Invalid Google Form endpoint");
          }
          const params = new URLSearchParams();
          if (gfName) params.append(gfName, name);
          if (gfEmail) params.append(gfEmail, email);
          if (gfTopic) params.append(gfTopic, meta.label);
          if (gfMessage) params.append(gfMessage, categorizedSummary);
          await fetch(gfUrl, {
            method: "POST",
            mode: "no-cors",
            body: params,
          });
          if (isLocalOrigin) {
            fetch("/api/contact/submit", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                name,
                email,
                topic: meta.label,
                categoryKey: meta.key,
                categoryTag: meta.tag,
                priority: meta.priority,
                message,
                categorizedSummary,
                source: "googleforms-local",
                submittedAt,
              }),
            }).catch(() => {});
          }
        } else if (mode === "local") {
          const targetUrl = endpoint || "/api/contact/submit";
          const res = await fetch(targetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              name,
              email,
              topic: meta.label,
              categoryKey: meta.key,
              categoryTag: meta.tag,
              priority: meta.priority,
              message,
              categorizedSummary,
              source: "local-form",
              submittedAt,
            }),
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
        } else if (mode === "web3forms") {
          const res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              access_key: web3formsKey,
              subject: `${meta.tag} [BladeWorks Contact] from ${name}`,
              category: meta.label,
              category_key: meta.key,
              priority: meta.priority,
              from_name: name,
              email,
              topic: meta.label,
              message: categorizedSummary,
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || (data && data.success === false)) {
            throw new Error("HTTP " + res.status);
          }
        } else {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              category: meta.label,
              categoryKey: meta.key,
              categoryTag: meta.tag,
              priority: meta.priority,
              subject: `${meta.tag} BladeWorks Contact from ${name}`,
              name,
              email,
              topic: meta.label,
              message,
              categorizedSummary,
              submittedAt,
            }),
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
        }
        form.reset();
        if (window.turnstile && typeof window.turnstile.reset === "function") {
          window.turnstile.reset();
        }
        window.alert("Submitted successfully");
      } catch (err) {
        if (window.turnstile && typeof window.turnstile.reset === "function") {
          window.turnstile.reset();
        }
        window.alert(
          err && err.message && err.message.indexOf("HTTP") !== 0 && err.message !== "Failed to fetch"
            ? "Submission failed: " + err.message
            : "Submission failed. Please try again later."
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  /* ---- Dynamic Latest Twitter Post Hydration ---- */
  const latestPostSection = document.getElementById("latest-post");
  if (latestPostSection) {
    const postUrl = latestPostSection.dataset.postUrl || "";
    const profileUrl = latestPostSection.dataset.profileUrl || "";
    const feedUrl = latestPostSection.dataset.feedUrl || "";
    const maxChars = Math.max(40, Number(latestPostSection.dataset.maxChars) || 180);

    const cleanPostText = (txt, range) => {
      let raw = String(txt || "");
      if (Array.isArray(range) && range.length === 2 && Number.isFinite(Number(range[0])) && Number.isFinite(Number(range[1]))) {
        const s = Math.max(0, Number(range[0]));
        const e = Math.max(s, Number(range[1]));
        raw = Array.from(raw).slice(s, e).join("");
      }
      return raw
        .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/https?:\/\/(?:t\.co|pic\.twitter\.com|pic\.x\.com)\/\S+/gi, " ")
        .replace(/https?:\/\/\S+\.(?:png|jpe?g|webp|gif|svg|avif|mp4|mov|webm|m4v|m3u8)(?:[?#]\S*)?/gi, " ")
        .replace(/\bpic\.(?:twitter|x)\.com\/\S+/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#0*39;|&apos;/gi, "'")
        .replace(/&nbsp;/gi, " ")
        .replace(/\s+/g, " ")
        .trim();
    };

    const truncatePost = (txt, range) => {
      const clean = cleanPostText(txt, range);
      if (clean.length <= maxChars) return clean;
      const slice = clean.slice(0, maxChars);
      return `${slice.replace(/\s+\S*$/, "").trim() || slice.trim()}…`;
    };

    const formatUtc = (dateVal) => {
      const dt = new Date(dateVal);
      if (Number.isNaN(dt.getTime())) return "";
      const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      const mon = M[dt.getUTCMonth()];
      const day = String(dt.getUTCDate()).padStart(2, "0");
      const yr = dt.getUTCFullYear();
      let h = dt.getUTCHours();
      const min = String(dt.getUTCMinutes()).padStart(2, "0");
      const ap = h >= 12 ? "PM" : "AM";
      h = h % 12 || 12;
      return `${mon} ${day} ${yr}, ${h}:${min} ${ap} (UTC)`;
    };

    const applyLatest = (info) => {
      if (!info) return;
      const avEl = latestPostSection.querySelector(".post-avatar");
      const nameEl = latestPostSection.querySelector(".post-meta strong");
      const timeEl = latestPostSection.querySelector(".post-meta time");
      const openEl = latestPostSection.querySelector(".post-open");
      const bodyEl = latestPostSection.querySelector(".post-body");
      const bodyTextEl = (bodyEl && bodyEl.querySelector(".post-body-text")) || bodyEl;
      if (avEl && info.avatarUrl && /^https?:\/\/[^"'()\\\s]+$/i.test(info.avatarUrl)) {
        avEl.style.background = `url("${encodeURI(info.avatarUrl)}") center / cover`;
      }
      if (nameEl && info.authorName) nameEl.textContent = info.authorName;
      if (timeEl && info.createdAt) {
        const dt = new Date(info.createdAt);
        if (!Number.isNaN(dt.getTime())) {
          timeEl.setAttribute("datetime", dt.toISOString());
          timeEl.textContent = formatUtc(dt);
        }
      }
      if (openEl && info.postUrl && /^https?:\/\/(?:www\.)?(?:x|twitter)\.com\//i.test(info.postUrl)) {
        openEl.href = info.postUrl;
      }
      if (bodyTextEl && info.text !== undefined) {
        bodyTextEl.textContent = truncatePost(info.text, info.displayRange);
      }
    };

    (async () => {
      try {
        const isNewerId = (a, b) => {
          const sa = String(a || "").trim();
          const sb = String(b || "").trim();
          if (!/^\d{5,25}$/.test(sa)) return false;
          if (!/^\d{5,25}$/.test(sb)) return true;
          try {
            return BigInt(sa) > BigInt(sb);
          } catch {
            return sa.length > sb.length || (sa.length === sb.length && sa > sb);
          }
        };

        const mProf = profileUrl.match(/https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)/i);
        const mStatusInit = postUrl.match(/https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([^/]+)\/status\/(\d+)/i);
        const profileHandle = (mProf && mProf[1]) || (mStatusInit && mStatusInit[1]) || "";
        let currentId = mStatusInit ? mStatusInit[2] : "";
        let targetPost = postUrl;

        if (feedUrl) {
          try {
            const fRes = await fetch(feedUrl);
            if (fRes.ok) {
              const fTxt = await fRes.text();
              const m = fTxt.match(/https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]+)\/status\/(\d+)/i);
              if (m && isNewerId(m[2], currentId)) {
                currentId = m[2];
                targetPost = m[0];
              }
            }
          } catch {}
        }

        if (profileHandle) {
          try {
            const safeHandle = profileHandle.replace(/[^A-Za-z0-9_]/g, "");
            const jRes = await fetch(`https://r.jina.ai/https://x.com/${encodeURIComponent(safeHandle)}`, {
              headers: { "X-No-Cache": "true" },
            });
            if (jRes.ok) {
              const jTxt = await jRes.text();
              const re = new RegExp("https?://(?:www\\.)?(?:x|twitter)\\.com/" + safeHandle + "/status/(\\d{5,25})", "gi");
              let best = "";
              let m;
              while ((m = re.exec(jTxt)) !== null) {
                if (isNewerId(m[1], best)) best = m[1];
              }
              if (best && (!currentId || isNewerId(best, currentId))) {
                currentId = best;
                targetPost = `https://x.com/${safeHandle}/status/${best}`;
              }
            }
          } catch {}
        }

        const mStatus = targetPost.match(/https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([^/]+)\/status\/(\d+)/i);
        if (mStatus) {
          const [, user, id] = mStatus;
          try {
            const r = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(user)}/status/${id}`);
            if (r.ok) {
              const j = await r.json();
              if (j && j.tweet) {
                const useRawRange = j.tweet.raw_text && j.tweet.raw_text.text && Array.isArray(j.tweet.raw_text.display_text_range);
                applyLatest({
                  authorName: j.tweet.author && j.tweet.author.name,
                  avatarUrl: j.tweet.author && j.tweet.author.avatar_url,
                  text: useRawRange ? j.tweet.raw_text.text : (j.tweet.text || (j.tweet.raw_text && j.tweet.raw_text.text) || ""),
                  displayRange: useRawRange ? j.tweet.raw_text.display_text_range : null,
                  createdAt: j.tweet.created_timestamp ? j.tweet.created_timestamp * 1000 : j.tweet.created_at,
                  postUrl: j.tweet.url || targetPost,
                });
                return;
              }
            }
          } catch {}
          try {
            const r2 = await fetch(`https://api.vxtwitter.com/${encodeURIComponent(user)}/status/${id}`);
            if (r2.ok) {
              const v = await r2.json();
              applyLatest({
                authorName: v.user_name,
                avatarUrl: v.user_profile_image_url,
                text: v.text,
                createdAt: v.date_epoch ? v.date_epoch * 1000 : v.date,
                postUrl: targetPost,
              });
              return;
            }
          } catch {}
        }
        if (profileHandle) {
          const r3 = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(profileHandle)}`);
          if (r3.ok) {
            const u = await r3.json();
            if (u && u.user) {
              applyLatest({
                authorName: u.user.name,
                avatarUrl: u.user.avatar_url ? u.user.avatar_url.replace(/_normal(\.[a-z]+)$/i, "_200x200$1") : "",
              });
            }
          }
        }
      } catch {}
    })();
  }

  /* ---- Article View Tracking (Apps Script / GoatCounter / Custom) ---- */
  const viewHost = document.querySelector(".article-single[data-views-mode], .blog[data-views-mode]");
  if (viewHost) {
    const vMode = viewHost.dataset.viewsMode || "none";
    const vEp = viewHost.dataset.viewsEndpoint || "";
    const gcCode = viewHost.dataset.goatcounterCode || "";
    const isPreview = location.pathname.indexOf("/preview") === 0;

    const showViews = (el, count) => {
      const n = Number(count);
      if (!el || !Number.isFinite(n) || n < 0) return;
      el.textContent = " · " + n.toLocaleString() + (n === 1 ? " view" : " views");
      el.hidden = false;
    };

    if (viewHost.classList.contains("article-single")) {
      const slug = viewHost.dataset.articleSlug || "";
      const viewEls = [...document.querySelectorAll(`[data-article-views][data-slug="${CSS.escape(slug)}"]`)];
      if (slug && viewEls.length) {
        const updateAllViews = (count) => viewEls.forEach((el) => showViews(el, count));
        (async () => {
          try {
            if ((vMode === "apps-script" || vMode === "custom") && vEp) {
              const sKey = "bw_viewed_" + slug;
              let alreadyViewed = false;
              try {
                alreadyViewed = Boolean(sessionStorage.getItem(sKey));
              } catch {}

              if (!isPreview && !alreadyViewed) {
                const res = await fetch(vEp, {
                  method: "POST",
                  headers: { "Content-Type": "text/plain;charset=utf-8" },
                  body: JSON.stringify({ action: "view", slug }),
                });
                const data = await res.json().catch(() => null);
                if (data && data.ok && typeof data.views === "number") {
                  updateAllViews(data.views);
                  try { sessionStorage.setItem(sKey, "1"); } catch {}
                  return;
                }
              } else {
                const sep = vEp.includes("?") ? "&" : "?";
                const res = await fetch(`${vEp}${sep}action=views&slug=${encodeURIComponent(slug)}`);
                const data = await res.json().catch(() => null);
                if (data && data.ok && typeof data.views === "number") {
                  updateAllViews(data.views);
                }
              }
            } else if (vMode === "goatcounter" && gcCode) {
              if (!isPreview) {
                const gs = document.createElement("script");
                gs.async = true;
                gs.src = "https://gc.zgo.at/count.js";
                gs.setAttribute("data-goatcounter", `https://${gcCode}.goatcounter.com/count`);
                document.head.appendChild(gs);
              }
              const pathKey = "/articles/" + slug;
              const r = await fetch(`https://${gcCode}.goatcounter.com/counter/${encodeURIComponent(pathKey)}.json`);
              if (r.ok) {
                const j = await r.json().catch(() => null);
                if (j && (j.count_unique || j.count)) {
                  const num = Number(String(j.count_unique || j.count).replace(/[^0-9]/g, ""));
                  if (Number.isFinite(num)) updateAllViews(num);
                }
              }
            }
          } catch {}
        })();
      }
    } else if (viewHost.classList.contains("blog")) {
      const badges = [...viewHost.querySelectorAll("[data-article-views][data-slug]")];
      if (badges.length) {
        (async () => {
          try {
            if ((vMode === "apps-script" || vMode === "custom") && vEp) {
              const sep = vEp.includes("?") ? "&" : "?";
              const res = await fetch(`${vEp}${sep}action=views`);
              const data = await res.json().catch(() => null);
              if (data && data.ok && data.counts) {
                badges.forEach((b) => {
                  const s = b.dataset.slug;
                  if (s && Object.prototype.hasOwnProperty.call(data.counts, s)) {
                    showViews(b, data.counts[s]);
                  }
                });
              }
            } else if (vMode === "goatcounter" && gcCode) {
              for (const b of badges) {
                const s = b.dataset.slug;
                if (!s) continue;
                fetch(`https://${gcCode}.goatcounter.com/counter/${encodeURIComponent("/articles/" + s)}.json`)
                  .then((r) => (r.ok ? r.json() : null))
                  .then((j) => {
                    if (j && (j.count_unique || j.count)) {
                      const num = Number(String(j.count_unique || j.count).replace(/[^0-9]/g, ""));
                      if (Number.isFinite(num)) showViews(b, num);
                    }
                  })
                  .catch(() => {});
              }
            }
          } catch {}
        })();
      }
    }
  }

  /* ---- Article Threaded Comments (Apps Script Native / Disqus) ---- */
  const commentsBox = document.getElementById("comments");
  if (commentsBox) {
    const cMode = commentsBox.dataset.commentsMode || "none";
    if (cMode === "disqus") {
      const shortname = (commentsBox.dataset.disqusShortname || "").replace(/[^a-z0-9-]/gi, "");
      if (shortname) {
        const pageUrl = commentsBox.dataset.disqusUrl || location.href;
        const pageId = commentsBox.dataset.disqusId || location.pathname;
        window.disqus_config = function () {
          this.page.url = pageUrl;
          this.page.identifier = pageId;
        };
        const ds = document.createElement("script");
        ds.src = `https://${shortname}.disqus.com/embed.js`;
        ds.setAttribute("data-timestamp", String(Date.now()));
        ds.async = true;
        document.body.appendChild(ds);
      }
    } else if (cMode === "apps-script") {
      const cEp = commentsBox.dataset.commentsEndpoint || "";
      const cSlug = commentsBox.dataset.articleSlug || "";
      const listEl = document.getElementById("bw-comments-list");
      const countEl = document.getElementById("bw-comments-count");
      const formEl = document.getElementById("bw-comment-form");
      const replyBox = document.getElementById("bw-reply-status");
      const replyTarget = document.getElementById("bw-reply-target");
      const replyCancel = document.getElementById("bw-reply-cancel");
      const statusEl = document.getElementById("bw-comment-status");
      const authorInp = document.getElementById("bw-comment-author");
      const bodyInp = document.getElementById("bw-comment-body");

      let allComments = [];
      let activeParentId = "";

      const clearReply = () => {
        activeParentId = "";
        if (replyBox) replyBox.hidden = true;
        if (replyTarget) replyTarget.textContent = "";
      };
      if (replyCancel) replyCancel.addEventListener("click", clearReply);

      const formatWhen = (iso) => {
        const dt = new Date(iso);
        if (Number.isNaN(dt.getTime())) return String(iso || "");
        return dt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
      };

      const renderTree = () => {
        if (!listEl) return;
        listEl.replaceChildren();
        if (countEl) {
          countEl.textContent = allComments.length === 1 ? "1 comment" : `${allComments.length} comments`;
        }
        if (!allComments.length) {
          const p = document.createElement("p");
          p.className = "comments-note";
          p.textContent = "No comments yet. Be the first to reply.";
          listEl.appendChild(p);
          return;
        }

        const byId = new Map();
        const roots = [];
        allComments.forEach((c) => {
          byId.set(c.id, { ...c, children: [] });
        });
        byId.forEach((node) => {
          if (node.parentId && byId.has(node.parentId)) {
            byId.get(node.parentId).children.push(node);
          } else {
            roots.push(node);
          }
        });

        const buildNode = (node, depth) => {
          const wrap = document.createElement("div");
          wrap.className = "comment-node";

          const card = document.createElement("article");
          card.className = "comment-card";

          const meta = document.createElement("div");
          meta.className = "comment-meta";
          const strong = document.createElement("strong");
          strong.textContent = node.author || "Anonymous";
          const timeEl = document.createElement("time");
          timeEl.textContent = formatWhen(node.createdAt);
          meta.append(strong, timeEl);

          const body = document.createElement("p");
          body.className = "comment-body";
          body.textContent = node.body || "";

          const replyBtn = document.createElement("button");
          replyBtn.type = "button";
          replyBtn.className = "link-btn comment-reply-btn";
          replyBtn.textContent = "Reply";
          replyBtn.addEventListener("click", () => {
            activeParentId = node.id;
            if (replyTarget) replyTarget.textContent = `Replying to ${node.author || "Anonymous"}`;
            if (replyBox) replyBox.hidden = false;
            if (bodyInp) {
              bodyInp.focus();
              bodyInp.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          });

          card.append(meta, body, replyBtn);
          wrap.appendChild(card);

          if (node.children.length) {
            const kids = document.createElement("div");
            kids.className = depth < 4 ? "comment-children" : "comment-children comment-children--flat";
            node.children.forEach((child) => kids.appendChild(buildNode(child, depth + 1)));
            wrap.appendChild(kids);
          }
          return wrap;
        };

        roots.forEach((r) => listEl.appendChild(buildNode(r, 0)));
      };

      const loadComments = async () => {
        if (!cEp || !cSlug || !listEl) return;
        try {
          const sep = cEp.includes("?") ? "&" : "?";
          const res = await fetch(`${cEp}${sep}action=comments&slug=${encodeURIComponent(cSlug)}`);
          const data = await res.json().catch(() => null);
          if (!res.ok || !data || !data.ok) {
            const p = document.createElement("p");
            p.className = "comments-note";
            p.textContent = "Comments could not be loaded yet. Deploy the updated Apps Script or switch comment provider in Admin.";
            listEl.replaceChildren(p);
            return;
          }
          allComments = Array.isArray(data.comments) ? data.comments : [];
          renderTree();
        } catch {
          const p = document.createElement("p");
          p.className = "comments-note";
          p.textContent = "Unable to load comments right now.";
          listEl.replaceChildren(p);
        }
      };
      loadComments();

      if (formEl && cEp && cSlug) {
        formEl.addEventListener("submit", async (e) => {
          e.preventDefault();
          const author = (authorInp && authorInp.value ? authorInp.value : "").trim().slice(0, 120) || "Anonymous";
          const body = (bodyInp && bodyInp.value ? bodyInp.value : "").trim();
          const botcheck = (formEl.elements.botcheck && formEl.elements.botcheck.value) || "";
          const tsWidget = formEl.querySelector(".cf-turnstile");
          const tsField = formEl.querySelector('input[name="cf-turnstile-response"]');
          const turnstileToken = tsField ? String(tsField.value || "").trim() : "";

          if (body.length < 2) {
            if (statusEl) statusEl.textContent = "Please write a comment (at least 2 characters).";
            return;
          }
          if (tsWidget && !turnstileToken) {
            if (statusEl) statusEl.textContent = "Please complete human verification first.";
            return;
          }
          const btn = formEl.querySelector('button[type="submit"]');
          if (btn) btn.disabled = true;
          if (statusEl) statusEl.textContent = "Posting…";

          try {
            const res = await fetch(cEp, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                action: "comment",
                slug: cSlug,
                parentId: activeParentId,
                author,
                body,
                turnstileToken,
                botcheck,
              }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok || !data || !data.ok) {
              const rawErr = (data && data.error) || ("HTTP " + res.status);
              if (/valid name/i.test(rawErr)) {
                throw new Error("Update Code.gs in Google Apps Script (Deploy -> New version) to enable Article Comments & Views.");
              }
              throw new Error(rawErr);
            }
            if (data.status === "pending") {
              if (statusEl) statusEl.textContent = "Submitted for moderation.";
            } else if (data.comment) {
              allComments.push(data.comment);
              renderTree();
              if (statusEl) statusEl.textContent = activeParentId ? "Reply posted." : "Comment posted.";
            }
            formEl.reset();
            clearReply();
            if (window.turnstile && typeof window.turnstile.reset === "function") {
              window.turnstile.reset();
            }
          } catch (err) {
            if (statusEl) statusEl.textContent = err && err.message ? err.message : "Failed to post comment.";
          } finally {
            if (btn) btn.disabled = false;
          }
        });
      }
    }
  }
})();
