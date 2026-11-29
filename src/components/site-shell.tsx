import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Menu, Search, Truck, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Find Capacity", to: "/find-capacity" },
  { label: "List Capacity", to: "/list-capacity" },
  { label: "Ship a Parcel", to: "/ship-a-parcel" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "How it Works", to: "/how-it-works" },
  { label: "For Businesses", to: "/for-businesses" },
] as const;

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="CapacityLink home"
      className={`inline-flex shrink-0 items-center gap-2.5 font-display ${light ? "rounded-md bg-background px-3 py-2" : ""}`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-soft">
        <Truck size={21} strokeWidth={2.2} />
      </span>
      <span className="flex flex-col justify-center leading-none">
        <span className="whitespace-nowrap text-[20px] font-extrabold text-navy">
          Capacity<span className="text-primary">Link</span>
        </span>
        <span className="mt-1.5 whitespace-nowrap font-sans text-[7px] font-bold tracking-[0.16em] text-navy">
          SMARTER LOGISTICS FOR A GREENER INDIA
        </span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<"search" | "login" | "signup" | null>(null);
  const [notice, setNotice] = useState(false);
  const [search, setSearch] = useState("");
  const location = useLocation();

  const demoRoutes = [
    "Chittoor → Bengaluru",
    "Bengaluru → Chittoor (Return)",
    "Tirupati → Chennai",
    "Vijayawada → Bengaluru",
    "Hyderabad → Bengaluru",
    "Mumbai → Pune",
  ];

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-10 xl:px-14">
          <Brand />
          <nav aria-label="Main navigation" className="hidden items-center gap-4 xl:flex 2xl:gap-6">
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap text-[13px] font-semibold transition-colors hover:text-primary ${
                  location.pathname === item.to ? "text-primary" : "text-foreground/75"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            <span className="hidden rounded-full border border-border bg-sky-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary 2xl:inline-flex">
              Demo Prototype
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Search routes"
              title="Search routes"
              onClick={() => {
                setNotice(false);
                setModal("search");
              }}
            >
              <Search size={19} />
            </Button>
            <Button
              variant="ghost"
              className="font-semibold"
              onClick={() => {
                setNotice(false);
                setModal("login");
              }}
            >
              Log in
            </Button>
            <Button asChild className="h-10 px-4 font-semibold">
              <Link to="/dashboard">
                Dashboard <ArrowRight size={15} />
              </Link>
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="xl:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
        </div>
        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="absolute left-0 right-0 top-[72px] border-b border-border bg-background px-5 py-3 shadow-panel xl:hidden"
          >
            {navigation.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-border py-3 text-sm font-semibold text-foreground hover:text-primary"
              >
                {item.label}
                <ArrowRight size={15} />
              </Link>
            ))}
            <div className="flex gap-2 pt-4 md:hidden">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setMenuOpen(false);
                  setModal("login");
                }}
              >
                Log in
              </Button>
              <Button asChild className="flex-1" onClick={() => setMenuOpen(false)}>
                <Link to="/find-capacity">Find Capacity</Link>
              </Button>
            </div>
          </nav>
        )}
      </header>
      <Dialog open={modal !== null} onOpenChange={(open) => { if (!open) setModal(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">
              {modal === "search" ? "Search demo corridors" : modal === "login" ? "Demo Account Access" : "Join CapacityLink"}
            </DialogTitle>
            <DialogDescription>
              {modal === "search"
                ? "Jump to active corridors in this interactive demo."
                : "Authentication is disabled in demo mode — all marketplace features work without an account."}
            </DialogDescription>
          </DialogHeader>
          {modal === "search" ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Try Chittoor, Bengaluru, Mumbai, Delhi..."
                  className="pl-10"
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                {demoRoutes
                  .filter((route) => route.toLowerCase().includes(search.toLowerCase()))
                  .map((route) => (
                    <Link
                      key={route}
                      to="/find-capacity"
                      onClick={() => setModal(null)}
                      className="flex items-center justify-between rounded-md px-3 py-3 text-sm hover:bg-muted"
                    >
                      {route}
                      <ArrowRight size={16} className="text-primary" />
                    </Link>
                  ))}
                {!demoRoutes.some((route) => route.toLowerCase().includes(search.toLowerCase())) && (
                  <p className="px-3 py-4 text-sm text-muted-foreground">No example routes match your search.</p>
                )}
              </div>
            </div>
          ) : (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                setNotice(true);
              }}
            >
              <Input type="email" placeholder="Email address" aria-label="Email address" required />
              <Input type="password" placeholder="Password" aria-label="Password" required minLength={6} />
              <Button className="w-full">{modal === "login" ? "Log in (Demo)" : "Create account (Demo)"}</Button>
              {notice && (
                <p role="status" className="text-sm text-muted-foreground">
                  Demo mode active: you can already use Find Capacity, List Capacity, Ship a Parcel, and Dashboard without logging in.
                </p>
              )}
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-hero-foreground">
      <div className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10">
        <div className="flex flex-col justify-between gap-10 border-b border-hero-foreground/15 pb-10 md:flex-row">
          <div>
            <Brand light />
            <p className="mt-4 max-w-xs text-sm leading-6 text-hero-foreground/65">
              Smarter Logistics for a Greener India. Connecting part-load shipments with unused cargo capacity on existing routes.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3 sm:gap-14">
            <div>
              <p className="mb-4 font-bold">Marketplace</p>
              <div className="flex flex-col gap-3 text-hero-foreground/65">
                <Link to="/find-capacity" className="hover:text-hero-foreground">Find Capacity</Link>
                <Link to="/list-capacity" className="hover:text-hero-foreground">List Vehicle Capacity</Link>
                <Link to="/ship-a-parcel" className="hover:text-hero-foreground">Ship a Parcel</Link>
                <Link to="/dashboard" className="hover:text-hero-foreground">Dashboard & Tracking</Link>
              </div>
            </div>
            <div>
              <p className="mb-4 font-bold">Platform</p>
              <div className="flex flex-col gap-3 text-hero-foreground/65">
                <Link to="/how-it-works" className="hover:text-hero-foreground">How it Works</Link>
                <Link to="/for-businesses" className="hover:text-hero-foreground">For Businesses</Link>
                <Link to="/pricing" className="hover:text-hero-foreground">Pricing</Link>
                <Link to="/about" className="hover:text-hero-foreground">About</Link>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-2 pt-6 text-xs text-hero-foreground/50 sm:flex-row">
          <span>© 2026 CapacityLink. Hackathon prototype — Chittoor–Bengaluru pilot concept.</span>
          <span>Demo data only. Not an active commercial freight operator.</span>
        </div>
      </div>
    </footer>
  );
}
