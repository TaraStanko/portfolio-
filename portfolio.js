const gallery = document.querySelector(".gallery");
const template = document.querySelector("#project-cards");
const categories = [...document.querySelectorAll("[data-category]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function startAsciiBackground(frames) {
  const canvas = document.querySelector(".portfolio-ascii");
  const context = canvas.getContext("2d");
  if (!context) return;

  const glyphs = " .:;irsXA253hMHGS#9B&@";
  const columns = 80;
  const rows = 96;
  const frameSize = columns * rows;
  const frameCount = frames.length / frameSize;
  const frameDuration = 30;
  const cellWidth = 7;
  const cellHeight = 11;
  const phases = [18, 36, 64];
  const ripples = [];
  const rippleDuration = 760;
  const rippleWidth = 100;
  const rippleSpeed = 0.48;
  const glyphAtlas = document.createElement("canvas");
  glyphAtlas.width = glyphs.length * cellWidth;
  glyphAtlas.height = cellHeight;
  const atlasContext = glyphAtlas.getContext("2d");
  atlasContext.font = "11px Consolas, monospace";
  atlasContext.textBaseline = "top";
  atlasContext.fillStyle = "#d2d2d2";
  for (let index = 1; index < glyphs.length; index++) {
    atlasContext.fillText(glyphs[index], index * cellWidth, 0, cellWidth);
  }

  let animation;
  let startTime;
  let previousFrame = -1;
  let lastRipple;

  document.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reducedMotion.matches || canvas.hidden) return;
    const bounds = canvas.getBoundingClientRect();
    const scale = Math.max(bounds.width / canvas.width, bounds.height / canvas.height);
    const x = (event.clientX - bounds.left - bounds.width / 2) / scale + canvas.width / 2;
    const y = (event.clientY - bounds.top - bounds.height / 2) / scale + canvas.height / 2;
    const time = performance.now();
    if (lastRipple && (time - lastRipple.time < 65 ||
        Math.hypot(x - lastRipple.x, y - lastRipple.y) < 24)) return;

    lastRipple = { x, y, time };
    ripples.push(lastRipple);
    if (ripples.length > 8) ripples.shift();
  }, { passive: true });

  function render(time) {
    startTime ??= time;
    const frame = Math.floor((time - startTime) / frameDuration) % frameCount;
    if (frame !== previousFrame) {
      while (ripples.length && time - ripples[0].time >= rippleDuration) ripples.shift();
      const waves = ripples.map(ripple => {
        const age = Math.max(0, time - ripple.time);
        const radius = age * rippleSpeed;
        return {
          x: ripple.x,
          y: ripple.y,
          radius,
          reach: radius + rippleWidth,
          strength: 14 * (1 - age / rippleDuration)
        };
      });
      context.clearRect(0, 0, canvas.width, canvas.height);
      phases.forEach((phase, panel) => {
        const offset = ((frame + phase) % frameCount) * frameSize;
        for (let cell = 0; cell < frameSize; cell++) {
          const glyph = frames.charCodeAt(offset + cell);
          if (!glyph) continue;
          const x = (panel * columns + cell % columns) * cellWidth;
          const y = Math.floor(cell / columns) * cellHeight;
          let shiftX = 0;
          let shiftY = 0;
          for (const wave of waves) {
            const dx = x + cellWidth / 2 - wave.x;
            const dy = y + cellHeight / 2 - wave.y;
            if (Math.abs(dx) >= wave.reach || Math.abs(dy) >= wave.reach) continue;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const phase = (distance - wave.radius) / rippleWidth;
            if (Math.abs(phase) >= 1 || distance < 1) continue;
            const shift = wave.strength * Math.sin(phase * Math.PI) * (1 - Math.abs(phase));
            shiftX += shift * dx / distance;
            shiftY += shift * dy / distance;
          }
          context.drawImage(glyphAtlas, glyph * cellWidth, 0, cellWidth, cellHeight,
            x + Math.round(shiftX), y + Math.round(shiftY), cellWidth, cellHeight);
        }
      });
      previousFrame = frame;
      canvas.hidden = false;
    }
    animation = requestAnimationFrame(render);
  }

  function updateMotion() {
    cancelAnimationFrame(animation);
    startTime = undefined;
    previousFrame = -1;
    ripples.length = 0;
    lastRipple = undefined;
    canvas.hidden = true;
    if (!reducedMotion.matches) animation = requestAnimationFrame(render);
  }

  reducedMotion.addEventListener("change", updateMotion);
  updateMotion();
}

if (typeof asciiMotionFrames !== "undefined") startAsciiBackground(asciiMotionFrames);

const groups = categories.map(button => {
  const group = document.createElement("div");
  group.className = "project-group";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", button.textContent);
  group.append(template.content.cloneNode(true));
  gallery.append(group);
  return group;
});

function copyGroups() {
  return groups.map(group => {
    const copy = group.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    return copy;
  });
}

gallery.prepend(...copyGroups());
const trailingGroups = copyGroups();
gallery.append(...trailingGroups);
let trailingCopies = 1;

function selectCategory(index) {
  categories.forEach((button, position) => {
    button.setAttribute("aria-pressed", String(position === index));
  });
}

function galleryStart() {
  return gallery.getBoundingClientRect().left + parseFloat(getComputedStyle(gallery).paddingInlineStart);
}

function groupPosition(group) {
  return gallery.scrollLeft + group.getBoundingClientRect().left - galleryStart();
}

function loopLength() {
  return groupPosition(trailingGroups[0]) - groupPosition(groups[0]);
}

function wrapPosition(position) {
  const start = groupPosition(groups[0]);
  const length = loopLength();
  if (length <= 0 || (position >= start && position < start + length)) return position;
  return start + (((position - start) % length + length) % length);
}

function goToCategory(index) {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  scrollTarget = gallery.scrollLeft;
  selectCategory(index);
  gallery.scrollTo({
    left: groupPosition(groups[index]),
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
}

categories.forEach((button, index) => {
  button.addEventListener("click", () => goToCategory(index));
});

gallery.addEventListener("scroll", () => {
  const current = gallery.scrollLeft;
  const wrapped = wrapPosition(current);
  if (wrapped !== current) {
    if (scrollFrame) scrollTarget += wrapped - current;
    gallery.scrollLeft = wrapped;
  }
  const start = galleryStart();
  const index = groups.findLastIndex(group => group.getBoundingClientRect().left <= start + 2);
  selectCategory(Math.max(0, index));
});

let scrollFrame = 0;
let scrollTarget = 0;
let previousFrame = 0;

function fillLoop() {
  const length = loopLength();
  if (length <= 0) return;
  const needed = Math.ceil(gallery.clientWidth / length);
  while (trailingCopies < needed) {
    gallery.append(...copyGroups());
    trailingCopies++;
  }
}

fillLoop();
gallery.scrollLeft = groupPosition(groups[0]);
new ResizeObserver(fillLoop).observe(gallery);

function animateScroll(time) {
  const current = gallery.scrollLeft;
  const distance = scrollTarget - current;
  if (Math.abs(distance) <= 1) {
    gallery.scrollLeft = Math.round(scrollTarget);
    scrollFrame = 0;
    return;
  }

  const elapsed = Math.min(time - previousFrame, 32);
  const step = Math.min(Math.abs(distance), 0.65 * elapsed);
  gallery.scrollLeft = current + Math.sign(distance) * Math.max(1, step);
  previousFrame = time;
  scrollFrame = requestAnimationFrame(animateScroll);
}

function scrollProjects(delta) {
  const current = gallery.scrollLeft;
  if ((!scrollFrame && Math.abs(scrollTarget - current) > 1) ||
      (scrollFrame && Math.sign(delta) !== Math.sign(scrollTarget - current))) {
    scrollTarget = current;
  }
  const next = scrollTarget + delta;
  scrollTarget = Math.min(current + 180, Math.max(current - 180, next));

  if (reducedMotion.matches) {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    gallery.scrollLeft = Math.round(scrollTarget);
  } else if (!scrollFrame && Math.abs(scrollTarget - current) >= 0.5) {
    gallery.scrollLeft = current;
    previousFrame = performance.now();
    scrollFrame = requestAnimationFrame(animateScroll);
  }
}

document.addEventListener("wheel", event => {
  if (event.ctrlKey || event.defaultPrevented) return;
  const horizontal = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
  const delta = horizontal ? event.deltaX : event.deltaY;
  if (!delta) return;
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
  event.preventDefault();
  scrollProjects(delta * scale * 0.55);
}, { passive: false });

let swipe;

document.addEventListener("touchstart", event => {
  const [touch] = event.touches;
  swipe = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, axis: null } : null;
}, { passive: true });

document.addEventListener("touchmove", event => {
  if (!swipe || event.touches.length !== 1) return;
  const [touch] = event.touches;
  const x = swipe.x - touch.clientX;
  if (!swipe.axis) {
    const y = swipe.y - touch.clientY;
    if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
    swipe.axis = Math.abs(x) > Math.abs(y) ? "x" : "y";
  }
  if (swipe.axis !== "x" || !event.cancelable) return;
  event.preventDefault();
  scrollProjects(x * 0.8);
  swipe.x = touch.clientX;
}, { passive: false });

const contact = document.querySelector(".contact");
const toggle = document.querySelector(".contact-toggle");
const panel = document.querySelector(".contact-panel");
let contactReset;

function setContactState(state) {
  clearTimeout(contactReset);
  const open = state !== "default";
  contact.dataset.state = state;
  toggle.setAttribute("aria-expanded", String(open));
  panel.inert = !open;
}

contact.addEventListener("pointerenter", event => {
  if (event.pointerType === "mouse" && contact.dataset.state === "default") setContactState("hovered");
});

contact.addEventListener("pointerleave", event => {
  if (event.pointerType === "mouse" && contact.dataset.state === "hovered" &&
      !panel.contains(document.activeElement)) setContactState("default");
});

contact.addEventListener("click", event => {
  const mouse = event.pointerType === "mouse";
  if (toggle.contains(event.target) && !mouse && contact.dataset.state !== "default") {
    setContactState("default");
    return;
  }

  setContactState("clicked");
  contactReset = setTimeout(() => {
    const keepOpen = !mouse || contact.matches(":hover") || panel.contains(document.activeElement);
    setContactState(keepOpen ? "hovered" : "default");
  }, 450);
});

document.addEventListener("pointerdown", event => {
  if (!contact.contains(event.target)) setContactState("default");
});

contact.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  setContactState("default");
  toggle.focus();
});
