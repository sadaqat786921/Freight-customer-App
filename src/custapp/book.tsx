import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { ArrowRight, CalendarDays, Check, CheckCircle2, CreditCard, FileText, Landmark, Mail, Sparkles, Truck } from "lucide-react"
import { CATEGORIES, addDays, aiCategory, customerStore, docsFor, eur, fmtDate, isoDate, kmBetween, notify, now, priceOf, updateDelivery, useCustomer, withVatOf, type DocCheck, type Delivery, type Terms } from "@/phase2/external/customerStore"
import { Btn, Card, Chip, Field, Kv, Note, Screen, SectionHead, Steps, inputCls } from "@/mobile/kit"
import { city, meName } from "@/custapp/shell"
import cn from "@/utils/cn"

const STEPS = ["Route and dates", "Goods", "Documents", "Price and payment", "Check and book"]
const dayLabel = (iso: string, time: string) => {
  const d = new Date(iso + "T12:00:00")
  const diff = Math.round((new Date(isoDate(d)).getTime() - new Date(isoDate(new Date())).getTime()) / 86400000)
  return `${diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} ${time}`
}
const COUNTRY: Record<string, string> = { s2: "FR", s4: "IT" }

export function Book() {
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const draft = s.deliveries.find((d) => d.id === qs.get("draft") && d.status === "Draft")
  const tomorrow = addDays(new Date(), 1)
  const [step, setStep] = useState(draft ? 3 : 1)
  const [from, setFrom] = useState(draft?.pickupSite || "s1")
  const [to, setTo] = useState(draft?.dropSite || "s2")
  const [newAddr, setNewAddr] = useState("")
  const [pDate, setPDate] = useState(isoDate(tomorrow))
  const [pTime, setPTime] = useState("08:00")
  const [dDate, setDDate] = useState(isoDate(tomorrow))
  const [dTime, setDTime] = useState("17:00")
  const [goods, setGoods] = useState(draft?.goods || "")
  const [pallets, setPallets] = useState(String(draft?.pallets || 4))
  const [weight, setWeight] = useState(draft ? draft.weight.replace(/[^0-9]/g, "") : "620")
  const [ai, setAi] = useState<ReturnType<typeof aiCategory> | null>(draft ? { ...docsFor(draft.category), category: draft.category } : null)
  const [reading, setReading] = useState(false)
  const [docs, setDocs] = useState<DocCheck[]>(draft?.docs || [])
  const [tries, setTries] = useState<Record<string, number>>({})
  const [terms, setTerms] = useState<Terms>(s.billing.terms)
  const [myDate, setMyDate] = useState(isoDate(addDays(tomorrow, 45)))
  const [method, setMethod] = useState<"Bank transfer" | "Card">(s.billing.method)
  const [agree, setAgree] = useState(false)
  const [made, setMade] = useState<Delivery | null>(null)
  const site = (id: string) => s.sites.find((x) => x.id === id)
  const cityOf = (id: string) => (id === "new" ? (newAddr.split(",").slice(-1)[0]?.replace(/[0-9]/g, "").trim() || "New address") : (site(id)?.name.split(" ")[0] || ""))
  const fromName = cityOf(from), toName = cityOf(to)
  const price = priceOf(Number(pallets) || 1, ai?.category || "", kmBetween(fromName, toName))
  const deliverDay = new Date(dDate + "T12:00:00")
  const dueOf = (t: Terms) => (t === "On delivery" ? "On delivery" : t === "30 days" ? fmtDate(addDays(deliverDay, 30)) : t === "60 days" ? fmtDate(addDays(deliverDay, 60)) : fmtDate(new Date(myDate + "T12:00:00")))
  const myDateOk = new Date(myDate) >= deliverDay && new Date(myDate) <= addDays(deliverDay, 90)
  const runAi = () => { setReading(true); window.setTimeout(() => { const r = aiCategory(goods); setAi(r); setDocs(r.docs.map((n) => ({ name: n, status: "Missing" }))); setReading(false) }, 900) }
  const upload = (name: string) => {
    const n = (tries[name] || 0) + 1
    setTries({ ...tries, [name]: n })
    setDocs((ds) => ds.map((d) => (d.name === name ? { name, status: "Checking" } : d)))
    window.setTimeout(() => setDocs((ds) => ds.map((d) => (d.name === name ? (name === "GDP certificate" && n === 1 && !draft ? { name, status: "Problem", note: "Expired on 30 Nov 2026. Please upload the new certificate." } : { name, status: "Passed" }) : d))), 1200)
  }
  const book = () => {
    const ref = draft?.ref || `EX-${24094 + s.deliveries.filter((d) => d.id.startsWith("n")).length}`
    const due = dueOf(terms)
    const who = meName(s)
    const base: Delivery = {
      id: draft?.id || "n" + Date.now(), ref, from: `${fromName}, ES`, to: `${toName}, ${COUNTRY[to] || "ES"}`, pickupSite: from === "new" ? "s1" : from, dropSite: to,
      pickup: dayLabel(pDate, pTime), deliverBy: dayLabel(dDate, dTime), eta: dayLabel(dDate, dTime), goods: goods.trim(), pallets: Number(pallets) || 1, weight: `${Number(weight).toLocaleString("en-GB")} kg`,
      category: ai?.category || "General goods", needs: ai?.needs || "Light Commercial", price, terms, due, method, status: "Finding a carrier", progress: 0, bookedBy: who, docs,
      room: [{ who: "AI Helper", text: "Booking received. EXTRIA is finding the best carrier for this delivery.", time: now(), kind: "ai" }],
      history: [...(draft?.history || []), { when: `Today ${now()}`, text: `Booked by ${who} in the app · ${terms === "My date" ? `pay on your date (${due})` : terms === "On delivery" ? "pay on delivery" : `pay in ${terms}`}` }, { when: `Today ${now()}`, text: `AI checked ${docs.length} documents · all passed` }],
    }
    customerStore.set((x) => ({
      ...x,
      deliveries: draft ? x.deliveries.map((d) => (d.id === draft.id ? base : d)) : [base, ...x.deliveries],
      invoices: [{ id: "i" + Date.now(), no: `INV-2026-${1200 + x.invoices.length}`, deliveryId: base.id, ref, amount: withVatOf(price), issued: "After delivery", terms, due, status: "After delivery", history: [{ when: `Today ${now()}`, text: `${terms === "My date" ? "Your own date" : terms === "On delivery" ? "Pay on delivery" : "Pay in " + terms} chosen at booking` }] }, ...x.invoices],
    }))
    setMade(base)
    window.setTimeout(() => {
      updateDelivery(base.id, { status: "Carrier found", carrier: "Iberia Express Cargo", van: "7310 HJP", driver: "Carlos", progress: 0.02, room: [...base.room, { who: "AI Helper", text: "Iberia Express Cargo will do this delivery.", time: now(), kind: "ai" }] }, "Carrier found: Iberia Express Cargo")
      notify(`Carrier found for ${ref}: Iberia Express Cargo.`, `/portal/customer/deliveries/${base.id}`)
    }, 8000)
  }

  if (made) return (
    <Screen title="Booked" bottom={<div className="flex gap-3"><Btn kind="outline" className="flex-1" onClick={() => go("/home")}>Home</Btn><Btn className="flex-1" onClick={() => go(`/deliveries/${made.id}`)}>Open Delivery</Btn></div>}>
      <div className="flex flex-col items-center pt-4 text-center">
        <span className="grid size-24 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={48} /></span>
        <p className="mt-5 text-[24px] font-extrabold text-[#0B1020]">Booked: {made.ref}</p>
        <p className="mt-2 max-w-[280px] text-[14px] leading-relaxed text-[#7A8399]">EXTRIA is finding the best carrier now. We tell you as soon as one accepts.</p>
      </div>
      <Card className="mt-6"><Kv items={[["Route", `${city(made.from)} → ${city(made.to)}`], ["Pickup", made.pickup], ["Price incl. VAT", eur(withVatOf(made.price))], ["You pay", made.terms === "On delivery" ? "On delivery" : `By ${made.due}`]]} /></Card>
    </Screen>
  )

  const ok = [true, from !== to && (from !== "new" || newAddr.trim().length > 5) && dDate >= pDate, goods.trim().length > 2 && Number(pallets) > 0 && !!ai, docs.length > 0 && docs.every((d) => d.status === "Passed"), terms !== "My date" || myDateOk, agree][step]
  const next = step < 5 ? <Btn className="w-full" disabled={!ok} onClick={() => setStep(step + 1)}>Continue</Btn> : <Btn className="w-full" icon={<Truck size={17} />} disabled={!ok} onClick={book}>Book Delivery</Btn>
  return (
    <Screen title={draft ? `Finish ${draft.ref}` : "New Delivery"} back="/home" right={step > 1 && !(draft && step === 3) ? <button onClick={() => setStep(step - 1)} className="text-[13px] font-semibold text-[#315BEA]">Back</button> : undefined} bottom={next}>
      <Steps steps={STEPS} at={step} />
      {step === 1 && (
        <div className="flex flex-col gap-4">
          <Field label="Pickup"><select className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>{s.sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="new">A new address…</option></select></Field>
          {from === "new" && <Field label="New pickup address"><input className={inputCls} value={newAddr} onChange={(e) => setNewAddr(e.target.value)} placeholder="Street, number, postcode, city" /></Field>}
          <Field label="Drop-off"><select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>{s.sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          {from === to && <p className="-mt-2 text-[13px] font-semibold text-[#DC2626]">Pickup and drop-off must be different.</p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pickup day"><input type="date" className={inputCls} value={pDate} min={isoDate(new Date())} onChange={(e) => { setPDate(e.target.value); if (dDate < e.target.value) setDDate(e.target.value) }} /></Field>
            <Field label="From"><input type="time" className={inputCls} value={pTime} onChange={(e) => setPTime(e.target.value)} /></Field>
            <Field label="Deliver by"><input type="date" className={inputCls} value={dDate} min={pDate} onChange={(e) => setDDate(e.target.value)} /></Field>
            <Field label="Latest time"><input type="time" className={inputCls} value={dTime} onChange={(e) => setDTime(e.target.value)} /></Field>
          </div>
          <Note>Entrance, check-in and opening hours for these addresses go to the driver by themselves.</Note>
        </div>
      )}
      {step === 2 && (
        <div className="flex flex-col gap-4">
          <Field label="What are you sending?"><textarea className={inputCls + " h-24 py-3"} value={goods} onChange={(e) => { setGoods(e.target.value); setAi(null) }} placeholder="e.g. Vaccines in insulated boxes" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pallets"><input inputMode="numeric" className={inputCls} value={pallets} onChange={(e) => setPallets(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
            <Field label="Weight (kg)"><input inputMode="numeric" className={inputCls} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
          </div>
          {!ai && <Btn kind="soft" icon={reading ? undefined : <Sparkles size={16} />} disabled={goods.trim().length < 3 || reading} onClick={runAi}>{reading ? "The AI is reading…" : "Find the Goods Type"}</Btn>}
          {ai && (
            <div className="rounded-[24px] bg-[#F0F4FF] p-4">
              <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase text-[#315BEA]"><Sparkles size={13} /> The AI says · {ai.sure}% sure</p>
              <div className="mt-3"><Field label="Goods type"><select className={inputCls} value={ai.category} onChange={(e) => { const r = docsFor(e.target.value); setAi({ ...r, category: e.target.value, sure: 100 }); setDocs(r.docs.map((n) => ({ name: n, status: "Missing" }))) }}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field></div>
              <p className="mt-3 text-[13px] text-[#5B6478]">Van: <b className="text-[#0B1020]">{ai.needs}</b>. You will need: <b className="text-[#0B1020]">{ai.docs.join(", ")}</b>.</p>
            </div>
          )}
        </div>
      )}
      {step === 3 && (
        <div className="flex flex-col gap-3">
          <p className="text-[13px] text-[#7A8399]">Take a photo or pick a file. The AI checks each one: the right paper, readable and in date. EXTRIA makes the CMR for you.</p>
          {docs.map((d) => (
            <div key={d.name} className={cn("flex items-center gap-3 rounded-[20px] border p-4", d.status === "Problem" ? "border-[#F8CFCF] bg-[#FDECEC]" : d.status === "Passed" ? "border-[#C9EED8] bg-[#ECFDF5]" : "border-[#E8EBF3] bg-white")}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#315BEA]"><FileText size={18} /></span>
              <div className="min-w-0 flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{d.name}</p><p className={cn("text-[12px]", d.status === "Problem" ? "font-semibold text-[#DC2626]" : "text-[#7A8399]")}>{d.status === "Problem" ? d.note : d.status === "Checking" ? "The AI is checking it…" : d.status === "Passed" ? "Checked · all good" : "Not added yet"}</p></div>
              {d.status === "Checking" ? <span className="size-5 animate-spin rounded-full border-2 border-[#315BEA] border-t-transparent" /> : d.status === "Passed" ? <Check size={20} className="text-[#16A34A]" /> : <button onClick={() => upload(d.name)} className={cn("h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold", d.status === "Problem" ? "bg-[#DC2626] text-white" : "bg-[#EEF2FF] text-[#315BEA]")}>{d.status === "Problem" ? "New One" : "Add"}</button>}
            </div>
          ))}
          {draft && <p className="text-[12px] text-[#7A8399]">Saved by {draft.bookedBy}. You can finish it later from Deliveries › Waiting for you.</p>}
        </div>
      )}
      {step === 4 && (
        <div className="flex flex-col gap-4">
          <div className="rounded-[24px] bg-[#0B1020] p-5 text-white">
            <p className="text-[12px] text-white/60">Price incl. VAT</p>
            <p className="text-[30px] font-extrabold">{eur(withVatOf(price))}</p>
            <p className="mt-1 text-[12px] text-white/60">Transport {eur(price)} + VAT 21% · {fromName} → {toName} · {pallets} pallets</p>
          </div>
          <SectionHead title="When do you want to pay?" />
          <div className="-mt-1 flex flex-col gap-2">
            {([["On delivery", "Pay on delivery", "The day the goods arrive"], ["30 days", "Pay in 30 days", `By ${dueOf("30 days")}`], ["60 days", "Pay in 60 days", `By ${dueOf("60 days")}`], ["My date", "Choose my own date", "Pick the day you pay"]] as [Terms, string, string][]).map(([t, l, sub]) => (
              <button key={t} onClick={() => setTerms(t)} className={cn("flex items-center gap-3 rounded-[20px] border-2 p-4 text-left", terms === t ? "border-[#315BEA] bg-[#F3F6FF]" : "border-[#E8EBF3] bg-white")}>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", terms === t ? "border-[#315BEA]" : "border-[#D5DCEF]")}>{terms === t && <span className="size-2.5 rounded-full bg-[#315BEA]" />}</span>
                <span className="flex-1"><span className="block text-[14px] font-bold text-[#0B1020]">{l}</span><span className="text-[12px] text-[#7A8399]">{sub}</span></span>
                {t === s.billing.terms && <Chip value="Your usual" className="!bg-[#EEF2FF] !text-[#315BEA]" />}
              </button>
            ))}
          </div>
          {terms === "My date" && (
            <div className="rounded-[20px] border border-[#E8EBF3] bg-white p-4">
              <Field label="I will pay on"><input type="date" aria-label="Payment date" className={inputCls} value={myDate} min={dDate} max={isoDate(addDays(deliverDay, 90))} onChange={(e) => setMyDate(e.target.value)} /></Field>
              <p className={cn("mt-2 flex items-center gap-1.5 text-[12px]", myDateOk ? "text-[#5B6478]" : "font-semibold text-[#DC2626]")}><CalendarDays size={14} />{myDateOk ? `You pay by ${dueOf("My date")} · up to 90 days after delivery` : "Please pick a day between the delivery day and 90 days after it."}</p>
            </div>
          )}
          <SectionHead title="How?" />
          <div className="-mt-1 grid grid-cols-2 gap-2">
            {([["Bank transfer", Landmark], ["Card", CreditCard]] as const).map(([m, I]) => (
              <button key={m} onClick={() => setMethod(m)} className={cn("flex flex-col items-start gap-2 rounded-[20px] border-2 p-4 text-left", method === m ? "border-[#315BEA] bg-[#F3F6FF]" : "border-[#E8EBF3] bg-white")}><I size={20} className="text-[#315BEA]" /><span className="text-[14px] font-bold text-[#0B1020]">{m}</span><span className="text-[11px] text-[#7A8399]">{m === "Card" ? s.billing.card : "Invoice with bank details"}</span></button>
            ))}
          </div>
        </div>
      )}
      {step === 5 && (
        <div className="flex flex-col gap-4">
          <Card><Kv items={[["Pickup", `${from === "new" ? newAddr : site(from)?.name} · ${dayLabel(pDate, pTime)}`], ["Drop-off", `${site(to)?.name} · by ${dayLabel(dDate, dTime)}`], ["Goods", `${goods} · ${pallets} pallets · ${weight} kg`], ["Goods type", `${ai?.category}`], ["Documents", `${docs.length} checked by the AI`]]} /></Card>
          <Card><Kv items={[["Price incl. VAT", eur(withVatOf(price))], ["You pay", terms === "On delivery" ? "On delivery" : terms === "My date" ? `On your date: ${dueOf(terms)}` : `In ${terms}: ${dueOf(terms)}`], ["Method", method]]} /></Card>
          <Note icon={<ArrowRight size={16} />}>Next, EXTRIA finds the best carrier. You see the carrier, follow the van live and chat in the Transport Room.</Note>
          <button onClick={() => setAgree(!agree)} className="flex items-center gap-3 text-left text-[13px] text-[#0B1020]"><span className={cn("grid size-6 shrink-0 place-items-center rounded-md border-2", agree ? "border-[#315BEA] bg-[#315BEA] text-white" : "border-[#D5DCEF]")}>{agree && <Check size={14} />}</span>I confirm the details are right and accept the Customer Terms</button>
        </div>
      )}
      {step === 1 && <button onClick={() => go("/emails")} className="mt-5 flex w-full items-center justify-center gap-1.5 text-[12px] text-[#7A8399]"><Mail size={13} /> Prefer email? Write to <b className="text-[#0B1020]">orders@extria.com</b></button>}
    </Screen>
  )
}
