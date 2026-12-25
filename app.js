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
  const musicToggleBtn = document.getElementById("music-toggle");
  const musicIconEl = document.getElementById("music-icon");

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
    if (typeof window.startChristmasSongIfAllowed === "function") {
      window.startChristmasSongIfAllowed();
    }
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

  /* =========================================================
     5. CHRISTMAS MUSIC-BOX PLAYER (WEB AUDIO API)
     ========================================================= */
  function initChristmasMusic() {
    if (!musicToggleBtn || !musicIconEl) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      musicToggleBtn.style.display = "none";
      return;
    }

    // [melodyMidi (0 = rest), durationInSeconds, optionalBassMidi]
    const b3 = 0.46; // 3/4 waltz beat (~130 BPM)
    const b4 = 0.44; // 4/4 cheerful beat (~136 BPM)
    const playlist = [
      // "We Wish You a Merry Christmas" (C Major)
      [67, b3, 48],
      [72, b3, 48], [72, b3 * 0.5], [74, b3 * 0.5], [72, b3 * 0.5], [71, b3 * 0.5],
      [69, b3, 53], [69, b3], [69, b3],
      [74, b3, 50], [74, b3 * 0.5], [76, b3 * 0.5], [74, b3 * 0.5], [72, b3 * 0.5],
      [71, b3, 55], [67, b3], [67, b3],
      [76, b3, 48], [76, b3 * 0.5], [77, b3 * 0.5], [76, b3 * 0.5], [74, b3 * 0.5],
      [72, b3, 57], [69, b3], [67, b3 * 0.5], [67, b3 * 0.5],
      [69, b3, 53], [74, b3, 55], [71, b3],
      [72, b3 * 2, 48], [0, b3],

      [67, b3],
      [72, b3, 48], [72, b3], [72, b3],
      [71, b3 * 2, 55], [71, b3],
      [72, b3, 57], [71, b3], [69, b3],
      [67, b3 * 2, 55], [74, b3],
      [76, b3, 48], [74, b3], [72, b3],
      [79, b3, 55], [67, b3], [67, b3 * 0.5], [67, b3 * 0.5],
      [69, b3, 53], [74, b3, 55], [71, b3],
      [72, b3 * 2, 48], [0, b3 * 1.4],

      // "Jingle Bells" Chorus (C Major)
      [76, b4, 48], [76, b4], [76, b4 * 2],
      [76, b4, 48], [76, b4], [76, b4 * 2],
      [76, b4, 48], [79, b4], [72, b4 * 1.5], [74, b4 * 0.5],
      [76, b4 * 4, 48],
      [77, b4, 53], [77, b4], [77, b4 * 1.5], [77, b4 * 0.5],
      [77, b4, 48], [76, b4], [76, b4], [76, b4 * 0.5], [76, b4 * 0.5],
      [76, b4, 55], [74, b4], [74, b4], [76, b4],
      [74, b4 * 2, 55], [79, b4 * 2],
      [76, b4, 48], [76, b4], [76, b4 * 2],
      [76, b4, 48], [76, b4], [76, b4 * 2],
      [76, b4, 48], [79, b4], [72, b4 * 1.5], [74, b4 * 0.5],
      [76, b4 * 4, 48],
      [77, b4, 53], [77, b4], [77, b4 * 1.5], [77, b4 * 0.5],
      [77, b4, 48], [76, b4], [76, b4], [76, b4 * 0.5], [76, b4 * 0.5],
      [79, b4, 55], [79, b4], [77, b4], [74, b4],
      [72, b4 * 3, 48], [0, b4 * 1.8],
    ];

    let ctx = null;
    let masterGain = null;
    let isPlaying = false;
    let userPaused = false;
    let noteIndex = 0;
    let nextNoteTime = 0;
    let schedulerTimer = null;

    function midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    function ensureContext() {
      if (ctx) return;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.28;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2600;

      const delay = ctx.createDelay();
      delay.delayTime.value = 0.22;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.18;

      filter.connect(masterGain);
      filter.connect(delay);
      delay.connect(delayFeedback);
      delayFeedback.connect(delay);
      delay.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Expose filter target
      masterGain._input = filter;
    }

    function playBell(midi, time, duration, volume, isBass) {
      if (!ctx || !masterGain || midi <= 0) return;
      const freq = midiToFreq(midi);

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc1.type = isBass ? "triangle" : "sine";
      osc1.frequency.setValueAtTime(freq, time);

      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 2, time);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = isBass ? 0.08 : 0.22;

      noteGain.gain.setValueAtTime(0.0001, time);
      noteGain.gain.linearRampToValueAtTime(volume, time + 0.015);
      noteGain.gain.exponentialRampToValueAtTime(0.0008, time + Math.max(duration * 1.15, 0.35));

      osc1.connect(noteGain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(noteGain);
      noteGain.connect(masterGain._input);

      osc1.start(time);
      osc2.start(time);
      const stopAt = time + Math.max(duration * 1.25, 0.45);
      osc1.stop(stopAt);
      osc2.stop(stopAt);
    }

    function scheduler() {
      if (!isPlaying || !ctx) return;
      while (nextNoteTime < ctx.currentTime + 0.18) {
        const [melody, dur, bass] = playlist[noteIndex];
        if (melody > 0) playBell(melody, nextNoteTime, dur, 0.34, false);
        if (bass) playBell(bass, nextNoteTime, dur * 2.2, 0.18, true);
        nextNoteTime += dur;
        noteIndex = (noteIndex + 1) % playlist.length;
      }
      schedulerTimer = setTimeout(scheduler, 60);
    }

    function updateButtonUI() {
      if (hasStartedOnce) {
        musicToggleBtn.classList.add("is-visible");
      }
      musicToggleBtn.classList.toggle("is-muted", !isPlaying);
      musicToggleBtn.setAttribute("aria-pressed", String(!isPlaying));
      musicToggleBtn.setAttribute("aria-label", isPlaying ? "Mute Christmas song" : "Unmute Christmas song");
      musicIconEl.textContent = isPlaying ? "🔊" : "🔇";
    }

    let hasStartedOnce = false;

    async function startMusic() {
      ensureContext();
      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch (_) {
          return;
        }
      }
      if (ctx.state !== "running" || isPlaying) return;
      hasStartedOnce = true;
      isPlaying = true;
      userPaused = false;
      nextNoteTime = ctx.currentTime + 0.05;
      updateButtonUI();
      scheduler();
    }

    function stopMusic(byUser) {
      isPlaying = false;
      if (byUser) userPaused = true;
      if (schedulerTimer) {
        clearTimeout(schedulerTimer);
        schedulerTimer = null;
      }
      if (ctx && ctx.state === "running") {
        ctx.suspend();
      }
      updateButtonUI();
    }

    musicToggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (isPlaying) {
        stopMusic(true);
      } else {
        startMusic();
      }
    });

    // Auto-start as soon as the browser permits (immediately if allowed, or on very first tap anywhere)
    function handleFirstInteraction(e) {
      if (e.target && musicToggleBtn.contains(e.target)) return;
      if (!userPaused && !isPlaying) {
        startMusic();
      }
    }

    document.addEventListener("pointerdown", handleFirstInteraction, { passive: true });
    document.addEventListener("keydown", handleFirstInteraction, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && isPlaying) {
        stopMusic(false);
      } else if (!document.hidden && !userPaused && hasStartedOnce) {
        startMusic();
      }
    });

    window.startChristmasSongIfAllowed = () => {
      if (!userPaused && !isPlaying) {
        startMusic();
      }
    };

    // Attempt immediate autoplay for browsers that permit it
    startMusic();
  }

  buildSpiralTree();
  initSparkleTree();
  scheduleNextAutoSwitch();
  initChristmasMusic();
})();
