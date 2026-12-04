/**
 * For Minal — Single-Page Interactive Apology Experience
 * State-managed 4-scene flow with smooth transitions, cuteness meter,
 * interactive heart cards, and animated envelope letter.
 */

(() => {
  "use strict";

  // ------------------------------------------------------------------------
  // State & Motion Preference
  // ------------------------------------------------------------------------
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const state = {
    currentScene: 1,
    isTransitioning: false,
    meterRafId: null,
    revealedHearts: new Set(),
    envelopeOpened: false,
  };

  // ------------------------------------------------------------------------
  // DOM References
  // ------------------------------------------------------------------------
  const scenes = {
    1: document.getElementById("scene-1"),
    2: document.getElementById("scene-2"),
    3: document.getElementById("scene-3"),
    4: document.getElementById("scene-4"),
  };

  const progressDots = document.querySelectorAll(".progress-dots .dot");
  const floatingLayer = document.getElementById("floatingLayer");

  // Scene 1
  const btnStartChat = document.getElementById("btnStartChat");

  // Scene 2
  const meterValue = document.getElementById("meterValue");
  const meterTrack = document.getElementById("meterTrack");
  const meterFill = document.getElementById("meterFill");
  const warningBanner = document.getElementById("warningBanner");
  const btnContinue = document.getElementById("btnContinue");

  // Scene 3
  const heartCards = document.querySelectorAll(".heart-card");
  const heartsCount = document.getElementById("heartsCount");
  const btnSeeMore = document.getElementById("btnSeeMore");

  // Scene 4
  const envelopeWrapper = document.getElementById("envelopeWrapper");
  const btnOpenEnvelope = document.getElementById("btnOpenEnvelope");
  const letterPaper = document.getElementById("letterPaper");
  const btnReplay = document.getElementById("btnReplay");

  // ------------------------------------------------------------------------
  // Ambient Floating Hearts & Sparkles
  // ------------------------------------------------------------------------
  function startAmbientParticles() {
    if (prefersReducedMotion || !floatingLayer) return;

    const symbols = ["♡", "♥", "✦", "✧", "˚"];
    const colors = ["#ff9ebb", "#ffb3c6", "#cbb4ef", "#f284a8"];

    function spawnParticle() {
      const el = document.createElement("span");
      el.className = "floating-particle";
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.left = `${Math.random() * 94 + 3}%`;
      el.style.fontSize = `${Math.random() * 10 + 11}px`;
      el.style.color = colors[Math.floor(Math.random() * colors.length)];
      el.style.setProperty("--drift-x", `${(Math.random() - 0.5) * 50}px`);
      el.style.setProperty("--rot", `${(Math.random() - 0.5) * 40}deg`);

      const duration = Math.random() * 5 + 7; // 7s - 12s
      el.style.animationDuration = `${duration}s`;

      floatingLayer.appendChild(el);
      window.setTimeout(() => {
        el.remove();
      }, duration * 1000 + 200);
    }

    // Seed a few particles immediately, then spawn gently
    for (let i = 0; i < 5; i += 1) {
      window.setTimeout(spawnParticle, i * 350);
    }
    window.setInterval(spawnParticle, 1100);
  }

  // ------------------------------------------------------------------------
  // Scene Navigation & Progress Dots
  // ------------------------------------------------------------------------
  function updateProgressDots(activeStep) {
    progressDots.forEach((dot) => {
      const step = Number(dot.dataset.step);
      dot.classList.toggle("is-active", step === activeStep);
      dot.classList.toggle("is-done", step < activeStep);
    });
  }

  function goToScene(targetStep) {
    if (state.isTransitioning || targetStep === state.currentScene) return;

    const currentEl = scenes[state.currentScene];
    const nextEl = scenes[targetStep];
    if (!currentEl || !nextEl) return;

    state.isTransitioning = true;
    currentEl.classList.remove("is-active");
    currentEl.classList.add("is-leaving");

    const leaveDelay = prefersReducedMotion ? 20 : 320;

    window.setTimeout(() => {
      currentEl.hidden = true;
      currentEl.classList.remove("is-leaving");

      nextEl.hidden = false;
      // Force reflow so enter transition triggers cleanly
      void nextEl.offsetWidth;
      nextEl.classList.add("is-active");

      state.currentScene = targetStep;
      state.isTransitioning = false;
      updateProgressDots(targetStep);

      if (targetStep === 2) {
        runCutenessMeter();
      }
    }, leaveDelay);
  }

  // ------------------------------------------------------------------------
  // Scene 2: Cuteness Meter (0% -> 120%)
  // ------------------------------------------------------------------------
  function resetCutenessMeter() {
    if (state.meterRafId) {
      cancelAnimationFrame(state.meterRafId);
      state.meterRafId = null;
    }
    meterValue.textContent = "0%";
    meterValue.classList.remove("is-overloaded");
    meterFill.style.width = "0%";
    meterFill.classList.remove("is-overloaded");
    meterTrack.setAttribute("aria-valuenow", "0");
    warningBanner.classList.remove("is-visible");
    warningBanner.setAttribute("aria-hidden", "true");
    btnContinue.classList.add("is-hidden");
  }

  function completeCutenessMeter() {
    meterValue.textContent = "120%";
    meterValue.classList.add("is-overloaded");
    meterFill.style.width = "100%";
    meterFill.classList.add("is-overloaded");
    meterTrack.setAttribute("aria-valuenow", "120");

    warningBanner.classList.add("is-visible");
    warningBanner.setAttribute("aria-hidden", "false");
    btnContinue.classList.remove("is-hidden");
  }

  function runCutenessMeter() {
    resetCutenessMeter();

    if (prefersReducedMotion) {
      completeCutenessMeter();
      return;
    }

    const duration = 2300; // ms
    const targetValue = 120;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * targetValue);

      meterValue.textContent = `${current}%`;
      meterFill.style.width = `${(current / targetValue) * 100}%`;
      meterTrack.setAttribute("aria-valuenow", String(current));

      if (current >= 100) {
        meterFill.classList.add("is-overloaded");
      }

      if (progress < 1) {
        state.meterRafId = requestAnimationFrame(step);
      } else {
        state.meterRafId = null;
        completeCutenessMeter();
      }
    }

    state.meterRafId = requestAnimationFrame(step);
  }

  // ------------------------------------------------------------------------
  // Scene 3: Three Interactive Heart Cards
  // ------------------------------------------------------------------------
  function handleHeartCardClick(card) {
    const heartId = card.dataset.heart;
    if (state.revealedHearts.has(heartId)) return;

    state.revealedHearts.add(heartId);
    card.classList.add("is-revealed");
    card.setAttribute("aria-expanded", "true");

    heartsCount.textContent = String(state.revealedHearts.size);

    if (state.revealedHearts.size === heartCards.length) {
      btnSeeMore.classList.remove("is-hidden");
    }
  }

  function resetHeartCards() {
    state.revealedHearts.clear();
    heartsCount.textContent = "0";
    heartCards.forEach((card) => {
      card.classList.remove("is-revealed");
      card.setAttribute("aria-expanded", "false");
    });
    btnSeeMore.classList.add("is-hidden");
  }

  // ------------------------------------------------------------------------
  // Scene 4: Handcrafted Envelope & Letter Reveal
  // ------------------------------------------------------------------------
  function openEnvelope() {
    if (state.envelopeOpened) return;
    state.envelopeOpened = true;

    envelopeWrapper.classList.add("is-opening");

    const revealDelay = prefersReducedMotion ? 40 : 850;
    window.setTimeout(() => {
      envelopeWrapper.classList.add("is-hidden-stage");
      letterPaper.classList.add("is-visible");
      letterPaper.setAttribute("aria-hidden", "false");

      // Trigger fade/slide-in on next frame
      requestAnimationFrame(() => {
        letterPaper.classList.add("is-shown");
        btnReplay.classList.remove("is-hidden");
      });
    }, revealDelay);
  }

  function resetEnvelope() {
    state.envelopeOpened = false;
    envelopeWrapper.classList.remove("is-opening", "is-hidden-stage");
    letterPaper.classList.remove("is-visible", "is-shown");
    letterPaper.setAttribute("aria-hidden", "true");
    btnReplay.classList.add("is-hidden");
  }

  // ------------------------------------------------------------------------
  // Replay All Scenes
  // ------------------------------------------------------------------------
  function replayExperience() {
    resetCutenessMeter();
    resetHeartCards();
    resetEnvelope();
    goToScene(1);
  }

  // ------------------------------------------------------------------------
  // Event Listeners
  // ------------------------------------------------------------------------
  btnStartChat.addEventListener("click", () => goToScene(2));
  btnContinue.addEventListener("click", () => goToScene(3));

  heartCards.forEach((card) => {
    card.addEventListener("click", () => handleHeartCardClick(card));
  });

  btnSeeMore.addEventListener("click", () => goToScene(4));
  btnOpenEnvelope.addEventListener("click", openEnvelope);
  btnReplay.addEventListener("click", replayExperience);

  // Initialize ambient particles
  startAmbientParticles();
})();
