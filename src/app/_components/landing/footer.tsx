export function LandingFooter() {
  return (
    <footer className="px-6 py-6 text-center text-xs text-ink-mute">
      Gjord i Stockholm · © {new Date().getFullYear()}{" "}
      <a
        href="https://emilcarlsson.se"
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-2 hover:underline"
      >
        Emil Carlsson
      </a>
    </footer>
  )
}
