/**
 * AnimateBox.dev — Orbiting Text (HTML/JS)
 * https://animatebox.dev
 *
 * Words fitted to a circular path that spin continuously.
 * Hover can speed up, pause, or scale the ring. Zero dependencies.
 *
 * © AnimateBox.dev — free / licensed use per product terms.
 */

const MAX_WORDS = 10;
const DEFAULT_WORDS = ["ORBITING", "TEXT"];
const DEFAULT_SEPARATOR = "⁕";
const MIN_LETTER_SPACING = 0;

const DEFAULTS = {
  /** Words laid around the ring (max 10) */
  words: DEFAULT_WORDS,
  /** Glyph between words */
  separator: DEFAULT_SEPARATOR,
  /** Target ring diameter in px */
  diameter: 320,
  /** Text color */
  color: "#f3f1ec",
  fontFamily: '"DM Sans", "Avenir Next", "Segoe UI", sans-serif',
  fontSize: 24,
  fontWeight: 700,
  letterSpacing: "0.02em",
  /** Seconds per full rotation */
  duration: 20,
  /** Delay before spin starts (seconds) */
  delay: 0,
  /** Hover behavior: "speed" | "pause" | "scale" | null */
  onHover: "speed",
  /** Scale target when onHover is "scale" */
  hoverScale: 0.8,
  /** Seconds per full rotation while hovered (1–8) */
  hoverSpeed: 5,
};

/**
 * @param {unknown} v
 * @param {number} fallback
 */
function toNum(v, fallback) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    const m = parseFloat(v);
    if (Number.isFinite(m)) return m;
  }
  return fallback;
}

/**
 * @param {unknown} fontSize
 */
function parseFontSizePx(fontSize) {
  return toNum(fontSize, 24);
}

/**
 * @param {unknown} letterSpacing
 * @param {number} fontSizePx
 */
function parseLetterSpacingPx(letterSpacing, fontSizePx) {
  if (typeof letterSpacing === "number") return letterSpacing;
  if (typeof letterSpacing !== "string" || letterSpacing.length === 0) return 0;
  if (letterSpacing.endsWith("em")) {
    const em = Number.parseFloat(letterSpacing);
    return Number.isFinite(em) ? em * fontSizePx : 0;
  }
  return toNum(letterSpacing, 0);
}

/**
 * @param {unknown} fontWeight
 */
function parseFontWeight(fontWeight) {
  if (typeof fontWeight === "number") return String(fontWeight);
  if (typeof fontWeight === "string" && fontWeight.length > 0) return fontWeight;
  return "700";
}

/**
 * @param {unknown} fontFamily
 */
function parseFontFamily(fontFamily) {
  if (typeof fontFamily === "string" && fontFamily.length > 0) {
    return (
      fontFamily.split(",")[0]?.trim().replace(/['"]/g, "") || "sans-serif"
    );
  }
  return "sans-serif";
}

/**
 * @param {string[] | undefined} words
 */
function cleanWords(words) {
  const cleaned = (words ?? [])
    .map((word) => String(word).trim())
    .filter(Boolean)
    .slice(0, MAX_WORDS);
  return cleaned.length > 0 ? cleaned : [...DEFAULT_WORDS];
}

/**
 * @param {string[]} words
 * @param {string} separator
 */
function buildSegment(words, separator) {
  const glyph =
    (separator && separator.length > 0 ? separator : DEFAULT_SEPARATOR).trim() ||
    DEFAULT_SEPARATOR;
  return `${words.join(` ${glyph} `)} ${glyph} `;
}

/**
 * @param {string[]} letters
 * @param {number} fontSizePx
 * @param {string} fontWeight
 * @param {string} fontFamily
 */
function measureGlyphWidths(letters, fontSizePx, fontWeight, fontFamily) {
  if (letters.length === 0) return [];

  if (typeof document === "undefined") {
    return letters.map((letter) =>
      letter === " " ? fontSizePx * 0.35 : fontSizePx * 0.55
    );
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    return letters.map((letter) =>
      letter === " " ? fontSizePx * 0.35 : fontSizePx * 0.55
    );
  }

  context.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
  return letters.map((letter) => {
    const glyph = letter === " " ? "\u00A0" : letter;
    return context.measureText(glyph).width;
  });
}

/**
 * @param {string[]} letters
 * @param {number} fontSizePx
 * @param {string} fontWeight
 * @param {string} fontFamily
 */
function measureGlyphWidth(letters, fontSizePx, fontWeight, fontFamily) {
  return measureGlyphWidths(letters, fontSizePx, fontWeight, fontFamily).reduce(
    (sum, width) => sum + width,
    0
  );
}

/**
 * @param {string[]} letters
 * @param {number} fontSizePx
 * @param {string} fontWeight
 * @param {string} fontFamily
 * @param {number} letterSpacingPx
 */
function measureArcLength(
  letters,
  fontSizePx,
  fontWeight,
  fontFamily,
  letterSpacingPx
) {
  if (letters.length === 0) return 0;
  return (
    measureGlyphWidth(letters, fontSizePx, fontWeight, fontFamily) +
    letterSpacingPx * letters.length
  );
}

/**
 * Fit words onto a circle: repeat the segment to cover the circumference,
 * then expand/compress letter-spacing within limits.
 * @param {string[]} words
 * @param {string} separator
 * @param {number} circumference
 * @param {number} fontSizePx
 * @param {string} fontWeight
 * @param {string} fontFamily
 * @param {number} preferredLetterSpacing
 */
function buildFittedCircleText(
  words,
  separator,
  circumference,
  fontSizePx,
  fontWeight,
  fontFamily,
  preferredLetterSpacing
) {
  const preferred = Math.max(MIN_LETTER_SPACING, preferredLetterSpacing);
  const segment = buildSegment(words, separator);
  const segmentLetters = Array.from(segment);

  if (segmentLetters.length === 0 || circumference <= 0) {
    return {
      letters: /** @type {string[]} */ ([]),
      letterSpacingPx: preferred,
      content: "",
      angles: /** @type {number[]} */ ([]),
    };
  }

  const segmentAtPreferred = measureArcLength(
    segmentLetters,
    fontSizePx,
    fontWeight,
    fontFamily,
    preferred
  );

  let repeats = Math.max(
    1,
    Math.ceil(circumference / Math.max(segmentAtPreferred, 1))
  );
  repeats = Math.min(repeats, 48);

  /**
   * @param {number} glyphTotal
   * @param {number} count
   */
  const solveSpacing = (glyphTotal, count) => {
    if (count <= 0) return preferred;
    return (circumference - glyphTotal) / count;
  };

  let content = segment.repeat(repeats);
  let letters = Array.from(content);
  let glyphWidth = measureGlyphWidth(
    letters,
    fontSizePx,
    fontWeight,
    fontFamily
  );
  let letterSpacingPx = solveSpacing(glyphWidth, letters.length);

  while (letterSpacingPx < preferred && repeats > 1) {
    repeats -= 1;
    content = segment.repeat(repeats);
    letters = Array.from(content);
    glyphWidth = measureGlyphWidth(
      letters,
      fontSizePx,
      fontWeight,
      fontFamily
    );
    letterSpacingPx = solveSpacing(glyphWidth, letters.length);
  }

  if (letterSpacingPx < preferred) {
    letterSpacingPx = Math.max(MIN_LETTER_SPACING, letterSpacingPx);
  }

  const stretchLimit = Math.max(preferred * 2.5, fontSizePx * 0.75);
  while (letterSpacingPx > stretchLimit && repeats < 48) {
    const nextRepeats = repeats + 1;
    const nextContent = segment.repeat(nextRepeats);
    const nextLetters = Array.from(nextContent);
    const nextGlyphs = measureGlyphWidth(
      nextLetters,
      fontSizePx,
      fontWeight,
      fontFamily
    );
    const nextSpacing = solveSpacing(nextGlyphs, nextLetters.length);
    if (nextSpacing < preferred) break;
    repeats = nextRepeats;
    content = nextContent;
    letters = nextLetters;
    glyphWidth = nextGlyphs;
    letterSpacingPx = nextSpacing;
  }

  const widths = measureGlyphWidths(
    letters,
    fontSizePx,
    fontWeight,
    fontFamily
  );
  const totalArc =
    widths.reduce((sum, width) => sum + width, 0) +
    letterSpacingPx * letters.length;

  /** @type {number[]} */
  const angles = [];
  let cursor = 0;
  for (let i = 0; i < letters.length; i += 1) {
    const width = widths[i] ?? 0;
    const center = cursor + width / 2;
    angles.push(totalArc > 0 ? (center / totalArc) * 360 : 0);
    cursor += width + letterSpacingPx;
  }

  return { letters, letterSpacingPx, content, angles };
}

/**
 * @param {number} durationSec
 */
function degreesPerSecond(durationSec) {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  return 360 / durationSec;
}

/**
 * @param {unknown} hoverSpeed
 */
function resolveHoverDuration(hoverSpeed) {
  const n = toNum(hoverSpeed, 5);
  return Math.min(8, Math.max(1, n));
}

/**
 * Soft spring toward a scale target (damping ~20, stiffness ~300).
 * @param {number} current
 * @param {number} target
 * @param {number} velocity
 * @param {number} dt
 */
function springStep(current, target, velocity, dt) {
  const stiffness = 300;
  const damping = 20;
  const force = -stiffness * (current - target) - damping * velocity;
  const nextVelocity = velocity + force * dt;
  const next = current + nextVelocity * dt;
  return { value: next, velocity: nextVelocity };
}

/**
 * @param {HTMLElement | string} target
 * @param {Partial<typeof DEFAULTS>} options
 * @returns {{
 *   destroy: () => void;
 *   setOptions: (next: object) => void;
 *   setHover: (active: boolean) => void;
 * }}
 */
function createOrbitingText(target, options = {}) {
  const root =
    typeof target === "string" ? document.querySelector(target) : target;
  if (!root) throw new Error("createOrbitingText: root element not found");

  const opts = { ...DEFAULTS, ...options };
  let destroyed = false;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  root.classList.add("ab-orbiting-text");
  root.dataset.animatebox = "orbiting-text";
  root.dataset.abBrand = "AnimateBox.dev";
  root.dataset.reduced = reducedMotion ? "true" : "false";
  root.dataset.interactive = reducedMotion ? "false" : "true";

  const ring = document.createElement("div");
  ring.className = "ab-orbiting-text__ring";

  const spin = document.createElement("div");
  spin.className = "ab-orbiting-text__spin";
  spin.setAttribute("aria-hidden", "true");

  const sr = document.createElement("span");
  sr.className = "ab-orbiting-text__sr";

  ring.appendChild(spin);
  ring.appendChild(sr);
  root.appendChild(ring);

  let rotation = 0;
  let scale = 1;
  let scaleVelocity = 0;
  let scaleTarget = 1;
  let spinRate = 0;
  let paused = false;
  let delayUntil = 0;
  let raf = 0;
  let lastTs = 0;
  /** @type {number} */
  let frameW = 0;
  /** @type {number} */
  let frameH = 0;
  /** @type {ResizeObserver | null} */
  let resizeObserver = null;

  /**
   * @param {typeof DEFAULTS} o
   */
  function applyTheme(o) {
    const diameter = Math.max(100, toNum(o.diameter, 320));
    root.style.setProperty("--ab-orbit-color", String(o.color));
    root.style.setProperty("--ab-orbit-font", String(o.fontFamily));
    root.style.setProperty(
      "--ab-orbit-size",
      `${parseFontSizePx(o.fontSize)}px`
    );
    root.style.setProperty("--ab-orbit-weight", String(o.fontWeight));
    root.style.setProperty("--ab-orbit-tracking", String(o.letterSpacing));
    root.style.setProperty("--ab-orbit-diameter", `${diameter}px`);
  }

  function syncSpinTransform() {
    spin.style.transform = `rotate(${rotation}deg) scale(${scale})`;
  }

  function rebuildLetters() {
    const safeDiameter = Math.max(100, toNum(opts.diameter, 320));
    const fontSizePx = parseFontSizePx(opts.fontSize);
    const preferredLetterSpacing = parseLetterSpacingPx(
      opts.letterSpacing,
      fontSizePx
    );
    const fontWeight = parseFontWeight(opts.fontWeight);
    const fontFamily = parseFontFamily(opts.fontFamily);

    const maxFrame =
      frameW > 0 && frameH > 0 ? Math.min(frameW, frameH) : safeDiameter;
    const ringSize =
      maxFrame > 0 ? Math.min(safeDiameter, maxFrame) : safeDiameter;
    const radius = Math.max(8, ringSize / 2 - fontSizePx * 0.55);
    const circumference = 2 * Math.PI * radius;

    root.style.setProperty("--ab-orbit-ring", `${ringSize}px`);

    const wordList = cleanWords(
      /** @type {string[]} */ (Array.isArray(opts.words) ? opts.words : [])
    );
    const fitted = buildFittedCircleText(
      wordList,
      String(opts.separator ?? DEFAULT_SEPARATOR),
      circumference,
      fontSizePx,
      fontWeight,
      fontFamily,
      preferredLetterSpacing
    );

    spin.replaceChildren();
    spin.style.letterSpacing = `${fitted.letterSpacingPx}px`;

    fitted.letters.forEach((letter, i) => {
      const angle = fitted.angles[i] ?? 0;
      const rad = (angle * Math.PI) / 180;
      const x = radius * Math.cos(rad);
      const y = radius * Math.sin(rad);
      const transform = `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${angle + 90}deg)`;

      const span = document.createElement("span");
      span.className = "ab-orbiting-text__letter";
      span.setAttribute("aria-hidden", "true");
      span.textContent = letter === " " ? "\u00A0" : letter;
      span.style.transform = transform;
      spin.appendChild(span);
    });

    sr.textContent = fitted.content;
    root.setAttribute("aria-label", wordList.join(" "));
  }

  function resetSpinState() {
    const duration = toNum(opts.duration, 20);
    const delay = toNum(opts.delay, 0);

    if (reducedMotion || duration <= 0) {
      spinRate = 0;
      paused = true;
      delayUntil = 0;
      scaleTarget = 1;
      scale = 1;
      scaleVelocity = 0;
      syncSpinTransform();
      return;
    }

    paused = false;
    spinRate = degreesPerSecond(duration);
    delayUntil = delay > 0 ? performance.now() + delay * 1000 : 0;
    scaleTarget = 1;
    scaleVelocity = 0;
  }

  function applyHoverStart() {
    if (reducedMotion || !opts.onHover || toNum(opts.duration, 20) <= 0) return;

    const hoverDurationSec = resolveHoverDuration(opts.hoverSpeed);

    switch (opts.onHover) {
      case "speed":
        paused = false;
        spinRate = degreesPerSecond(hoverDurationSec);
        scaleTarget = 1;
        break;
      case "pause":
        paused = true;
        scaleTarget = 1;
        break;
      case "scale":
        paused = false;
        spinRate = degreesPerSecond(hoverDurationSec);
        scaleTarget = toNum(opts.hoverScale, 0.8);
        break;
      default:
        paused = false;
        spinRate = degreesPerSecond(toNum(opts.duration, 20));
        scaleTarget = 1;
    }
  }

  function applyHoverEnd() {
    if (reducedMotion || toNum(opts.duration, 20) <= 0) return;
    paused = false;
    spinRate = degreesPerSecond(toNum(opts.duration, 20));
    scaleTarget = 1;
  }

  /**
   * @param {number} ts
   */
  function tick(ts) {
    if (destroyed) return;
    raf = requestAnimationFrame(tick);

    const dtMs = lastTs > 0 ? Math.min(ts - lastTs, 64) : 16;
    lastTs = ts;
    const dt = dtMs / 1000;

    if (!paused && spinRate !== 0) {
      if (delayUntil > 0 && performance.now() < delayUntil) {
        /* waiting */
      } else {
        delayUntil = 0;
        rotation = (rotation + spinRate * dt) % 360;
        if (rotation < 0) rotation += 360;
      }
    }

    if (Math.abs(scale - scaleTarget) > 0.0005 || Math.abs(scaleVelocity) > 0.0005) {
      const next = springStep(scale, scaleTarget, scaleVelocity, dt);
      scale = next.value;
      scaleVelocity = next.velocity;
    } else {
      scale = scaleTarget;
      scaleVelocity = 0;
    }

    syncSpinTransform();
  }

  function onPointerEnter() {
    applyHoverStart();
  }

  function onPointerLeave() {
    applyHoverEnd();
  }

  function measureFrame() {
    frameW = Math.max(0, Math.floor(root.clientWidth));
    frameH = Math.max(0, Math.floor(root.clientHeight));
  }

  function rebuild() {
    applyTheme(opts);
    measureFrame();
    rebuildLetters();
    resetSpinState();
    syncSpinTransform();
  }

  measureFrame();
  rebuild();

  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      if (destroyed) return;
      const prevW = frameW;
      const prevH = frameH;
      measureFrame();
      if (frameW !== prevW || frameH !== prevH) {
        rebuildLetters();
      }
    });
    resizeObserver.observe(root);
  }

  ring.addEventListener("pointerenter", onPointerEnter);
  ring.addEventListener("pointerleave", onPointerLeave);

  lastTs = 0;
  raf = requestAnimationFrame(tick);

  return {
    /**
     * @param {Partial<typeof DEFAULTS>} next
     */
    setOptions(next = {}) {
      Object.assign(opts, next);
      rebuild();
    },
    /**
     * Script hover state (demo / record).
     * @param {boolean} active
     */
    setHover(active) {
      if (active) applyHoverStart();
      else applyHoverEnd();
    },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      raf = 0;
      ring.removeEventListener("pointerenter", onPointerEnter);
      ring.removeEventListener("pointerleave", onPointerLeave);
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      root.replaceChildren();
      root.classList.remove("ab-orbiting-text");
      root.removeAttribute("aria-label");
      root.style.removeProperty("--ab-orbit-color");
      root.style.removeProperty("--ab-orbit-font");
      root.style.removeProperty("--ab-orbit-size");
      root.style.removeProperty("--ab-orbit-weight");
      root.style.removeProperty("--ab-orbit-tracking");
      root.style.removeProperty("--ab-orbit-diameter");
      root.style.removeProperty("--ab-orbit-ring");
      delete root.dataset.animatebox;
      delete root.dataset.abBrand;
      delete root.dataset.reduced;
      delete root.dataset.interactive;
    },
  };
}

globalThis.createOrbitingText = createOrbitingText;
