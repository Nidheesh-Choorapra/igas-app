export type ThemeChoice = "dark" | "light" | "system";

export function applyTheme(theme: ThemeChoice) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("iga-theme", theme);
  document.cookie = `iga-theme=${theme};path=/;max-age=31536000;samesite=lax`;
}

export function cycleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next: ThemeChoice = current === "light" ? "dark" : "light";
  applyTheme(next);
  void fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ theme: next }),
  });
}
