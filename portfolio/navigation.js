const bar = document.querySelector(".bar");
const toggle = bar.querySelector(".menu-toggle");
const sections = document.getElementById("sections");

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
}

toggle.addEventListener("click", () => {
  setMenu(toggle.getAttribute("aria-expanded") !== "true");
});
sections.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || toggle.getAttribute("aria-expanded") !== "true") return;
  setMenu(false);
  const target = document.querySelector(link.hash);
  target.setAttribute("tabindex", "-1");
  target.focus({preventScroll: true});
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener("click", event => {
  if (!sections.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
});
window.matchMedia("(min-width: 70rem)").addEventListener("change", () => setMenu(false));
bar.classList.add("interactive");

const copyEmail = document.querySelector(".copy-email");
const address = document.getElementById("email-address");
const statusMessage = document.querySelector(".copy-status");
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener("click", async () => {
    statusMessage.textContent = "";
    try {
      await navigator.clipboard.writeText(address.textContent.trim());
      statusMessage.textContent = "Copied!";
    } catch {
      statusMessage.textContent = "Select the email address to copy it.";
    }
  });
}
