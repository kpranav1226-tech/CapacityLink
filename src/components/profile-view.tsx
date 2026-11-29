import { useState } from "react";
import { CheckCircle2, Plus, ShieldAlert, Trash2, Truck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDemoStore, type UserProfile } from "@/lib/demo-store";

export function ProfileView() {
  const { profile, updateProfile, addProfileVehicle, removeProfileVehicle, addPreferredRoute, removePreferredRoute } = useDemoStore();
  const [name, setName] = useState(profile.name);
  const [accountType, setAccountType] = useState<UserProfile["accountType"]>(profile.accountType);
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [phone, setPhone] = useState(profile.phone);
  const [email, setEmail] = useState(profile.email);
  const [address, setAddress] = useState(profile.address);
  const [location, setLocation] = useState(profile.location);
  const [services, setServices] = useState(profile.services);
  const [saved, setSaved] = useState(false);
  const [newVehicleType, setNewVehicleType] = useState("Truck");
  const [newVehicleReg, setNewVehicleReg] = useState("");
  const [newVehicleCap, setNewVehicleCap] = useState("5000");
  const [newRoute, setNewRoute] = useState("");

  const missing: string[] = [];
  if (!profile.name) missing.push("Name");
  if (!profile.phone) missing.push("Phone");
  if (!profile.email) missing.push("Email");
  if (!profile.location) missing.push("Location");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, accountType, businessName, phone, email, address, location, services });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-lg border border-border bg-card p-6 shadow-panel md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-sky-soft text-primary">
              <UserRound size={20} />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-navy">Account & Business Profile</h2>
              <p className="text-xs text-muted-foreground">Demo Profile ID: {profile.id} · {profile.verificationStatus}</p>
            </div>
          </div>
          {missing.length === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
              <CheckCircle2 size={13} /> Profile Complete (Demo)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-3 py-1 text-xs font-bold text-amber">
              <ShieldAlert size={13} /> Missing: {missing.join(", ")}
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Account Type</span>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as UserProfile["accountType"])}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="customer">Customer / Shipper</option>
                <option value="transporter">Transporter / Truck Owner</option>
                <option value="business">Business / SME</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Full Name</span>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ravi Kumar" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Business Name</span>
              <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Ravi Logistics" />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Phone</span>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98490 12345" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Email</span>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">City / Location</span>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Chittoor" />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Company Address</span>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, state" />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold uppercase text-muted-foreground">Transport Services</span>
              <Input value={services} onChange={(e) => setServices(e.target.value)} placeholder="Part-load, FMCG, Agri" />
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? <span className="text-xs font-semibold text-success">Profile saved to demo session.</span> : <span />}
            <Button type="submit">Save Profile</Button>
          </div>
        </form>
      </div>

      {/* Fleet & Preferred Routes */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          <h3 className="flex items-center gap-2 font-display text-base font-extrabold text-navy">
            <Truck size={18} className="text-primary" /> Registered Demo Vehicles ({profile.vehicles.length})
          </h3>
          <div className="mt-3 space-y-2">
            {profile.vehicles.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-md border border-border bg-panel px-3 py-2 text-xs">
                <span>
                  <strong>{v.type}</strong> · {v.capacityKg} kg ({v.registration})
                </span>
                <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeProfileVehicle(v.id)}>
                  <Trash2 size={13} />
                </Button>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Input value={newVehicleType} onChange={(e) => setNewVehicleType(e.target.value)} placeholder="Truck" className="h-8 text-xs" />
            <Input value={newVehicleReg} onChange={(e) => setNewVehicleReg(e.target.value)} placeholder="AP-03-XX-01" className="h-8 text-xs" />
            <Input type="number" value={newVehicleCap} onChange={(e) => setNewVehicleCap(e.target.value)} placeholder="5000" className="h-8 text-xs" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 w-full"
            onClick={() => {
              addProfileVehicle({
                type: newVehicleType || "Truck",
                registration: newVehicleReg || "DEMO-VEH",
                capacityKg: Math.max(100, Number(newVehicleCap) || 1000),
              });
              setNewVehicleReg("");
            }}
          >
            <Plus size={13} /> Add Vehicle
          </Button>
        </div>

        <div className="rounded-lg border border-border bg-card p-6 shadow-soft">
          <h3 className="font-display text-base font-extrabold text-navy">Preferred Operating Cities</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {profile.preferredRoutes.map((r) => (
              <span key={r} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-sky-soft px-3 py-1 text-xs font-semibold text-navy">
                {r}
                <button type="button" onClick={() => removePreferredRoute(r)} className="text-muted-foreground hover:text-destructive">
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Input value={newRoute} onChange={(e) => setNewRoute(e.target.value)} placeholder="e.g. Bengaluru" className="h-8 text-xs" />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                if (newRoute.trim()) {
                  addPreferredRoute(newRoute);
                  setNewRoute("");
                }
              }}
            >
              Add
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
