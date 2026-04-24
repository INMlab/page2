const stage = document.querySelector("#network-stage");
const nodes = [...document.querySelectorAll(".network-node")];
const lines = [...document.querySelectorAll(".network-lines line")];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function placeNode(node) {
  const x = Number(node.dataset.x);
  const y = Number(node.dataset.y);
  node.style.left = `${x}%`;
  node.style.top = `${y}%`;
  node.style.transform = "translate(-50%, -50%)";
}

function getStageRect() {
  return stage.getBoundingClientRect();
}

function getNodeCentre(node) {
  const stageRect = getStageRect();
  const rect = node.getBoundingClientRect();
  return {
    x: ((rect.left - stageRect.left) + rect.width / 2) / stageRect.width * 100,
    y: ((rect.top - stageRect.top) + rect.height / 2) / stageRect.height * 100,
  };
}

function updateLines() {
  if (!stage) return;
  for (const line of lines) {
    const fromNode = document.querySelector(`[data-node="${line.dataset.from}"]`);
    const toNode = document.querySelector(`[data-node="${line.dataset.to}"]`);
    if (!fromNode || !toNode) continue;

    const from = getNodeCentre(fromNode);
    const to = getNodeCentre(toNode);
    line.setAttribute("x1", from.x);
    line.setAttribute("y1", from.y);
    line.setAttribute("x2", to.x);
    line.setAttribute("y2", to.y);
  }
}

function setNodePosition(node, clientX, clientY, pointerOffset) {
  const rect = getStageRect();
  const width = node.offsetWidth;
  const height = node.offsetHeight;

  const nextX = clamp(clientX - rect.left - pointerOffset.x, 0, rect.width - width);
  const nextY = clamp(clientY - rect.top - pointerOffset.y, 0, rect.height - height);

  const centreX = nextX + width / 2;
  const centreY = nextY + height / 2;

  node.style.left = `${(centreX / rect.width) * 100}%`;
  node.style.top = `${(centreY / rect.height) * 100}%`;
}

function setupDragging(node) {
  let dragging = false;
  let offset = { x: 0, y: 0 };

  node.addEventListener("pointerdown", (event) => {
    dragging = true;
    node.classList.add("is-dragging");

    const rect = node.getBoundingClientRect();
    offset = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };

    node.setPointerCapture(event.pointerId);
  });

  node.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    setNodePosition(node, event.clientX, event.clientY, offset);
    updateLines();
  });

  const endDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    node.classList.remove("is-dragging");
    if (node.hasPointerCapture(event.pointerId)) {
      node.releasePointerCapture(event.pointerId);
    }
    updateLines();
  };

  node.addEventListener("pointerup", endDrag);
  node.addEventListener("pointercancel", endDrag);
}

function setupPointerParallax() {
  if (!stage || reducedMotion) return;

  stage.addEventListener("pointermove", (event) => {
    const rect = getStageRect();
    const relativeX = (event.clientX - rect.left) / rect.width - 0.5;
    const relativeY = (event.clientY - rect.top) / rect.height - 0.5;

    stage.style.setProperty("--pointer-shift-x", `${relativeX * 20}px`);
    stage.style.setProperty("--pointer-shift-y", `${relativeY * 18}px`);
  });

  stage.addEventListener("pointerleave", () => {
    stage.style.setProperty("--pointer-shift-x", "0px");
    stage.style.setProperty("--pointer-shift-y", "0px");
  });
}

function setupReveal() {
  const items = document.querySelectorAll("[data-reveal]");
  if (reducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -40px 0px",
    }
  );

  items.forEach((item) => observer.observe(item));
}

if (stage) {
  nodes.forEach((node) => {
    placeNode(node);
    setupDragging(node);
  });

  window.addEventListener("load", updateLines);
  window.addEventListener("resize", updateLines);
  setupPointerParallax();
}

setupReveal();
