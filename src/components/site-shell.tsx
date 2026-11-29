import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import logoAsset from "@/assets/capacitylink-logo.png.asset.json";

const navigation = [
  { label: "Home", to: "/" },
  { label: "Ship a Parcel", to: "/ship-a-parcel" },
  { label: "Find Capacity", to: "/find-capacity" },
  { label: "How it Works", to: "/how-it-works" },
  { label: "For Businesses", to: "/for-businesses" },
  { label: "Pricing", to: "/pricing" },
  { label: "About", to: "/about" },
] as const;

export function Brand({ light = false }: { light?: boolean }) {
  return <Link to="/" aria-label="CapacityLink home" className={`inline-flex shrink-0 items-center gap-2.5 font-display ${light ? "rounded-md bg-background px-3 py-2" : ""}`}>
    <img src={logoAsset.url} alt="" width={491} height={539} loading="lazy" className="h-11 w-auto shrink-0" />
    <span className="flex flex-col justify-center leading-none">
      <span className="whitespace-nowrap text-[20px] font-extrabold text-navy">Capacity<span className="text-primary">Link</span></span>
      <span className="mt-1.5 whitespace-nowrap font-sans text-[7px] font-bold tracking-[0.16em] text-navy">SMARTER LOGISTICS FOR A GREENER INDIA</span>
    </span>
  </Link>;
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [modal, setModal] = useState<"search" | "login" | "signup" | null>(null);
  const [notice, setNotice] = useState(false);
  const [search, setSearch] = useState("");
  const location = useLocation();
  return <>
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-5 px-5 lg:px-10 xl:px-14">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center gap-5 xl:flex 2xl:gap-7">
          {navigation.map((item) => <Link key={item.to} to={item.to} className={`text-[13px] font-semibold transition-colors hover:text-primary ${location.pathname === item.to ? "text-primary" : "text-foreground/75"}`}>{item.label}</Link>)}
        </nav>
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <Button variant="ghost" size="icon" aria-label="Search routes" title="Search routes" onClick={() => { setNotice(false); setModal("search"); }}><Search size={19} /></Button>
          <Button variant="ghost" className="font-semibold" onClick={() => { setNotice(false); setModal("login"); }}>Log in</Button>
          <Button className="h-10 px-5 font-semibold" onClick={() => { setNotice(false); setModal("signup"); }}>Sign up <ArrowRight size={15} /></Button>
        </div>
        <Button variant="ghost" size="icon" className="xl:hidden md:hidden" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
        <Button variant="ghost" size="icon" className="hidden md:inline-flex xl:hidden" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
      </div>
      {menuOpen && <nav aria-label="Mobile navigation" className="absolute left-0 right-0 top-[72px] border-b border-border bg-background px-5 py-3 shadow-panel xl:hidden">
        {navigation.map(item => <Link key={item.to} to={item.to} onClick={() => setMenuOpen(false)} className="flex items-center justify-between border-b border-border py-3 text-sm font-semibold text-foreground hover:text-primary">{item.label}<ArrowRight size={15} /></Link>)}
        <div className="flex gap-2 pt-4 md:hidden"><Button variant="outline" className="flex-1" onClick={() => { setMenuOpen(false); setModal("login"); }}>Log in</Button><Button className="flex-1" onClick={() => { setMenuOpen(false); setModal("signup"); }}>Sign up</Button></div>
      </nav>}
    </header>
    <Dialog open={modal !== null} onOpenChange={(open) => { if (!open) setModal(null); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle className="font-display text-xl">{modal === "search" ? "Search routes" : modal === "login" ? "Log in to CapacityLink" : "Join CapacityLink"}</DialogTitle><DialogDescription>{modal === "search" ? "Explore the example routes in this prototype." : "Accounts are not enabled in this prototype yet."}</DialogDescription></DialogHeader>
        {modal === "search" ? <div className="space-y-3"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={17} /><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Try Chittoor, Bengaluru or Chennai" className="pl-10" autoFocus /></div><div className="space-y-1">{["Chittoor → Bengaluru", "Vijayawada → Bengaluru", "Tirupati → Chennai"].filter(route => route.toLowerCase().includes(search.toLowerCase())).map(route => <Link key={route} to="/find-capacity" onClick={() => setModal(null)} className="flex items-center justify-between rounded-md px-3 py-3 text-sm hover:bg-muted">{route}<ArrowRight size={16} className="text-primary" /></Link>)}{!["Chittoor → Bengaluru", "Vijayawada → Bengaluru", "Tirupati → Chennai"].some(route => route.toLowerCase().includes(search.toLowerCase())) && <p className="px-3 py-4 text-sm text-muted-foreground">No example routes match your search.</p>}</div></div> : <form className="space-y-4" onSubmit={e => { e.preventDefault(); setNotice(true); }}><Input type="email" placeholder="Email address" aria-label="Email address" required /><Input type="password" placeholder="Password" aria-label="Password" required minLength={6} /><Button className="w-full">{modal === "login" ? "Log in" : "Create account"}</Button>{notice && <p role="status" className="text-sm text-muted-foreground">This is a visual prototype. Account access is not available yet.</p>}</form>}
      </DialogContent>
    </Dialog>
  </>;
}

export function SiteFooter() {
  return <footer className="bg-navy text-hero-foreground"><div className="mx-auto max-w-[1320px] px-5 py-12 lg:px-10"><div className="flex flex-col justify-between gap-10 border-b border-hero-foreground/15 pb-10 md:flex-row"><div><Brand light /><p className="mt-4 max-w-xs text-sm leading-6 text-hero-foreground/65">Smarter shipments. Fuller journeys. Better possibilities for every route.</p></div><div className="grid grid-cols-2 gap-10 text-sm sm:gap-20"><div><p className="mb-4 font-bold">Explore</p><div className="flex flex-col gap-3 text-hero-foreground/65"><Link to="/ship-a-parcel" className="hover:text-hero-foreground">Ship a Parcel</Link><Link to="/find-capacity" className="hover:text-hero-foreground">Find Capacity</Link><Link to="/how-it-works" className="hover:text-hero-foreground">How it Works</Link></div></div><div><p className="mb-4 font-bold">Company</p><div className="flex flex-col gap-3 text-hero-foreground/65"><Link to="/for-businesses" className="hover:text-hero-foreground">For Businesses</Link><Link to="/pricing" className="hover:text-hero-foreground">Pricing</Link><Link to="/about" className="hover:text-hero-foreground">About</Link></div></div></div></div><div className="flex flex-col justify-between gap-2 pt-6 text-xs text-hero-foreground/50 sm:flex-row"><span>© 2026 CapacityLink. Concept prototype.</span><span>Illustrative routes and profiles only. No live bookings.</span></div></div></footer>;
}
