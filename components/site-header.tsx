import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="font-heading font-semibold">
          <span className="sm:hidden">ASSR</span>
          <span className="hidden sm:inline">Albion Small Scale Reporter</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link
            href="/"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Daily
          </Link>
          <Link
            href="/week"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Weekly
          </Link>
        </nav>
      </div>
    </header>
  );
}
