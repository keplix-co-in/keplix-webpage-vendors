"use client";
import { useState } from "react";
import { shrink } from "@/components/steps";
import { useT, tk } from "@/lib/i18n";
import { PHONE_RE } from "../rules";
import { AreaField, Btn, Choice, Foot, Shell, TextField } from "./kit";
import { adultDob, latestDob, mobile, reverseGeocode } from "./util";
import type { StepProps } from "./types";

const VEHICLES = [["car", tk("Cars")], ["bike", tk("Bikes")], ["both", tk("Cars and bikes")]] as const;

/** Step 1: owner, garage, logo, vehicle type, address (typed or found from the phone's location), city. */
export function GarageStep({ g, ownerName: initialOwner, ownerDob: initialDob, busy, err, setErr, back, save }: StepProps) {
  const tr = useT();
  const [ownerName, setOwner] = useState(initialOwner);
  const [dob, setDob] = useState(initialDob ?? "");
  const [phone, setPhone] = useState(g.phone ?? "");
  const [name, setName] = useState(g.name ?? "");
  const [logo, setLogo] = useState(g.logoDataUrl ?? "");
  const [vehicle, setVehicle] = useState(g.vehicleType ?? "car");
  const [address, setAddress] = useState(g.address ?? "");
  const [city, setCity] = useState(g.city ?? "");
  const [state, setState] = useState(g.placeOfSupply ?? "");
  const [finding, setFinding] = useState(false);
  const [locMsg, setLocMsg] = useState("");

  // location is read only when this button is pressed, never on its own
  function locate() {
    setLocMsg("");
    if (!navigator.geolocation) return setLocMsg(tr("This phone or browser cannot share its location. Type the address."));
    setFinding(true);
    navigator.geolocation.getCurrentPosition(
      (p) => void reverseGeocode(p.coords.latitude, p.coords.longitude)
        .then((f) => {
          setAddress(f.address); if (f.city) setCity(f.city); if (f.state) setState(f.state);
          setLocMsg(tr("Address filled in. Check it and correct anything wrong."));
        })
        .catch(() => setLocMsg(tr("Could not find the address. Type it instead.")))
        .finally(() => setFinding(false)),
      (e) => { setFinding(false); setLocMsg(e.code === 1 ? tr("Location is not allowed. Allow it in the browser, or type the address.") : tr("Could not get your location. Type the address.")); },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  async function pickLogo(file: File) {
    if (file.size > 2 * 1024 * 1024) return setErr(tr("Logo must be 2 MB or smaller."));
    try { setLogo(await shrink(file, 240)); setErr(""); } catch { setErr(tr("Could not read that picture. Use a PNG or JPG.")); }
  }

  function next() {
    const m = mobile(phone);
    if (ownerName.trim().length < 2) return setErr(tr("Enter the owner's name."));
    if (!PHONE_RE.test(m)) return setErr(tr("Enter a 10-digit mobile number."));
    if (!adultDob(dob)) return setErr(tr("Enter the owner's date of birth. The owner must be 18 or older."));
    if (name.trim().length < 2) return setErr(tr("Enter your garage name."));
    if (city.trim().length < 2) return setErr(tr("Enter your city."));
    save({ ownerName: ownerName.trim(), ownerDob: dob, name: name.trim(), phone: m, city: city.trim(), address: address.trim() || null, vehicleType: vehicle, logoDataUrl: logo || null, ...(state ? { placeOfSupply: state } : {}) });
  }

  return (
    <Shell title={tr("Garage and owner")} note={tr("This is printed on your estimates and bills.")} headline={tr("Set up your garage.")}>
      <TextField label={tr("Owner name")} autoComplete="name" value={ownerName} onChange={(e) => setOwner(e.target.value)} />
      <TextField label={tr("Owner date of birth")} type="date" autoComplete="bday" min="1900-01-01" max={latestDob()} value={dob} onChange={(e) => setDob(e.target.value)} />
      <TextField label={tr("Owner mobile number")} hint={tr("10 digits. Customers see this number on bills and links.")} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
      <TextField label={tr("Garage name")} value={name} onChange={(e) => setName(e.target.value)} />
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#d4cec2] bg-white text-sm font-semibold text-[#5f594f]">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL preview */}
          {logo ? <img src={logo} alt={tr("Garage logo")} className="h-full w-full object-contain" /> : tr("Logo")}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[13px] font-semibold">{tr("Garage logo (optional)")}</span>
          <span className="text-[13px] text-[#5f594f]">{tr("PNG or JPG, up to 2 MB. Printed at the top of bills and estimates.")}</span>
          <div className="flex gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline">{logo ? tr("Change") : tr("Upload")}
              <input type="file" accept="image/png,image/jpeg" aria-label={tr("Garage logo (optional)")} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void pickLogo(f); }} />
            </label>
            {logo && <button type="button" className="min-h-11 cursor-pointer text-sm font-semibold underline" onClick={() => setLogo("")}>{tr("Remove")}</button>}
          </div>
        </div>
      </div>
      <div role="group" aria-label={tr("What do you repair?")} className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-[#3b362f]">{tr("What do you repair?")}</span>
        <div className="grid grid-cols-3 gap-2.5">{VEHICLES.map(([k, label]) => <Choice key={k} on={vehicle === k} onPick={() => setVehicle(k)} title={tr(label)} />)}</div>
      </div>
      <div className="flex flex-col gap-2">
        <AreaField label={tr("Address")} autoComplete="street-address" maxLength={200} value={address} onChange={(e) => setAddress(e.target.value)} />
        <Btn plain disabled={finding} onClick={locate}>{finding ? tr("Finding your address…") : tr("Use my location")}</Btn>
        <p className="m-0 text-[13px] text-[#5f594f]">{tr("Your location is sent to OpenStreetMap to find the address.")} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a></p>
        {locMsg && <p role="status" className="m-0 text-sm font-semibold text-[#3b362f]">{locMsg}</p>}
      </div>
      <TextField label={tr("City")} autoComplete="address-level2" value={city} onChange={(e) => setCity(e.target.value)} />
      <Foot err={err} busy={busy} onBack={back} backLabel={tr("Back")} onNext={next} nextLabel={busy ? tr("Saving…") : tr("Save and continue")} />
    </Shell>
  );
}
