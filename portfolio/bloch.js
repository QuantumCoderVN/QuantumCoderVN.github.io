// Project a unit sphere, its reference axes and a pure qubit state onto the canvas.
(() => {
  const stage = document.querySelector(".sphere");
  const canvas = stage.querySelector("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;

  const controls = stage.querySelector(".rotation-controls");
  const toggle = controls.querySelector("button");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const rings = [];
  const steps = 80;
  function ring(point, equator = false) {
    rings.push({ points: Array.from({ length: steps + 1 }, (_, i) => point(i * tau / steps)), equator });
  }
  for (let i = 0; i < 10; i++) {
    const meridian = i * Math.PI / 10;
    ring(t => [Math.cos(t) * Math.cos(meridian), Math.cos(t) * Math.sin(meridian), Math.sin(t)]);
  }
  for (let i = -3; i <= 3; i++) {
    const latitude = i * Math.PI / 8;
    ring(t => [Math.cos(latitude) * Math.cos(t), Math.cos(latitude) * Math.sin(t), Math.sin(latitude)], i === 0);
  }

  let yaw = -.3, pitch = .29;
  let spin = !motion.matches;
  let visible = true;
  let drag = null;
  let frame = 0, last = 0;
  let width = 0, height = 0;
  function draw() {
    if (!width || !height) return;
    const r = Math.min(width * .36, height * .32);
    const cx = width / 2, cy = height / 2;
    const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    function project([x, y, z]) {
      const horizontal = ca * x - sa * y;
      const forward = sa * x + ca * y;
      const vertical = z * cp - forward * sp;
      // Roll the diagram slightly while keeping its labels upright.
      return [cx + r * (.976 * horizontal + .218 * vertical),
              cy - r * (-.218 * horizontal + .976 * vertical), forward * cp + z * sp];
    }
    function line(a, b, color, weight) {
      context.beginPath();
      context.moveTo(a[0], a[1]); context.lineTo(b[0], b[1]);
      context.strokeStyle = color; context.lineWidth = weight; context.stroke();
    }
    context.clearRect(0, 0, width, height);
    const glow = context.createRadialGradient(cx, cy, r * .97, cx, cy, r * 1.16);
    glow.addColorStop(0, "rgba(90,194,225,.24)"); glow.addColorStop(1, "rgba(90,194,225,0)");
    context.fillStyle = glow;
    context.fillRect(cx-r*1.17, cy-r*1.17, r*2.34, r*2.34);
    const surface = context.createRadialGradient(cx-r*.46, cy-r*.55, 0, cx, cy, r);
    surface.addColorStop(0, "#367a97"); surface.addColorStop(.66, "#173d60");
    surface.addColorStop(.96, "#1a405b"); surface.addColorStop(1, "#5893aa");
    context.fillStyle = surface;
    context.beginPath(); context.arc(cx, cy, r, 0, tau); context.fill();
    for (const {points, equator} of rings) {
      context.beginPath();
      let prev = project(points[0]);
      for (let i = 1; i < points.length; i++) {
        const next = project(points[i]);
        if (next[2] + prev[2] >= 0) {
          context.moveTo(prev[0], prev[1]); context.lineTo(next[0], next[1]);
        }
        prev = next;
      }
      context.strokeStyle = equator ? "#97dedb" : "rgba(132,207,222,.48)";
      context.lineWidth = equator ? 1.3 : .7;
      context.stroke();
    }
    const top = project([0,0,1.2]), bottom = project([0,0,-1.2]);
    line(top, bottom, "rgba(203,239,244,.65)", 1);
    const state = project([.71,.36,Math.sqrt(1-.71**2-.36**2)]);
    line([cx,cy], state, "#ffcb87", 2);
    context.beginPath(); context.arc(state[0],state[1], Math.max(2.4,r*.026),0,tau);
    context.fillStyle = "#ffcf8c"; context.fill();
    context.font = Math.max(10, Math.min(19,r*.15)) + "px Georgia, serif";
    context.textAlign = "center"; context.fillStyle = "#d9eff5";
    context.fillText("|0⟩", top[0], top[1]-3);
    context.fillText("|1⟩", bottom[0], bottom[1]+Math.max(11,r*.13));
    context.fillText("|ψ⟩", state[0]+10, state[1]-5);
  }
  function animate(now) {
    if (now - last >= 1000 / 30 || !last) {
      if (last) yaw += Math.min(now - last, 100) * tau / 64000;
      last = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    toggle.textContent = spin ? "Ⅱ" : "▶";
    toggle.setAttribute("aria-label", spin ? "Pause rotation" : "Start rotation");
    toggle.title = toggle.getAttribute("aria-label");
    if (spin && visible && !document.hidden && !drag) frame = requestAnimationFrame(animate);
  }
  function rotate(dx, dy) {
    yaw += dx;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + dy));
    draw();
  }
  canvas.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    sync();
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    const scale = 4 / Math.min(width,height);
    rotate((event.clientX - drag.x) * scale, (event.clientY - drag.y) * scale);
    drag.x = event.clientX; drag.y = event.clientY;
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    sync();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(type, release);
  canvas.addEventListener("keydown", event => {
    const deltas = {ArrowLeft:[-.12,0], ArrowRight:[.12,0], ArrowUp:[0,-.12], ArrowDown:[0,.12]};
    if (!deltas[event.key]) return;
    event.preventDefault();
    rotate(...deltas[event.key]);
  });
  toggle.addEventListener("click", () => { spin = !spin; sync(); });
  motion.addEventListener("change", () => { spin = !motion.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(stage);
  new ResizeObserver(() => {
    width = canvas.clientWidth; height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    context.setTransform(scale,0,0,scale,0,0);
    draw();
  }).observe(canvas);
  canvas.hidden = controls.hidden = false;
  stage.classList.add("ready");
  sync();
})();
