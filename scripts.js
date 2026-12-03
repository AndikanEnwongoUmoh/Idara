"use strict";

const preventImageSave = (event) => {
  if (event.target instanceof Element && event.target.closest("img")) {
    event.preventDefault();
  }
};
document.addEventListener("contextmenu", preventImageSave, true);
document.addEventListener("dragstart", preventImageSave, true);

document.addEventListener("DOMContentLoaded", () => {
  /* ---- Scroll progress bar ---- */
  const progressBar = document.getElementById("progress-bar");
  if (progressBar) {
    function updateProgress() {
      const scrolled = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const progress = total > 0 ? scrolled / total : 0;
      progressBar.style.transform = `scaleX(${Math.min(Math.max(progress, 0), 1)})`;
    }
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  /* ---- Navbar scroll state ---- */
  const navbar = document.getElementById("navbar");
  if (navbar) {
    function updateNav() {
      navbar.classList.toggle("scrolled", window.scrollY > 40);
    }
    window.addEventListener("scroll", updateNav, { passive: true });
    updateNav();
  }

  /* ---- Mobile nav toggle ---- */
  const navToggle = document.getElementById("navToggle");
  const navMobile = document.getElementById("navMobile");

  if (navToggle && navMobile) {
    const closeMobileNav = () => {
      navMobile.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    };

    navToggle.addEventListener("click", () => {
      const isOpen = navMobile.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      document.body.style.overflow = isOpen ? "hidden" : "";
    });

    navMobile.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNav);
    });

    document.addEventListener("click", (e) => {
      const target = e.target;
      if (!navbar || !navMobile) return;
      if (!navbar.contains(target) && !navMobile.contains(target)) {
        closeMobileNav();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 860) closeMobileNav();
    });
  }

  /* ---- Intersection Observer — scroll animations ---- */
  const animatedEls = document.querySelectorAll(".anim-hidden");
  if (animatedEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("anim-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -60px 0px" },
    );

    animatedEls.forEach((el) => io.observe(el));
  }

  /* ---- Contact form ---- */
  const form = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  if (form && formStatus) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const btn = form.querySelector('button[type="submit"]');
      const originalText = btn.textContent;
      btn.textContent = "Sending…";
      btn.disabled = true;

      setTimeout(() => {
        formStatus.className = "form-status success";
        formStatus.textContent = `✦ Thank you, ${name}! Your message has been sent. Emy will be in touch within 24–48 hours.`;
        form.reset();
        btn.textContent = originalText;
        btn.disabled = false;

        setTimeout(() => {
          formStatus.className = "form-status";
        }, 8000);
      }, 1200);
    });
  }

  /* ---- Portfolio: project viewer ---- */
  const pdfModal = document.getElementById("portfolioPdfModal");
  const pdfPage = document.getElementById("portfolioPdfPage");
  const pdfLabel = document.getElementById("portfolioPdfLabel");
  const pdfTitle = document.getElementById("portfolioPdfTitle");
  const pdfDescription = document.getElementById("portfolioPdfDescription");
  const pdfPrev = document.querySelector(".portfolio-pdf-nav.prev");
  const pdfNext = document.querySelector(".portfolio-pdf-nav.next");
  const pdfClose = document.querySelector(".portfolio-pdf-close");
  const pdfScroll = document.querySelector(".portfolio-pdf-scroll");
  const pdfExpand = document.querySelector(".portfolio-pdf-expand");
  const pdfFullPages = document.querySelector(".portfolio-pdf-full-pages");
  const pdfViewer = document.querySelector(".portfolio-pdf-viewer");
  const pdfBackdrop = document.querySelector("[data-close-pdf-modal]");
  const pdfDetailsColumn = document.querySelector(".portfolio-pdf-details");
  const pdfModalWindow = pdfModal && pdfModal.querySelector(".portfolio-pdf-modal-window");

  if (
    pdfModal &&
    pdfPage &&
    pdfLabel &&
    pdfTitle &&
    pdfDescription &&
    pdfPrev &&
    pdfNext &&
    pdfClose &&
    pdfScroll &&
    pdfExpand &&
    pdfFullPages &&
    pdfViewer &&
    pdfBackdrop &&
    pdfDetailsColumn &&
    pdfModalWindow
  ) {
    let modalPages = [];
    let modalIndex = 0;
    let lastTrigger = null;
    let swipeStart = null;

    function sizePdfModal() {
      if (!pdfModal.classList.contains("is-open")) return;

      const isMobile = window.matchMedia("(max-width: 767px)").matches;
      const modalWidth = pdfModalWindow.clientWidth;
      const imagePadding = parseFloat(window.getComputedStyle(pdfScroll).paddingLeft) * 2;
      const imageWidth = Math.max(0, isMobile ? modalWidth - imagePadding : modalWidth * 0.525 - imagePadding);
      const imageHeight = pdfPage.naturalWidth
        ? (pdfPage.naturalHeight / pdfPage.naturalWidth) * imageWidth
        : 0;
      const detailsPaddingBottom = parseFloat(window.getComputedStyle(pdfDetailsColumn).paddingBottom) || 0;
      const detailsHeight =
        pdfDescription.getBoundingClientRect().bottom -
        pdfDetailsColumn.getBoundingClientRect().top +
        detailsPaddingBottom +
        pdfDetailsColumn.scrollTop;
      const desiredHeight = isMobile
        ? imageHeight + imagePadding + detailsHeight
        : Math.max(imageHeight + imagePadding, detailsHeight);
      const maxHeight = Math.max(0, Math.min(window.innerHeight * 0.88, 820));

      pdfModalWindow.style.height = `${Math.min(maxHeight, Math.max(280, desiredHeight))}px`;
    }

    function renderPdfModalPage() {
      if (!modalPages.length) return;
      pdfPage.src = modalPages[modalIndex];
      pdfPage.alt = `${pdfTitle.textContent} \u2013 page ${modalIndex + 1} of ${modalPages.length}`;
      pdfScroll.scrollTop = 0;
    }

    function renderFullPdfPages() {
      const pages = modalPages.map((src, index) => {
        const image = document.createElement("img");
        image.src = src;
        image.alt = `${pdfTitle.textContent} \u2013 page ${index + 1} of ${modalPages.length}`;
        image.loading = "lazy";
        image.decoding = "async";
        return image;
      });
      pdfFullPages.replaceChildren(...pages);
    }

    function updatePdfExpandControl() {
      const expanded = pdfModal.classList.contains("is-image-expanded");
      pdfExpand.disabled =
        !window.matchMedia("(max-width: 767px)").matches || !modalPages.length;
      pdfExpand.setAttribute("aria-pressed", String(expanded));
      pdfExpand.setAttribute(
        "aria-label",
        expanded ? "Return to project details" : "View all images full size",
      );
    }

    function setFullImageView(expanded, restoreFocus = true) {
      if (expanded && pdfExpand.disabled) return;

      if (expanded) renderFullPdfPages();
      pdfModal.classList.toggle("is-image-expanded", expanded);
      pdfExpand.hidden = expanded;
      pdfFullPages.hidden = !expanded;
      pdfScroll.scrollTop = 0;
      updatePdfExpandControl();
      sizePdfModal();

      if (restoreFocus) {
        (expanded ? pdfClose : pdfExpand).focus();
      }
    }

    function openPdfModal(button) {
      lastTrigger = button;
      const article = button.closest(".portfolio-item");
      const details = article && article.querySelector("template.project-details");

      pdfLabel.textContent = button.dataset.label || "Project";
      pdfTitle.textContent = button.dataset.title || "Project";
      pdfDescription.textContent = "";
      if (details) {
        pdfDescription.appendChild(details.content.cloneNode(true));
      } else {
        pdfDescription.textContent = button.dataset.description || "";
      }

      try {
        const pages = JSON.parse(button.dataset.pages || "[]");
        modalPages = Array.isArray(pages) ? pages : [];
      } catch (err) {
        modalPages = [];
      }
      modalIndex = 0;
      pdfPrev.hidden = pdfNext.hidden = modalPages.length < 2;
      renderPdfModalPage();

      pdfModal.classList.remove("is-image-expanded");
      pdfExpand.hidden = false;
      pdfFullPages.hidden = true;
      pdfFullPages.replaceChildren();
      pdfModal.classList.add("is-open");
      pdfModal.setAttribute("aria-hidden", "false");
      updatePdfExpandControl();
      document.body.classList.add("portfolio-modal-open");
      document.body.style.overflow = "hidden";
      pdfDetailsColumn.scrollTop = 0;
      sizePdfModal();
      pdfClose.focus();
    }

    function closePdfModal() {
      pdfModal.classList.remove("is-open");
      pdfModal.classList.remove("is-image-expanded");
      pdfModal.setAttribute("aria-hidden", "true");
      pdfExpand.hidden = false;
      pdfFullPages.hidden = true;
      pdfFullPages.replaceChildren();
      updatePdfExpandControl();
      document.body.classList.remove("portfolio-modal-open");
      document.body.style.overflow = "";
      if (lastTrigger) lastTrigger.focus();
    }

    function stepPdfModal(dir) {
      if (modalPages.length < 2) return;
      modalIndex = (modalIndex + dir + modalPages.length) % modalPages.length;
      renderPdfModalPage();
    }

    pdfExpand.addEventListener("click", () => {
      setFullImageView(!pdfModal.classList.contains("is-image-expanded"));
    });

    pdfScroll.addEventListener("click", (event) => {
      if (
        pdfModal.classList.contains("is-image-expanded") &&
        (event.target === pdfScroll || event.target === pdfFullPages)
      ) {
        setFullImageView(false);
      }
    });

    pdfViewer.addEventListener("click", (event) => {
      if (
        pdfModal.classList.contains("is-image-expanded") &&
        event.target === pdfViewer
      ) {
        setFullImageView(false);
      }
    });

    pdfBackdrop.addEventListener("click", () => {
      if (pdfModal.classList.contains("is-image-expanded")) {
        setFullImageView(false);
      } else {
        closePdfModal();
      }
    });

    pdfScroll.addEventListener("pointerdown", (event) => {
      if (
        pdfModal.classList.contains("is-image-expanded") ||
        !event.isPrimary ||
        (event.pointerType === "mouse" && event.button !== 0)
      ) {
        return;
      }
      swipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    });

    pdfScroll.addEventListener("pointerup", (event) => {
      const start = swipeStart;
      swipeStart = null;
      if (!start || start.pointerId !== event.pointerId) return;

      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) {
        return;
      }
      stepPdfModal(deltaX < 0 ? 1 : -1);
    });

    pdfScroll.addEventListener("pointercancel", () => {
      swipeStart = null;
    });

    pdfPrev.addEventListener("click", () => stepPdfModal(-1));
    pdfNext.addEventListener("click", () => stepPdfModal(1));
    pdfClose.addEventListener("click", closePdfModal);
    pdfPage.addEventListener("load", sizePdfModal);
    window.addEventListener("resize", () => {
      if (
        !window.matchMedia("(max-width: 767px)").matches &&
        pdfModal.classList.contains("is-image-expanded")
      ) {
        setFullImageView(false, false);
      }
      updatePdfExpandControl();
      sizePdfModal();
    });

    document.querySelectorAll(".portfolio-pdf-trigger").forEach((button) => {
      button.addEventListener("click", () => openPdfModal(button));
    });

    document.addEventListener("keydown", (event) => {
      if (!pdfModal.classList.contains("is-open")) return;
      if (event.key === "Escape") closePdfModal();
      if (event.key === "ArrowLeft") stepPdfModal(-1);
      if (event.key === "ArrowRight") stepPdfModal(1);
    });
  }

  /* ---- Portfolio: category filters (appear automatically once there is more than one category) ---- */
  const filterWrap = document.getElementById("portfolioFilters");
  const workGrid = document.querySelector(".work-grid");
  const categoryOrder = [
    "Study Guides",
    "Workbooks",
    "Question Banks",
    "Brand Kits",
    "Flashcards",
    "Logo design",
  ];
  const workItems = [...document.querySelectorAll(".portfolio-item[data-category]")];
  if (workGrid) {
    workItems.sort((a, b) => {
      const aOrder = categoryOrder.indexOf(a.dataset.category);
      const bOrder = categoryOrder.indexOf(b.dataset.category);
      return (aOrder < 0 ? categoryOrder.length : aOrder) - (bOrder < 0 ? categoryOrder.length : bOrder);
    });
    workItems.forEach((item) => workGrid.appendChild(item));
  }
  if (filterWrap && workItems.length) {
    const categories = [...new Set([...workItems].map((item) => item.dataset.category))];
    if (categories.length > 1) {
      filterWrap.hidden = false;
      ["All", ...categories].forEach((cat, i) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "filter-chip";
        chip.textContent = cat;
        chip.setAttribute("aria-pressed", String(i === 0));
        chip.addEventListener("click", () => {
          filterWrap.querySelectorAll(".filter-chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
          workItems.forEach((item) => {
            item.hidden = i !== 0 && item.dataset.category !== cat;
          });
        });
        filterWrap.appendChild(chip);
      });
    }
  }

  /* ---- Footer year ---- */
  const footerYear = document.getElementById("footerYear");
  if (footerYear) {
    footerYear.textContent = new Date().getFullYear();
  }
});
