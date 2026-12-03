// Two palettes: "light" (Warm Ivory) and "dark" (Deep Charcoal). The saved choice is
// "light" | "dark" | "auto"; auto follows the operating system.
const media = window.matchMedia("(prefers-color-scheme: dark)");

export function resolveTheme(choice) {
  if (choice === "light" || choice === "dark") return choice;
  return media.matches ? "dark" : "light";
}

export function applyTheme(choice) {
  document.documentElement.dataset.theme = resolveTheme(choice);
}

// Call once at start-up: applies the saved theme and keeps it in sync with Settings and the OS.
export function initTheme() {
  let choice = "auto";
  chrome.storage.local.get({ theme: "auto" }, (data) => {
    choice = data.theme;
    applyTheme(choice);
  });
  chrome.storage.onChanged?.addListener((changes, area) => {
    if (area === "local" && changes.theme) {
      choice = changes.theme.newValue || "auto";
      applyTheme(choice);
    }
  });
  media.addEventListener("change", () => applyTheme(choice));
  applyTheme(choice);
}
