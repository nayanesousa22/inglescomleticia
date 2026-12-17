(function () {
  "use strict";

  /* 0. Ao recarregar (F5), sempre retornar imediatamente para a Dobra 1 */
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  function forceTop() {
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }
  window.addEventListener("load", function () {
    requestAnimationFrame(forceTop);
  });
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) requestAnimationFrame(forceTop);
  });

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Abertura de 2 segundos */
  var intro = document.getElementById("introCurtain");
  if (intro) {
    if (reducedMotion) {
      document.body.classList.remove("is-intro");
      intro.classList.add("is-done");
    } else {
      setTimeout(function () {
        document.body.classList.remove("is-intro");
      }, 1750);
      setTimeout(function () {
        intro.classList.add("is-done");
      }, 2050);
    }
  }

  /* 1b. WPO: pausar vídeo da Dobra 1 quando fora da tela ou em Save-Data / reduced-motion */
  var heroVideo = document.querySelector(".hero__video");
  if (heroVideo) {
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reducedMotion || saveData) {
      heroVideo.removeAttribute("autoplay");
      heroVideo.pause();
    } else if ("IntersectionObserver" in window) {
      var vidIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !document.hidden) {
            var pr = heroVideo.play();
            if (pr && pr.catch) pr.catch(function () {});
          } else {
            heroVideo.pause();
          }
        });
      }, { threshold: 0.05 });
      vidIo.observe(heroVideo);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) heroVideo.pause();
      });
    }
  }

  /* 2. Cabeçalho flutuante fixo + scroll-spy determinístico (1 único item ativo sempre) */
  var topbar = document.getElementById("topbar");
  var menuToggle = document.getElementById("menuToggle");
  var topbarNav = document.getElementById("topbarNav");
  var navLinks = topbarNav ? Array.prototype.slice.call(topbarNav.querySelectorAll("a[href^='#']")) : [];
  var navTargets = navLinks.map(function (a) {
    var id = a.getAttribute("href");
    return { link: a, el: document.querySelector(id), top: 0 };
  }).filter(function (item) { return Boolean(item.el); });
  var maxScrollY = 0;
  var measured = false;
  var headerRaf = 0;

  function measureSections() {
    for (var i = 0; i < navTargets.length; i++) {
      navTargets[i].top = navTargets[i].el.offsetTop;
    }
    maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight - 60);
    measured = true;
  }

  function updateHeader() {
    headerRaf = 0;
    var y = window.scrollY;
    if (topbar) topbar.classList.toggle("is-scrolled", y > 40);
    if (!navTargets.length) return;
    if (!measured) measureSections();

    var scrollPos = y + 190;
    var activeItem = navTargets[0];
    for (var i = 0; i < navTargets.length; i++) {
      if (navTargets[i].top <= scrollPos) {
        activeItem = navTargets[i];
      }
    }
    if (maxScrollY > 0 && y >= maxScrollY) {
      activeItem = navTargets[navTargets.length - 1];
    }
    navTargets.forEach(function (item) {
      item.link.classList.toggle("is-active", item === activeItem);
    });
  }

  function scheduleHeader() {
    if (!headerRaf) headerRaf = requestAnimationFrame(updateHeader);
  }

  window.addEventListener("scroll", scheduleHeader, { passive: true });
  window.addEventListener("resize", function () {
    measured = false;
    scheduleHeader();
  }, { passive: true });

  /* Navegação interna suave sem deixar #hash na URL (garante F5 sempre na Dobra 1) */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener("click", function (e) {
      var id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (id === "#topo") {
        window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });

  if (menuToggle && topbarNav) {
    menuToggle.addEventListener("click", function () {
      var open = topbarNav.classList.toggle("is-open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });
    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        topbarNav.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* 3. Reveal (fade-in suave) */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    document.documentElement.classList.add("js-reveal");
    var revIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          revIo.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { revIo.observe(el); });
  }

  /* 4. Dobra 4 · Como são as aulas (só começa a rodar em "Conversa de 10 minutos" ao chegar na dobra) */
  var aulasSection = document.getElementById("como-sao-as-aulas");
  var stepTabs = Array.prototype.slice.call(document.querySelectorAll(".step-tab"));
  var stepPanels = Array.prototype.slice.call(document.querySelectorAll(".stage__panel"));
  var currentStep = 0;
  var stepTimer = null;
  var stepsStarted = false;
  var STEP_DURATION = 5000;

  function setStep(index, autoPlay) {
    currentStep = index % stepTabs.length;
    stepTabs.forEach(function (tab, i) {
      var active = i === currentStep;
      tab.classList.remove("is-active", "is-running");
      tab.classList.toggle("is-done", i < currentStep);
      tab.setAttribute("aria-selected", String(active));
      if (active) {
        tab.classList.add("is-active");
        if (autoPlay && !reducedMotion) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              if (tab.classList.contains("is-active")) tab.classList.add("is-running");
            });
          });
        }
      }
    });
    stepPanels.forEach(function (panel, i) {
      var active = i === currentStep;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });

    if (stepTimer) clearTimeout(stepTimer);
    if (autoPlay && !reducedMotion && stepTabs.length > 1) {
      stepTimer = setTimeout(function () {
        setStep((currentStep + 1) % stepTabs.length, true);
      }, STEP_DURATION);
    }
  }

  stepTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      stepsStarted = true;
      setStep(Number(tab.getAttribute("data-step")), true);
    });
  });
  document.querySelectorAll("[data-next]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      stepsStarted = true;
      setStep(Number(btn.getAttribute("data-next")), true);
    });
  });

  if (stepTabs.length) {
    setStep(0, false);

    if (aulasSection && "IntersectionObserver" in window && !reducedMotion) {
      var aulasIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting && !stepsStarted) {
            stepsStarted = true;
            setStep(0, true);
            aulasIo.unobserve(e.target);
          }
        });
      }, { threshold: 0.35 });
      aulasIo.observe(aulasSection);
    }
  }

  /* Alternar quem está falando no Meet 1-a-1 e no Meet em grupo + cronômetro */
  var duoTiles = document.querySelectorAll("[data-speaker]");
  var groupTiles = document.querySelectorAll("[data-group-speaker]");
  var clock1 = document.getElementById("meetClock1");
  var clock3 = document.getElementById("meetClock3");
  var duoIdx = 0;
  var grpIdx = 0;
  var sec1 = 8;
  var sec3 = 862;

  function fmt(total) {
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  setInterval(function () {
    sec1 = (sec1 + 1) % 600;
    sec3 = (sec3 + 1) % 3600;
    if (clock1) clock1.textContent = fmt(sec1);
    if (clock3) clock3.textContent = fmt(sec3);
  }, 1000);

  setInterval(function () {
    if (duoTiles.length) {
      duoIdx = (duoIdx + 1) % duoTiles.length;
      duoTiles.forEach(function (t, i) { t.classList.toggle("is-speaking", i === duoIdx); });
    }
    if (groupTiles.length) {
      grpIdx = (grpIdx + 1) % groupTiles.length;
      groupTiles.forEach(function (t, i) { t.classList.toggle("is-speaking", i === grpIdx); });
    }
  }, 2400);

  /* 5. Dobra 6 · 3 retângulos aparecendo rapidamente em sequência ao chegar na dobra */
  var pqGrid = document.getElementById("pqGrid");
  var pqCards = pqGrid ? Array.prototype.slice.call(pqGrid.querySelectorAll(".pq-card")) : [];
  if (pqGrid && pqCards.length) {
    var triggered = false;
    function revealSequence() {
      if (triggered) return;
      triggered = true;
      pqCards.forEach(function (card, idx) {
        setTimeout(function () {
          card.classList.add("is-shown");
        }, idx * 350);
      });
    }
    if ("IntersectionObserver" in window && !reducedMotion) {
      var pqIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            revealSequence();
            pqIo.unobserve(e.target);
          }
        });
      }, { threshold: 0.08 });
      pqIo.observe(pqGrid);
    } else {
      pqCards.forEach(function (c) { c.classList.add("is-shown"); });
    }
  }

  /* Card 2 · Datas e horários mudando automaticamente a cada 3 segundos */
  var schedNodes = Array.prototype.slice.call(document.querySelectorAll(".sched-node"));
  var schedCursor = document.getElementById("schedCursor");
  var schedBadge = document.getElementById("schedBadgeText");
  var schedIdx = 2; /* começa em QUA · 19h */

  function selectSchedule(idx) {
    if (!schedNodes.length) return;
    schedIdx = idx % schedNodes.length;
    var node = schedNodes[schedIdx];
    var cx = node.getAttribute("data-cx");
    var cy = node.getAttribute("data-cy");
    var day = node.getAttribute("data-day");
    if (schedCursor && cx && cy) {
      schedCursor.style.transform = "translate(" + cx + "px," + cy + "px)";
    }
    if (schedBadge && day) {
      schedBadge.textContent = "Horário reservado · " + day;
    }
  }
  if (schedNodes.length) {
    selectSchedule(schedIdx);
    schedNodes.forEach(function (node, i) {
      node.addEventListener("click", function () { selectSchedule(i); });
    });
    if (!reducedMotion) {
      setInterval(function () {
        selectSchedule((schedIdx + 1) % schedNodes.length);
      }, 3000);
    }
  }

  /* Card 3 · Diálogo mudando automaticamente a cada 2 segundos */
  var talkA = document.getElementById("talkLineA");
  var talkB = document.getElementById("talkLineB");
  var dialogues = [
    ["“How was your trip?”", "“It was amazing!”"],
    ["“Shall we start?”", "“Sure, let’s go!”"],
    ["“Would you like tea?”", "“Yes, please!”"],
    ["“Nice to meet you!”", "“Glad to be here.”"]
  ];
  var talkIdx = 0;
  if (talkA && talkB && !reducedMotion) {
    setInterval(function () {
      talkIdx = (talkIdx + 1) % dialogues.length;
      talkA.classList.add("is-swapping");
      talkB.classList.add("is-swapping");
      setTimeout(function () {
        talkA.textContent = dialogues[talkIdx][0];
        talkB.textContent = dialogues[talkIdx][1];
        talkA.classList.remove("is-swapping");
        talkB.classList.remove("is-swapping");
      }, 240);
    }, 2000);
  }

  /* 6. Lightbox opcional ao clicar na imagem do depoimento */
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var lightboxClose = document.getElementById("lightboxClose");

  document.querySelectorAll("[data-zoom]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = el.getAttribute("data-zoom");
      lightboxImg.alt = el.getAttribute("data-alt") || "";
      lightbox.hidden = false;
    });
  });
  function closeLightbox() {
    if (lightbox) lightbox.hidden = true;
  }
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeLightbox();
  });

  /* 7. Dobra 10 · 3 formulários com trava individual por serviço, Google Planilhas e redirecionamento 3-2-1 para WhatsApp */
  var SHEETS_URL = "https://script.google.com/macros/s/AKfycbzNfaDr7jk93DpDRba5G_IEqVhHewoF4z09aJaTm2wmBfjIl5fBBD7UgOnJjeQAR69vVQ/exec";
  var WA_BASE = "https://wa.me/5519995015093";

  var formTabs = Array.prototype.slice.call(document.querySelectorAll("[data-form-tab]"));
  var formPanels = Array.prototype.slice.call(document.querySelectorAll("[data-form-panel]"));

  function safeGetStorage(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSetStorage(key, val) {
    try { window.localStorage.setItem(key, val); } catch (e) {}
  }

  function maskBRPhone(value) {
    var d = String(value || "").replace(/\D/g, "").slice(0, 11);
    if (!d.length) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }

  document.querySelectorAll("[data-phone-mask]").forEach(function (inp) {
    inp.addEventListener("input", function () {
      inp.value = maskBRPhone(inp.value);
      inp.setCustomValidity("");
    });
  });

  function renderAlreadySentCard(panel, serviceName, isDuplicate) {
    var form = panel.querySelector(".ds-form");
    var statusBox = panel.querySelector(".form-status");
    if (!statusBox) return;
    if (form) form.hidden = true;
    statusBox.hidden = false;

    var msg = isDuplicate
      ? "Já existe uma solicitação registrada para este WhatsApp em " + serviceName + ". Caso queira complementar alguma informação, clique abaixo para falar direto com a Letícia no WhatsApp."
      : "Você já enviou sua solicitação para " + serviceName + ". Caso queira complementar alguma informação, clique abaixo para falar direto com a Letícia no WhatsApp.";

    statusBox.innerHTML =
      '<span class="form-status__badge">✓ Solicitação registrada</span>' +
      '<h4 class="form-status__title">' + (isDuplicate ? "Solicitação já registrada" : "Solicitação já enviada") + "</h4>" +
      '<p class="form-status__msg"></p>' +
      '<a class="btn" href="' + WA_BASE + '" target="_blank" rel="noopener noreferrer">Falar com a Letícia no WhatsApp</a>';
    statusBox.querySelector(".form-status__msg").textContent = msg;
  }

  function renderSuccessCountdown(panel, waUrl) {
    var form = panel.querySelector(".ds-form");
    var statusBox = panel.querySelector(".form-status");
    if (!statusBox) return;
    if (form) form.hidden = true;
    statusBox.hidden = false;

    statusBox.innerHTML =
      '<span class="form-status__badge">✓ Solicitação registrada</span>' +
      '<h4 class="form-status__title">Tudo certo! Recebemos seus dados.</h4>' +
      '<p class="form-status__msg">Solicitação registrada! Direcionando você para o WhatsApp da Letícia <span class="no-orphan">em <span class="form-status__count" data-countdown>2</span> <span data-countdown-unit>segundos</span>...</span></p>' +
      '<a class="btn" data-wa-now>Abrir WhatsApp agora</a>';

    var countEl = statusBox.querySelector("[data-countdown]");
    var unitEl = statusBox.querySelector("[data-countdown-unit]");
    var nowBtn = statusBox.querySelector("[data-wa-now]");
    if (nowBtn) nowBtn.href = waUrl;
    var remaining = 2;
    var redirected = false;

    var tick = setInterval(function () {
      remaining -= 1;
      if (remaining > 0 && countEl) {
        countEl.textContent = String(remaining);
        if (unitEl) unitEl.textContent = remaining === 1 ? "segundo" : "segundos";
      }
      if (remaining <= 0) {
        clearInterval(tick);
      }
    }, 1000);

    var redirectTimer = setTimeout(function () {
      if (redirected) return;
      redirected = true;
      clearInterval(tick);
      window.location.href = waUrl;
    }, 2000);

    if (nowBtn) {
      nowBtn.addEventListener("click", function () {
        redirected = true;
        clearInterval(tick);
        clearTimeout(redirectTimer);
      });
    }
  }

  function syncLockedPanel(panel) {
    if (!panel) return;
    var form = panel.querySelector(".ds-form");
    if (!form) return;
    var storageKey = form.getAttribute("data-storage-key");
    var serviceName = form.getAttribute("data-form-name") || "";
    var statusBox = panel.querySelector(".form-status");
    if (storageKey && safeGetStorage(storageKey)) {
      if (statusBox && !statusBox.querySelector("[data-countdown]")) {
        renderAlreadySentCard(panel, serviceName, false);
      }
    }
  }

  formPanels.forEach(syncLockedPanel);

  function toggleFormTab(key, forceOpen) {
    formTabs.forEach(function (tab) {
      var match = tab.getAttribute("data-form-tab") === key;
      var currentlyOpen = tab.classList.contains("is-open");
      var nextState = match ? (forceOpen ? true : !currentlyOpen) : false;
      tab.classList.toggle("is-open", nextState);
      tab.setAttribute("aria-expanded", String(nextState));
    });
    formPanels.forEach(function (panel) {
      var match = panel.getAttribute("data-form-panel") === key;
      var tab = document.querySelector('[data-form-tab="' + key + '"]');
      var shouldOpen = match && tab && tab.classList.contains("is-open");
      panel.classList.toggle("is-open", Boolean(shouldOpen));
      if (shouldOpen) syncLockedPanel(panel);
    });
  }

  formTabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      toggleFormTab(tab.getAttribute("data-form-tab"), false);
    });
  });

  /* Campos condicionais "Outro — qual?" e "Outra data" */
  document.querySelectorAll(".ds-form fieldset").forEach(function (fs) {
    var radios = fs.querySelectorAll('input[type="radio"]');
    var trigger = fs.querySelector("[data-other-trigger]");
    if (!trigger) return;
    var extraBox = document.getElementById(trigger.getAttribute("data-other-trigger"));
    if (!extraBox) return;
    radios.forEach(function (r) {
      r.addEventListener("change", function () {
        var show = trigger.checked;
        extraBox.hidden = !show;
        var inp = extraBox.querySelector("input");
        if (inp) {
          inp.required = show;
          if (!show) {
            inp.value = "";
            inp.setCustomValidity("");
          }
        }
      });
    });
  });

  function getRadioWithOther(form, radioName) {
    var checked = form.querySelector('input[type="radio"][name="' + radioName + '"]:checked');
    if (!checked) return "";
    var extraId = checked.getAttribute("data-other-trigger");
    if (extraId) {
      var prefix = checked.getAttribute("data-other-prefix") || "Outro: ";
      var extraInp = document.querySelector("#" + extraId + " input");
      var txt = extraInp ? extraInp.value.trim() : "";
      return prefix + txt;
    }
    return checked.value.trim();
  }

  function buildPayload(form) {
    var key = form.getAttribute("data-form-key");
    var val = function (name) {
      var el = form.querySelector('[name="' + name + '"]');
      return el ? String(el.value || "").trim() : "";
    };

    if (key === "anual") {
      return {
        formulario: "Curso Anual",
        nome: val("nome"),
        whatsapp: val("whatsapp"),
        email: val("email"),
        nivel: getRadioWithOther(form, "nivel"),
        objetivo: getRadioWithOther(form, "objetivo"),
        formato: getRadioWithOther(form, "formato"),
        disponibilidade: val("disponibilidade")
      };
    }
    if (key === "traducao") {
      return {
        formulario: "Tradução",
        nome: val("nome"),
        whatsapp: val("whatsapp"),
        email: val("email"),
        paginas: val("paginas"),
        caracteres: val("caracteres"),
        prazo: val("prazo")
      };
    }
    return {
      formulario: "Mentoria",
      nome: val("nome"),
      whatsapp: val("whatsapp"),
      email: val("email"),
      objetivo: getRadioWithOther(form, "objetivo"),
      contexto: val("contexto"),
      prazo: getRadioWithOther(form, "prazo"),
      nivel: getRadioWithOther(form, "nivel"),
      disponibilidade: val("disponibilidade"),
      jaAluno: getRadioWithOther(form, "jaAluno"),
      resultado: val("resultado")
    };
  }

  function buildWhatsAppMessage(key, p) {
    if (key === "anual") {
      return [
        "Olá, Letícia! Acabei de preencher o formulário no site e gostaria de receber minha proposta personalizada para o *Curso Anual*.",
        "",
        "*Resumo da solicitação:*",
        "• *Nome:* " + p.nome,
        "• *WhatsApp:* " + p.whatsapp,
        "• *E-mail:* " + (p.email || "Não informado"),
        "• *Nível atual:* " + p.nivel,
        "• *Objetivo principal:* " + p.objetivo,
        "• *Formato preferido:* " + p.formato,
        "• *Disponibilidade:* " + p.disponibilidade
      ].join("\n");
    }
    if (key === "traducao") {
      return [
        "Olá, Letícia! Acabei de preencher o formulário no site e gostaria de solicitar um orçamento de *Tradução*.",
        "",
        "*Resumo da solicitação:*",
        "• *Nome:* " + p.nome,
        "• *WhatsApp:* " + p.whatsapp,
        "• *E-mail:* " + (p.email || "Não informado"),
        "• *Páginas aproximadas:* " + p.paginas,
        "• *Caracteres aproximados:* " + (p.caracteres || "Não informado"),
        "• *Prazo desejado:* " + p.prazo
      ].join("\n");
    }
    var lines = [
      "Olá, Letícia! Acabei de preencher o formulário no site e gostaria de receber minha proposta personalizada de *Mentoria*.",
      "",
      "*Resumo da solicitação:*",
      "• *Nome:* " + p.nome,
      "• *WhatsApp:* " + p.whatsapp,
      "• *E-mail:* " + (p.email || "Não informado"),
      "• *Objetivo:* " + p.objetivo
    ];
    if (p.contexto) {
      lines.push("• *Contexto profissional:* " + p.contexto);
    }
    lines.push(
      "• *Prazo:* " + p.prazo,
      "• *Nível atual:* " + p.nivel,
      "• *Disponibilidade:* " + p.disponibilidade,
      "• *Já é aluno(a) do curso anual:* " + p.jaAluno,
      "• *O que deseja alcançar:* " + p.resultado
    );
    return lines.join("\n");
  }

  /* Envio: valida -> salva no Google Planilhas (text/plain) -> trava aba -> 3-2-1 WhatsApp */
  document.querySelectorAll(".ds-form").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var errorEl = form.querySelector(".ds-form__error");
      if (errorEl) { errorEl.hidden = true; errorEl.textContent = ""; }

      /* Validar WhatsApp com DDD (mínimo 10 dígitos) */
      var phoneInp = form.querySelector('input[name="whatsapp"]');
      if (phoneInp) {
        var digits = phoneInp.value.replace(/\D/g, "");
        if (digits.length < 10) {
          phoneInp.setCustomValidity("Informe um número de WhatsApp válido com DDD.");
        } else {
          phoneInp.setCustomValidity("");
        }
      }

      if (!form.reportValidity()) return;

      var panel = form.closest(".form-panel");
      var key = form.getAttribute("data-form-key");
      var serviceName = form.getAttribute("data-form-name") || "";
      var storageKey = form.getAttribute("data-storage-key");
      var submitBtn = form.querySelector('button[type="submit"]');
      var originalBtnText = submitBtn ? submitBtn.textContent : "";

      if (storageKey && safeGetStorage(storageKey)) {
        renderAlreadySentCard(panel, serviceName, false);
        return;
      }

      var payload = buildPayload(form);

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Registrando solicitação...";
      }

      fetch(SHEETS_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.text().then(function (txt) {
            var data = {};
            try { data = JSON.parse(txt); } catch (err) {}
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          var status = result.data && result.data.status;

          if (status === "duplicado") {
            if (storageKey) safeSetStorage(storageKey, "1");
            renderAlreadySentCard(panel, serviceName, true);
            return;
          }

          if (status === "ok") {
            if (storageKey) safeSetStorage(storageKey, "1");
            var msg = buildWhatsAppMessage(key, payload);
            var waUrl = WA_BASE + "?text=" + encodeURIComponent(msg);
            renderSuccessCountdown(panel, waUrl);
            return;
          }

          throw new Error("Resposta inesperada do servidor");
        })
        .catch(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
          }
          if (errorEl) {
            errorEl.textContent = "Não foi possível registrar sua solicitação no momento. Verifique sua conexão e tente novamente em instantes.";
            errorEl.hidden = false;
          }
        });
    });
  });
})();
