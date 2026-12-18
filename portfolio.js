const gallery = document.querySelector(".gallery");
const template = document.querySelector("#project-cards");
const categories = [...document.querySelectorAll("[data-category]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const mailDialog = document.querySelector(".mail-dialog");
const addressRow = mailDialog.querySelector(".mail-address");
const addressText = addressRow.querySelector("span");
const recipient = addressText.textContent.trim();
const mailStatus = mailDialog.querySelector("output");
let copyReset;

function resetCopy() {
  clearTimeout(copyReset);
  addressRow.classList.remove("copied", "copy-reset");
  mailStatus.textContent = "";
}

mailDialog.querySelector(".mail-close").addEventListener("click", () => mailDialog.close());
mailDialog.addEventListener("close", resetCopy);
mailDialog.addEventListener("click", event => {
  if (event.target !== mailDialog) return;
  const rect = mailDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) mailDialog.close();
});

addressRow.addEventListener("pointerleave", () => addressRow.classList.remove("copy-reset"));
addressRow.querySelector("button").addEventListener("click", async () => {
  resetCopy();
  try {
    await navigator.clipboard.writeText(recipient);
  } catch {
    // Local previews and restricted browsers may lack the Clipboard API.
    const range = document.createRange();
    range.selectNodeContents(addressText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand("copy")) {
      mailStatus.textContent = "Copy the selected address manually.";
      return;
    }
    selection.removeAllRanges();
  }
  if (!mailDialog.open) return;
  addressRow.classList.add("copied");
  mailStatus.textContent = "Email copied";
  copyReset = setTimeout(() => {
    resetCopy();
    // Restore the idle appearance even if the pointer hasn't moved since the click.
    if (addressRow.matches(":hover")) addressRow.classList.add("copy-reset");
  }, 1800);
});

for (const link of mailDialog.querySelectorAll("[data-mail]")) {
  const gmail = link.dataset.mail === "gmail";
  const web = link.href;
  if (/Android/i.test(navigator.userAgent)) {
    const app = gmail ? "com.google.android.gm" : "com.microsoft.office.outlook";
    link.href = `intent:${recipient}#Intent;scheme=mailto;action=android.intent.action.SENDTO;package=${app};S.browser_fallback_url=${encodeURIComponent(web)};end`;
    link.target = "_self";
  } else if (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    link.href = (gmail ? "googlegmail:///co?to=" : "ms-outlook://compose?to=") + encodeURIComponent(recipient);
    link.target = "_self";
    link.addEventListener("click", () => {
      resetCopy();
      mailStatus.replaceChildren();
      const fallback = document.createElement("a");
      fallback.href = web;
      fallback.target = "_blank";
      fallback.rel = "noopener";
      fallback.textContent = "Open in browser instead";
      mailStatus.append(fallback);
    });
  }
}

document.querySelector(".email").addEventListener("click", () => mailDialog.showModal());

function startLocationGlow(label) {
  let frame;
  let last = -Infinity;
  const phase = Math.random() * Math.PI * 2;

  function drift(now) {
    frame = requestAnimationFrame(drift);
    if (now - last < 40) return;
    last = now;
    const t = now / 1000;
    // Overlapping waves vary speed and direction without abrupt random jumps.
    const x = 50 + 47 * Math.sin(t * .39 + phase)
      + 14 * Math.sin(t * .93) + 5 * Math.cos(t * 1.57 + phase);
    const y = 50 + 110 * Math.sin(t * .71) + 72 * Math.cos(t * 1.13 + phase);
    label.style.setProperty("--glow-x", x.toFixed(2) + "%");
    label.style.setProperty("--glow-y", y.toFixed(2) + "%");
    label.style.setProperty("--glow-radius", (6.6 + Math.sin(t * .83)).toFixed(2) + "em");
  }

  function update() {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      for (const key of ["x", "y", "radius"]) label.style.removeProperty("--glow-" + key);
    } else if (!document.hidden) {
      frame = requestAnimationFrame(drift);
    }
  }
  reducedMotion.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  update();
}

startLocationGlow(document.querySelector(".location span"));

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
  // scrollLeft can be rounded even when card widths are fractional.
  if (Math.abs(position - start) < 1) return position;
  if (Math.abs(position - start - length) < 1) return start;
  if (length <= 0 || (position >= start && position < start + length)) return position;
  return start + (((position - start) % length + length) % length);
}

let categoryTarget = null;

function goToCategory(index) {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  scrollTarget = gallery.scrollLeft;
  categoryTarget = index;
  selectCategory(index);
  gallery.scrollTo({
    left: groupPosition(groups[index]),
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
}

categories.forEach((button, index) => {
  button.addEventListener("click", () => goToCategory(index));
});

const handle = document.querySelector(".scroll");
const track = handle.parentElement;
let drag = null;
let progress = 0;

function travel() {
  return Math.max(0, track.getBoundingClientRect().width - handle.offsetWidth);
}

function positionHandle(value) {
  progress = Math.min(1, Math.max(0, value));
  handle.style.setProperty("--offset", -progress * travel() + "px");
}

new ResizeObserver(() => positionHandle(progress)).observe(track);

handle.addEventListener("pointerdown", event => {
  if (!event.isPrimary || event.button !== 0 || !travel()) return;
  categoryTarget = null;
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  gallery.scrollLeft = gallery.scrollLeft; // Stop a pending smooth category jump.
  drag = { id: event.pointerId, x: event.clientX, progress, origin: gallery.scrollLeft };
  handle.setPointerCapture(event.pointerId);
});

handle.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  const distance = drag.x - event.clientX;
  if (progress === drag.progress && Math.abs(distance) < 3) return;
  positionHandle(drag.progress + distance / Math.max(1, travel()));
  gallery.scrollLeft = wrapPosition(drag.origin + (progress - drag.progress) * loopLength());
});

handle.addEventListener("lostpointercapture", event => {
  if (drag?.id === event.pointerId) {
    drag = null;
    scrollTarget = gallery.scrollLeft;
  }
});

handle.addEventListener("click", event => {
  // Keep keyboard activation available without treating a pointer click as a drag.
  if (event.detail !== 0 || event.pointerType) return;
  const [first, second] = groups[0].children;
  gallery.scrollBy({
    left: second.getBoundingClientRect().left - first.getBoundingClientRect().left,
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
});

function syncCategory() {
  const start = galleryStart();
  const index = groups.findLastIndex(group => group.getBoundingClientRect().left <= start + 2);
  selectCategory(Math.max(0, index));
}

gallery.addEventListener("scroll", () => {
  const current = gallery.scrollLeft;
  const wrapped = wrapPosition(current);
  if (wrapped !== current) {
    if (scrollFrame) scrollTarget += wrapped - current;
    gallery.scrollLeft = wrapped;
  }
  // Keep the clicked category selected while passing intervening groups.
  if (categoryTarget !== null) {
    if (Math.abs(groupPosition(groups[categoryTarget]) - gallery.scrollLeft) > 1) return;
    categoryTarget = null;
  }
  syncCategory();
});

gallery.addEventListener("scrollend", () => {
  categoryTarget = null;
  syncCategory();
});
gallery.addEventListener("keydown", () => { categoryTarget = null; });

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
let previousLength = loopLength();
new ResizeObserver(() => {
  fillLoop();
  const length = loopLength();
  if (length > 0 && length !== previousLength) {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    gallery.scrollLeft = previousLength
      ? gallery.scrollLeft * length / previousLength
      : groupPosition(groups[0]);
    previousLength = length;
  }
}).observe(gallery);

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
  categoryTarget = null;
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
  if (mailDialog.open || event.ctrlKey || event.defaultPrevented) return;
  if (drag) return event.preventDefault();
  const horizontal = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
  if (!horizontal && document.documentElement.scrollHeight > innerHeight) return;
  const delta = horizontal ? event.deltaX : event.deltaY;
  if (!delta) return;
  const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
  event.preventDefault();
  scrollProjects(delta * scale * 0.55);
}, { passive: false });

let swipe;

document.addEventListener("touchstart", event => {
  if (mailDialog.open || handle.contains(event.target)) {
    swipe = null;
    return;
  }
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
const contactLink = panel.querySelector(".contact-link");
let drops = [];
let contactReset;

function clearDrop() {
  for (const animation of drops) animation.cancel();
  drops = [];
  contactLink.classList.remove("falling");
}

function dropLogo() {
  if (reducedMotion.matches) return;
  clearDrop();
  contactLink.classList.add("falling");

  // Quadratic acceleration in flight, then shorter arcs as each impact loses energy.
  const down = "cubic-bezier(.333,0,.667,.333)";
  const up = "cubic-bezier(.333,.667,.667,1)";
  function fall(selector, orientation, frames) {
    const duration = frames.at(-1)[0];
    return contactLink.querySelector(selector).animate(
      frames.map(([time, x, y, angle, easing = "linear"]) => ({
        offset: time / duration, easing,
        transform: `translate(${x}px, ${y}px) rotate(${angle}deg) ${orientation}`
      })),
      { duration, fill: "forwards" }
    );
  }
  drops = [
    fall(".arrow-active", "", [
      [0, 0, 0, 90, down], [160, 2, 20, 102, up],
      [215, 4, 15, 128, down], [300, 7, 28, 174, up],
      [340, 8, 25, 190, down], [395, 9, 30, 180]
    ]),
    fall(".portrait-pressed", "scaleY(-1)", [
      [0, 0, 0, 0, down], [275, -2, 63, -13, up],
      [365, -4, 52, -38, down], [465, -6, 60, -72, up],
      [515, -7, 57, -96, down], [580, -7, 63, -90]
    ])
  ];
  drops[1].onfinish = event => {
    if (event.target !== drops[1]) return;
    setContactState("default");
    mailDialog.showModal();
    const tab = window.open("about:blank", "_blank");
    if (tab) {
      tab.opener = null;
      tab.location.replace(contactLink.href);
    }
  };
}

contactLink.addEventListener("click", event => {
  if (reducedMotion.matches || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
    setContactState("default");
    mailDialog.showModal();
    return;
  }
  event.preventDefault();
  if (!drops.length) dropLogo();
});
document.addEventListener("visibilitychange", () => {
  for (const animation of drops) {
    if (animation.playState === "finished") continue;
    if (document.hidden) animation.pause();
    else animation.play();
  }
});
reducedMotion.addEventListener("change", clearDrop);

function setContactState(state) {
  clearTimeout(contactReset);
  const open = state !== "default";
  if (!open) clearDrop();
  contact.dataset.state = state;
  toggle.setAttribute("aria-expanded", String(open));
  panel.inert = !open;
}

contact.addEventListener("pointerenter", event => {
  if (event.pointerType !== "touch") setContactState("hovered");
});

contact.addEventListener("pointerleave", event => {
  if (event.pointerType === "touch" || contact.dataset.state !== "hovered") return;
  // Allow diagonal movement from the mark to the narrower email panel.
  contactReset = setTimeout(() => {
    if (!drops.length && !contactLink.matches(":focus-visible")) setContactState("default");
  }, 180);
});

toggle.addEventListener("click", event => {
  const close = event.pointerType !== "mouse" && contact.dataset.state === "hovered";
  setContactState(close ? "default" : "hovered");
});

contact.addEventListener("focusout", event => {
  if (!contact.contains(event.relatedTarget) && !contact.matches(":hover")) setContactState("default");
});

document.addEventListener("pointerdown", event => {
  if (!contact.contains(event.target)) setContactState("default");
});

contact.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  setContactState("default");
  toggle.focus();
});
