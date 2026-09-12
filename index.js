(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const header = $("#site-header");
  const menuToggle = $("#menu-toggle");
  const nav = $("#primary-nav");
  const navList = $("#nav-list");

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const closeMenu = () => {
    nav.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  };

  menuToggle.addEventListener("click", () => {
    const open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("menu-open", open);
  });

  navList.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeMenu();
      closeModal();
    }
  });

  $$("#primary-nav a, .header-cta, .hero-actions a").forEach((link) => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("#")) return;
      const target = $(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top, behavior: "smooth" });
    });
  });

  const STANDARD_SIZES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100, 150, 200, 250, 500];
  const TARIFF = { INR: 8.5, USD: 0.14 };
  const GEN_PER_KW_DAY = 4.5;
  const CO2_KG_PER_KWH = 0.82;
  const SAVINGS_CAP = 0.8;
  const YEARS = 25;
  const INFLATION = 0.04;

  let currency = "INR";
  const billInput = $("#bill-input");
  const billSlider = $("#bill-slider");
  const billPrefix = $("#bill-prefix");
  const rangeMin = $("#range-min");
  const rangeMax = $("#range-max");

  const formatMoney = (value) => {
    if (currency === "INR") {
      if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
      if (value >= 100000) return `₹${(value / 100000).toFixed(2)} L`;
      return `₹${Math.round(value).toLocaleString("en-IN")}`;
    }
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    return `$${Math.round(value).toLocaleString("en-US")}`;
  };

  const nearestSize = (kw) => {
    const min = Math.max(1, kw);
    return STANDARD_SIZES.reduce((best, size) =>
      Math.abs(size - min) < Math.abs(best - min) ? size : best
    );
  };

  const billToRange = (bill) => {
    if (currency === "USD") {
      const inr = bill * 83;
      return billToRangeINR(inr);
    }
    return billToRangeINR(bill);
  };

  const billToRangeINR = (bill) => {
    if (bill < 3000) return "Under ₹3,000";
    if (bill < 7000) return "₹3,000 – ₹7,000";
    if (bill < 15000) return "₹7,000 – ₹15,000";
    if (bill < 50000) return "₹15,000 – ₹50,000";
    return "₹50,000+";
  };

  const compute = (bill) => {
    const tariff = TARIFF[currency];
    const monthlyKwh = bill / tariff;
    const size = nearestSize(monthlyKwh / (GEN_PER_KW_DAY * 30));
    const monthlyGen = size * GEN_PER_KW_DAY * 30;
    const monthlySavings = Math.min(bill * SAVINGS_CAP, monthlyGen * tariff);
    let lifetime = 0;
    for (let y = 0; y < YEARS; y += 1) {
      lifetime += monthlySavings * 12 * (1 + INFLATION) ** y;
    }
    const co2 = (monthlyGen * 12 * CO2_KG_PER_KWH) / 1000;
    return { size, monthlySavings, lifetime, co2 };
  };

  const lastEstimate = {
    size: "5 kW",
    monthly: "",
    lifetime: "",
    co2: "",
  };

  const renderCalc = () => {
    const bill = Number(billInput.value) || 0;
    const result = compute(bill);
    lastEstimate.size = `${result.size} kW`;
    lastEstimate.monthly = formatMoney(result.monthlySavings);
    lastEstimate.lifetime = formatMoney(result.lifetime);
    lastEstimate.co2 = `${result.co2.toFixed(1)} t/yr`;

    $("#out-size").textContent = lastEstimate.size;
    $("#out-monthly").textContent = lastEstimate.monthly;
    $("#out-lifetime").textContent = lastEstimate.lifetime;
    $("#out-co2").textContent = lastEstimate.co2;
  };

  const syncSliderBounds = () => {
    if (currency === "INR") {
      billSlider.min = 1000;
      billSlider.max = 200000;
      billSlider.step = 500;
      billInput.min = 1000;
      billInput.max = 500000;
      billPrefix.textContent = "₹";
      rangeMin.textContent = "₹1,000";
      rangeMax.textContent = "₹2,00,000";
      if (Number(billInput.value) < 1000 || Number(billInput.value) > 500000) billInput.value = 8000;
    } else {
      billSlider.min = 50;
      billSlider.max = 5000;
      billSlider.step = 10;
      billInput.min = 50;
      billInput.max = 20000;
      billPrefix.textContent = "$";
      rangeMin.textContent = "$50";
      rangeMax.textContent = "$5,000";
      if (Number(billInput.value) > 20000) billInput.value = 250;
    }
    billSlider.value = Math.min(Number(billSlider.max), Number(billInput.value));
  };

  billInput.addEventListener("input", () => {
    billSlider.value = billInput.value;
    renderCalc();
  });

  billSlider.addEventListener("input", () => {
    billInput.value = billSlider.value;
    renderCalc();
  });

  $$(".currency-toggle button").forEach((btn) => {
    btn.addEventListener("click", () => {
      currency = btn.dataset.currency;
      $$(".currency-toggle button").forEach((b) => b.classList.toggle("is-active", b === btn));
      billInput.value = currency === "INR" ? 8000 : 250;
      syncSliderBounds();
      renderCalc();
    });
  });

  const applyEstimateToForm = () => {
    const bill = Number(billInput.value);
    $("#est-size").value = lastEstimate.size;
    $("#est-monthly").value = lastEstimate.monthly;
    $("#est-lifetime").value = lastEstimate.lifetime;
    $("#est-co2").value = lastEstimate.co2;
    $("#bill-range").value = billToRange(bill);
    $("#estimate-summary").textContent =
      `${lastEstimate.size} system · ${lastEstimate.monthly}/mo · ${lastEstimate.lifetime} over 25 yrs · ${lastEstimate.co2} CO₂`;
    $("#estimate-banner").hidden = false;
  };

  $("#claim-quote").addEventListener("click", () => {
    applyEstimateToForm();
    const contact = $("#contact");
    window.scrollTo({ top: contact.getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
    $("#name").focus();
  });

  syncSliderBounds();
  renderCalc();

  const stats = $$("[data-count]");
  const animateCount = (el) => {
    const target = Number(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3;
      const value = Math.round(target * eased);
      el.textContent = `${value.toLocaleString("en-IN")}${suffix}`;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.4 });
    stats.forEach((el) => io.observe(el));
  } else {
    stats.forEach(animateCount);
  }

  const filterButtons = $$(".filter-tabs button");
  const projectCards = $$(".project-card");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      projectCards.forEach((card) => {
        const show = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !show);
      });
    });
  });

  const quotes = $$(".quote-card");
  const dotsWrap = $("#slider-dots");
  if (dotsWrap && quotes.length && $("#prev-quote") && $("#next-quote")) {
    let quoteIndex = 0;
    let timer;

    quotes.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
      if (i === 0) dot.classList.add("is-active");
      dot.addEventListener("click", () => showQuote(i));
      dotsWrap.append(dot);
    });

    const showQuote = (index) => {
      quoteIndex = (index + quotes.length) % quotes.length;
      quotes.forEach((card, i) => card.classList.toggle("is-active", i === quoteIndex));
      $$("#slider-dots button").forEach((dot, i) => dot.classList.toggle("is-active", i === quoteIndex));
      restartTimer();
    };

    const restartTimer = () => {
      clearInterval(timer);
      timer = setInterval(() => showQuote(quoteIndex + 1), 6500);
    };

    $("#prev-quote").addEventListener("click", () => showQuote(quoteIndex - 1));
    $("#next-quote").addEventListener("click", () => showQuote(quoteIndex + 1));
    $("#testimonial-slider").addEventListener("mouseenter", () => clearInterval(timer));
    $("#testimonial-slider").addEventListener("mouseleave", restartTimer);
    restartTimer();
  }

  const SERVICE_COPY = {
    residential: {
      title: "Residential Solar Roofing",
      body: "A complete rooftop system sized to your bill, roof geometry, and DISCOM rules — installed without disrupting daily life.",
      points: [
        "Shade analysis, structure check, and 3D layout",
        "Net-metering and MNRE subsidy documentation",
        "Hybrid-ready inverters and app monitoring",
        "25-year module performance warranty support",
      ],
    },
    commercial: {
      title: "Commercial & Industrial Solar PV",
      body: "EPC delivery for factories, warehouses, and campuses — from 50 kW rooftops to multi-MW plants.",
      points: [
        "Electrical and structural engineering packs",
        "Tier-1 modules and industrial-grade BOS",
        "Shutdown-minimising installation sequencing",
        "SCADA / remote monitoring handover",
      ],
    },
    storage: {
      title: "Solar Microgrids & Storage",
      body: "PV plus battery architectures for backup, peak shaving, and weak-grid sites.",
      points: [
        "Load profiling and diesel-offset modelling",
        "Lithium storage with certified BMS",
        "Hybrid controllers and changeover logic",
        "O&M for both generation and storage",
      ],
    },
    om: {
      title: "Maintenance, Monitoring & Operations",
      body: "Keep yield on the curve with scheduled cleaning, thermal inspections, and 24×7 alarm response.",
      points: [
        "Preventive and corrective maintenance SLAs",
        "Inverter, string, and soiling diagnostics",
        "Monthly generation and CO₂ reports",
        "Spares and emergency call-out coverage",
      ],
    },
  };

  const modal = $("#service-modal");
  const modalTitle = $("#modal-title");
  const modalBody = $("#modal-body");
  const modalList = $("#modal-list");
  let activeService = "residential";

  const openModal = (key) => {
    const data = SERVICE_COPY[key];
    if (!data) return;
    activeService = key;
    modalTitle.textContent = data.title;
    modalBody.textContent = data.body;
    modalList.innerHTML = data.points.map((item) => `<li>${item}</li>`).join("");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = "";
  };

  $$("[data-open-service]").forEach((btn) => {
    btn.addEventListener("click", () => openModal(btn.dataset.openService));
  });

  $$("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));

  $("#modal-quote").addEventListener("click", () => {
    closeModal();
    const type = activeService === "residential" ? "Residential" : "Commercial";
    const radio = document.querySelector(`input[name="propertyType"][value="${type}"]`);
    if (radio) radio.checked = true;
    window.scrollTo({ top: $("#contact").getBoundingClientRect().top + window.scrollY - 70, behavior: "smooth" });
  });

  const form = $("#quote-form");
  const success = $("#form-success");

  const setError = (name, message) => {
    const field = document.querySelector(`[data-error-for="${name}"]`);
    if (field) field.textContent = message;
    const wrap = field?.closest(".field") || field?.closest("fieldset");
    wrap?.classList.toggle("is-invalid", Boolean(message));
  };

  const fieldIds = ["name", "phone", "email", "bill-range"];
  const validators = {
    name: () => {
      const ok = $("#name").value.trim().length >= 2;
      setError("name", ok ? "" : "Enter your full name.");
      return ok;
    },
    phone: () => {
      const ok = /^(\+91[\s-]?)?[6-9]\d{9}$/.test($("#phone").value.trim().replace(/\s/g, ""));
      setError("phone", ok ? "" : "Enter a valid 10-digit Indian mobile number.");
      return ok;
    },
    email: () => {
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("#email").value.trim());
      setError("email", ok ? "" : "Enter a valid email address.");
      return ok;
    },
    "bill-range": () => {
      const ok = Boolean($("#bill-range").value);
      setError("bill-range", ok ? "" : "Select your monthly bill range.");
      return ok;
    },
    propertyType: () => {
      const ok = Boolean(form.propertyType.value);
      setError("propertyType", ok ? "" : "Select a property type.");
      return ok;
    },
  };

  const validate = () => fieldIds.every((id) => validators[id]()) && validators.propertyType();

  fieldIds.forEach((id) => {
    $(`#${id}`).addEventListener("blur", () => validators[id]());
  });
  $$("input[name='propertyType']").forEach((el) => el.addEventListener("change", () => validators.propertyType()));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: $("#name").value.trim(),
      phone: $("#phone").value.trim(),
      email: $("#email").value.trim(),
      propertyType: form.propertyType.value,
      billRange: $("#bill-range").value,
      systemSize: $("#est-size").value || lastEstimate.size,
      monthlySavings: $("#est-monthly").value || lastEstimate.monthly,
      lifetimeSavings: $("#est-lifetime").value || lastEstimate.lifetime,
    };

    const message = [
      `Hi 5G Renewable Energy, I would like a customized solar quote.`,
      `Name: ${payload.name}`,
      `Phone: ${payload.phone}`,
      `Email: ${payload.email}`,
      `Property: ${payload.propertyType}`,
      `Monthly bill: ${payload.billRange}`,
      payload.systemSize ? `Calculator: ${payload.systemSize}, ${payload.monthlySavings}/mo, ${payload.lifetimeSavings} lifetime` : "",
    ].filter(Boolean).join("\n");

    success.hidden = false;
    window.open(`https://wa.me/918080154106?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  });

  $("#copyright-year").textContent = new Date().getFullYear();

  const section = new URLSearchParams(location.search).get("section");
  const allowed = ["home", "calculator", "services", "impact", "projects", "about", "testimonials", "contact"];
  if (allowed.includes(section)) {
    requestAnimationFrame(() => {
      const target = document.getElementById(section);
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 70, behavior: "auto" });
    });
  }
})();
