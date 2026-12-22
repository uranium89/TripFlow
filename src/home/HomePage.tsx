import { vi } from "../i18n/vi";

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-(--breakpoint-lg) p-12">
      <h1 className="text-3xl font-bold">{vi.app.name}</h1>
      <p className="mt-4 text-neutral-600">{vi.app.tagline}</p>
      <p className="mt-4 text-neutral-600">{vi.home.pilotNote}</p>
      <p className="mt-4">
        <a className="underline" href="/login">{vi.nav.login}</a>
        {" · "}
        <a className="underline" href="/signup">{vi.nav.signup}</a>
      </p>
    </div>
  );
}
