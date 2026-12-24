(function () {
  const sparkleStage = document.getElementById("sparkle-tree-stage");
  const spiralStage = document.getElementById("spiral-tree-stage");
  const spiralContainer = document.getElementById("spiral-tree-3d");

  const envelope = document.getElementById("envelope");
  const openBtn = document.getElementById("open-btn");
  const closeBtn = document.getElementById("close-btn");
  const greetingCard = document.getElementById("greeting-card");

  const flyerZoomBtn = document.getElementById("flyer-zoom-btn");
  const lightbox = document.getElementById("flyer-lightbox");
  const lightboxClose = document.getElementById("lightbox-close");
  const shareBtn = document.getElementById("share-btn");
  const toastEl = document.getElementById("toast");

  let sparkleMasterTl = null;
  let openTransitionTimer = null;
  let autoSwitchTimer = null;
  let currentTree = "sparkle";

  /* =========================================================
     1. BUILD TREE #2 (3D Rotating Star Spiral)
     ========================================================= */
  function buildSpiralTree() {
    if (!spiralContainer) return;
    const totalStars = 200; // 2 arms * 100 stars
    const fragment = document.createDocumentFragment();

    for (let k = 0; k < totalStars; k++) {
      const i = Math.floor(k / 100);
      const j = k % 100;
      const rox = ((Math.random() * 0.4) - 0.2).toFixed(2);
      const roy = ((Math.random() * 0.4) - 0.2).toFixed(2);
      const roz = ((Math.random() * 0.4) - 0.2).toFixed(2);
      const sf = (0.5 + Math.random() * 0.5).toFixed(2);

      const star = document.createElement("div");
      star.className = "star-node";
      star.style.setProperty("--i", i);
      star.style.setProperty("--j", j);
      star.style.setProperty("--rox", rox);
      star.style.setProperty("--roy", roy);
      star.style.setProperty("--roz", roz);
      star.style.setProperty("--sf", sf);
      fragment.appendChild(star);
    }

    spiralContainer.appendChild(fragment);
  }

  /* =========================================================
     2. INITIALIZE TREE #1 (GSAP SVG Sparkle Drawing Tree)
     ========================================================= */
  function initSparkleTree() {
    const svg = document.querySelector("#sparkle-tree-stage .mainSVG");
    if (!svg) return;

    if (
      typeof gsap === "undefined" ||
      typeof MorphSVGPlugin === "undefined" ||
      typeof DrawSVGPlugin === "undefined" ||
      typeof MotionPathPlugin === "undefined" ||
      typeof Physics2DPlugin === "undefined"
    ) {
      svg.style.visibility = "visible";
      return;
    }

    const pluginsToRegister = [MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin, Physics2DPlugin];
    if (typeof RoughEase !== "undefined") {
      pluginsToRegister.push(RoughEase);
    }
    gsap.registerPlugin(...pluginsToRegister);

    MorphSVGPlugin.convertToPath("polygon");

    const sparkle = document.querySelector("#sparkle-tree-stage .sparkle");
    const colors = "#FFD166 #FFF3B0 #E63946 #2A9D8F #F4A261 #E8F6F8 #FFD166 #D91E2A".split(" ");
    const shapes = ["#star", "#circ", "#cross", "#heart"];
    const pool = [];
    let poolIdx = 0;
    let emitActive = true;
    const randScale = gsap.utils.random(0.5, 2.8, 0.001, true);

    function flicker(el) {
      gsap.killTweensOf(el, { opacity: true });
      gsap.fromTo(el, { opacity: 1 }, { duration: 0.08, opacity: Math.random(), repeat: -1 });
    }

    function emitParticle() {
      if (!emitActive) return;
      const p = pool[poolIdx];
      gsap.set(p, {
        x: gsap.getProperty(".pContainer", "x"),
        y: gsap.getProperty(".pContainer", "y"),
        scale: randScale(),
      });
      gsap.timeline().to(p, {
        duration: gsap.utils.random(0.6, 5.2),
        physics2D: {
          velocity: gsap.utils.random(-22, 22),
          angle: gsap.utils.random(-180, 180),
          gravity: gsap.utils.random(-5, 45),
        },
        scale: 0,
        rotation: gsap.utils.random(-120, 360),
        ease: "power1",
        onStart: flicker,
        onStartParams: [p],
      });
      poolIdx = poolIdx + 1 >= pool.length ? 0 : poolIdx + 1;
    }

    function getPoints(selector) {
      const pts = [];
      const raw = MotionPathPlugin.getRawPath(selector)[0];
      raw.forEach((_, idx) => {
        if (idx % 2) {
          pts.push({ x: raw[2 * idx], y: raw[2 * idx + 1] });
        }
      });
      return pts;
    }

    for (let a = 180; a > 0; a--) {
      const clone = document.querySelector(shapes[a % shapes.length]).cloneNode(true);
      svg.appendChild(clone);
      clone.setAttribute("fill", colors[a % colors.length]);
      clone.setAttribute("class", "particle");
      pool.push(clone);
      gsap.set(clone, { x: -100, y: -100, transformOrigin: "50% 50%" });
    }

    const bottomPts = getPoints(".treeBottomPath");

    function playAnimation() {
      if (sparkleMasterTl) {
        sparkleMasterTl.kill();
      }
      gsap.killTweensOf(pool);
      gsap.set(pool, { x: -100, y: -100, opacity: 1, scale: 1 });
      emitActive = true;

      gsap.set(svg, { visibility: "visible" });
      gsap.set(sparkle, { transformOrigin: "50% 50%", x: 0, y: -100, opacity: 1 });
      gsap.set(".pContainer", { x: 0, y: 0 });
      gsap.set(".treeStar", { scaleX: 1, scaleY: 1 });
      gsap.set(".treeStarOutline", { opacity: 0 });
      gsap.set([".treePathMask", ".treeBottomMask", ".treePotMask"], { drawSVG: "100%" });

      const motionTl = gsap.timeline({ onUpdate: emitParticle });
      motionTl
        .to(".pContainer, .sparkle", {
          duration: 6,
          motionPath: { path: ".treePath", autoRotate: false },
          ease: "linear",
        })
        .to(".pContainer, .sparkle", {
          duration: 1,
          onStart: function () {
            emitActive = false;
          },
          x: bottomPts[0].x,
          y: bottomPts[0].y,
        })
        .to(
          ".pContainer, .sparkle",
          {
            duration: 2,
            onStart: function () {
              emitActive = true;
            },
            motionPath: { path: ".treeBottomPath", autoRotate: false },
            ease: "linear",
          },
          "-=0"
        )
        .from(
          ".treeBottomMask",
          { duration: 2, drawSVG: "0% 0%", stroke: "#FFF", ease: "linear" },
          "-=2"
        );

      sparkleMasterTl = gsap.timeline({ delay: 0.1 });
      sparkleMasterTl
        .from([".treePathMask", ".treePotMask"], {
          drawSVG: "0% 0%",
          stroke: "#FFF",
          stagger: { each: 6 },
          duration: gsap.utils.wrap([6, 1, 2]),
          ease: "linear",
        })
        .from(
          ".treeStar",
          {
            duration: 3,
            scaleY: 0,
            scaleX: 0.15,
            transformOrigin: "50% 50%",
            ease: "elastic(1,0.5)",
          },
          "-=4"
        )
        .to(
          ".sparkle",
          {
            duration: 2.5,
            opacity: 0,
            ease: "rough({strength: 2, points: 100, template: linear, taper: both, randomize: true, clamp: false})",
          },
          "-=0"
        )
        .to(
          ".treeStarOutline",
          {
            duration: 1,
            opacity: 1,
            ease: "rough({strength: 2, points: 16, template: linear, taper: none, randomize: true, clamp: false})",
          },
          "+=0.5"
        );

      sparkleMasterTl.add(motionTl, 0);
      sparkleMasterTl.timeScale(1.5);
    }

    playAnimation();
    window.replaySparkleTree = playAnimation;
  }

  /* =========================================================
     3. AUTOMATIC TREE SWITCHING & ENVELOPE STAGES
     ========================================================= */
  function setActiveTree(treeName) {
    currentTree = treeName;
    document.body.setAttribute("data-tree", treeName);
    sparkleStage.classList.toggle("is-active", treeName === "sparkle");
    spiralStage.classList.toggle("is-active", treeName === "spiral");

    if (treeName === "sparkle" && typeof window.replaySparkleTree === "function") {
      window.replaySparkleTree();
    }
  }

  function scheduleNextAutoSwitch() {
    if (autoSwitchTimer) clearTimeout(autoSwitchTimer);
    // Sparkle Tree draws + glows for 10s, then 3D Star Tree spins for 11s, automatically
    const durationMs = currentTree === "sparkle" ? 10000 : 11000;
    autoSwitchTimer = setTimeout(() => {
      const nextTree = currentTree === "sparkle" ? "spiral" : "sparkle";
      setActiveTree(nextTree);
      scheduleNextAutoSwitch();
    }, durationMs);
  }

  function openEnvelope() {
    if (openTransitionTimer) clearTimeout(openTransitionTimer);
    envelope.classList.add("open");
    envelope.classList.remove("close");

    openTransitionTimer = setTimeout(() => {
      document.body.setAttribute("data-stage", "opened");
      greetingCard.setAttribute("aria-hidden", "false");
      setActiveTree("spiral");
      scheduleNextAutoSwitch();
    }, 950);
  }

  function closeEnvelope() {
    if (openTransitionTimer) clearTimeout(openTransitionTimer);
    document.body.setAttribute("data-stage", "closed");
    greetingCard.setAttribute("aria-hidden", "true");
    envelope.classList.add("close");
    envelope.classList.remove("open");
    setActiveTree("sparkle");
    scheduleNextAutoSwitch();
  }

  /* =========================================================
     4. LIGHTBOX, SHARE & EVENT LISTENERS
     ========================================================= */
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    setTimeout(() => toastEl.classList.remove("is-visible"), 2600);
  }

  envelope.addEventListener("click", openEnvelope);
  envelope.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelope();
    }
  });
  openBtn.addEventListener("click", openEnvelope);
  closeBtn.addEventListener("click", closeEnvelope);

  flyerZoomBtn.addEventListener("click", () => {
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
  });

  lightboxClose.addEventListener("click", () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
  });

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) {
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
    }
  });

  shareBtn.addEventListener("click", async () => {
    const shareData = {
      title: "Merry Christmas from Khakha's Jollof!",
      text: "From our pot to your plate — unwrap your festive Christmas greeting from Khakha's Jollof!",
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (_) {
        // User cancelled share sheet
      }
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Greeting link copied — ready to paste in WhatsApp!");
      } catch (_) {
        showToast("Copy the URL from your browser bar to share!");
      }
    } else {
      showToast("Copy the URL from your browser bar to share!");
    }
  });

  buildSpiralTree();
  initSparkleTree();
  scheduleNextAutoSwitch();
})();
