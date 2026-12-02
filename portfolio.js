const gallery = document.querySelector(".gallery");
const template = document.querySelector("#project-cards");
const categories = [...document.querySelectorAll("[data-category]")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const groups = categories.map(button => {
  const group = document.createElement("div");
  group.className = "project-group";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", button.textContent);
  group.append(template.content.cloneNode(true));
  gallery.append(group);
  return group;
});

function selectCategory(index) {
  categories.forEach((button, position) => {
    button.setAttribute("aria-pressed", String(position === index));
  });
}

function galleryStart() {
  return gallery.getBoundingClientRect().left + parseFloat(getComputedStyle(gallery).paddingInlineStart);
}

function goToCategory(index) {
  cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
  scrollTarget = gallery.scrollLeft;
  selectCategory(index);
  gallery.scrollTo({
    left: gallery.scrollLeft + groups[index].getBoundingClientRect().left - galleryStart(),
    behavior: reducedMotion.matches ? "instant" : "smooth"
  });
}

categories.forEach((button, index) => {
  button.addEventListener("click", () => goToCategory(index));
});

gallery.addEventListener("scroll", () => {
  const start = galleryStart();
  const index = groups.findLastIndex(group => group.getBoundingClientRect().left <= start + 2);
  selectCategory(Math.max(0, index));
});

let scrollFrame = 0;
let scrollTarget = 0;
let previousFrame = 0;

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
  const maxScroll = gallery.scrollWidth - gallery.clientWidth;
  if ((!scrollFrame && Math.abs(scrollTarget - current) > 1) ||
      (scrollFrame && Math.sign(delta) !== Math.sign(scrollTarget - current))) {
    scrollTarget = current;
  }
  const next = scrollTarget + delta;
  const limited = Math.min(current + 180, Math.max(current - 180, next));
  scrollTarget = Math.min(maxScroll, Math.max(0, limited));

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
  if (!horizontal && !event.shiftKey && !gallery.contains(event.target)) return;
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
