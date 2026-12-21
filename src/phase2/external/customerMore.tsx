import { useEffect, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import {
  AlertTriangle, Building2, CalendarDays, Check, CheckCircle2, CreditCard, Download, FileText, Landmark, LifeBuoy, Mail, MapPin, Paperclip, Phone, Plus, Send, Sparkles, Truck, UserPlus, Wallet, Warehouse,
} from "lucide-react"
import Text from "@/components/ui/Text"
import { AIBox, Btn, Chips, DataTable, DetailShell, Field, KV, Modal, Panel, Row, SearchBox, Stat, Status, SubTitle, Td, Timeline, Toolbar, inputCls, useToast } from "@/phase2/ui"
import { CodeCheck, UploadBox } from "@/phase2/external/shell"
import cn from "@/utils/cn"
import {
  CATEGORIES, addDays, aiCategory, customerStore, docsFor, eur, fmtDate, isoDate, kmBetween, notify, now, priceOf, updateDelivery, updateEmail, updateInvoice, useCustomer, withVatOf,
  type DocCheck, type Delivery, type Site, type Terms, type User,
} from "@/phase2/external/customerStore"
import { BASE, COMPANY, PortalPage, callExtria, city } from "@/phase2/external/customerKit"

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
const dayLabel = (iso: string, time: string) => {
  const d = new Date(iso + "T12:00:00")
  const t = new Date(); const diff = Math.round((new Date(isoDate(d)).getTime() - new Date(isoDate(t)).getTime()) / 86400000)
  return `${diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} ${time}`
}

/* ============================== New delivery (book in 5 steps) ============================== */
const BOOK_STEPS = ["Route and dates", "Goods", "Documents", "Price and payment", "Check and book"]
export function CustomerBook() {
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
    const base: Delivery = {
      id: draft?.id || "n" + Date.now(), ref, from: `${fromName}, ES`, to: `${toName}, ${({ s2: "FR", s4: "IT" } as Record<string, string>)[to] || "ES"}`, pickupSite: from === "new" ? "s1" : from, dropSite: to, pickup: dayLabel(pDate, pTime), deliverBy: dayLabel(dDate, dTime), eta: dayLabel(dDate, dTime),
      goods: goods.trim(), pallets: Number(pallets) || 1, weight: `${Number(weight).toLocaleString("en-GB")} kg`, category: ai?.category || "General goods", needs: ai?.needs || "Light Commercial",
      price, terms, due, method, status: "Finding a carrier", progress: 0, bookedBy: s.me === "Owner" ? "Laura Méndez" : "Jordi Puig", docs,
      room: [{ who: "AI Helper", text: "Booking received. EXTRIA is finding the best carrier for this delivery.", time: now(), kind: "ai" }],
      history: [...(draft?.history || []), { when: `Today ${now()}`, text: `Booked by ${s.me === "Owner" ? "Laura Méndez" : "Jordi Puig"} · ${terms === "My date" ? `pay on your date (${due})` : terms === "On delivery" ? "pay on delivery" : `pay in ${terms}`}` }, { when: `Today ${now()}`, text: `AI checked ${docs.length} documents · all passed` }],
    }
    customerStore.set((x) => ({
      ...x,
      deliveries: draft ? x.deliveries.map((d) => (d.id === draft.id ? base : d)) : [base, ...x.deliveries],
      invoices: [{ id: "i" + Date.now(), no: `INV-2026-${1200 + x.invoices.length}`, deliveryId: base.id, ref, amount: withVatOf(price), issued: "After delivery", terms, due, status: "After delivery", history: [{ when: `Today ${now()}`, text: `${terms === "My date" ? "Your own date" : terms === "On delivery" ? "Pay on delivery" : "Pay in " + terms} chosen at booking` }] }, ...x.invoices],
    }))
    setMade(base)
    window.setTimeout(() => {
      updateDelivery(base.id, { status: "Carrier found", carrier: "Iberia Express Cargo", van: "7310 HJP", driver: "Carlos", progress: 0.02, room: [...base.room, { who: "AI Helper", text: "Iberia Express Cargo will do this delivery.", time: now(), kind: "ai" }] }, "Carrier found: Iberia Express Cargo")
      notify(`Carrier found for ${ref}: Iberia Express Cargo.`, `${BASE}/deliveries/${base.id}`)
    }, 8000)
  }
  if (made) return (
    <PortalPage title="Delivery booked">
      <Panel className="mx-auto w-full max-w-xl text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-success-bg text-success"><CheckCircle2 size={32} /></div>
        <Text className="mt-4 text-2xl font-extrabold text-heading">Booked: {made.ref}</Text>
        <Text className="mx-auto mt-2 max-w-md text-sm text-muted">EXTRIA is finding the best carrier now. We tell you as soon as one accepts. Your Transport Room is open.</Text>
        <div className="mt-5 rounded-xl bg-surface p-4 text-left"><KV cols={2} items={[["Route", `${city(made.from)} → ${city(made.to)}`], ["Pickup", made.pickup], ["Price incl. VAT", eur(withVatOf(made.price))], ["You pay", made.terms === "On delivery" ? "On delivery" : `By ${made.due}`]]} /></div>
        <div className="mt-6 flex gap-3"><Btn kind="outline" className="h-11 flex-1 justify-center" onClick={() => { setMade(null); setStep(1); setGoods(""); setAi(null); setDocs([]); setAgree(false); go(`${BASE}/book`) }}>Book Another</Btn><Btn className="h-11 flex-1 justify-center" onClick={() => go(`${BASE}/deliveries/${made.id}`)}>Open Delivery</Btn></div>
      </Panel>
    </PortalPage>
  )
  const okStep = [true, from !== to && (from !== "new" || newAddr.trim().length > 5) && dDate >= pDate, goods.trim().length > 2 && Number(pallets) > 0 && !!ai, docs.length > 0 && docs.every((d) => d.status === "Passed"), terms !== "My date" || myDateOk, agree][step]
  return (
    <PortalPage title={draft ? `Finish booking ${draft.ref}` : "New delivery"} sub={draft ? "Your booking is saved. Upload the documents the AI asked for, then choose how to pay." : "Tell us what to move. The AI finds the goods type and the papers you need, then EXTRIA finds the carrier."}>
      <div className="grid grid-cols-[260px_1fr] gap-5">
        <Panel>
          {BOOK_STEPS.map((n, i) => {
            const k = i + 1
            const st = step > k ? "done" : step === k ? "now" : "next"
            return (
              <div key={n} className="flex gap-3">
                <div className="flex flex-col items-center"><div className={cn("grid size-8 place-items-center rounded-full text-xs font-bold", st === "done" ? "bg-success text-white" : st === "now" ? "bg-brand text-white" : "bg-neutral-bg text-muted")}>{st === "done" ? <Check size={15} /> : k}</div>{k < 5 && <div className={cn("my-1 h-7 w-px", st === "done" ? "bg-success" : "bg-border")} />}</div>
                <Text className={cn("pt-1.5 text-sm font-semibold", st === "next" ? "text-muted" : "text-heading")}>{n}</Text>
              </div>
            )
          })}
          <div className="mt-4 rounded-xl bg-surface p-3 text-xs text-muted">Prefer email? Write to <b className="text-heading">orders@extria.com</b>.</div>
        </Panel>
        <Panel>
          {step === 1 && (
            <div className="flex flex-col gap-5">
              <SubTitle>Where from and where to?</SubTitle>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Pickup"><select className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)}>{s.sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}<option value="new">A new address…</option></select></Field>
                <Field label="Drop-off"><select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>{s.sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
              </div>
              {from === "new" && <Field label="New pickup address"><input className={inputCls} value={newAddr} onChange={(e) => setNewAddr(e.target.value)} placeholder="Street, number, postcode, city" /></Field>}
              {from === to && <Text className="text-sm font-semibold text-danger">Pickup and drop-off must be different.</Text>}
              <div className="grid grid-cols-2 gap-4">
                {[site(from), site(to)].map((x, i) => x && <div key={i} className="rounded-xl bg-surface p-3 text-xs text-muted"><b className="text-heading">{x.name}</b><br />{x.address}<br />{x.hours} · {x.entrance}</div>)}
              </div>
              <SubTitle>When?</SubTitle>
              <div className="grid grid-cols-4 gap-4">
                <Field label="Pickup day"><input type="date" className={inputCls} value={pDate} min={isoDate(new Date())} onChange={(e) => { setPDate(e.target.value); if (dDate < e.target.value) setDDate(e.target.value) }} /></Field>
                <Field label="From"><input type="time" className={inputCls} value={pTime} onChange={(e) => setPTime(e.target.value)} /></Field>
                <Field label="Deliver by day"><input type="date" className={inputCls} value={dDate} min={pDate} onChange={(e) => setDDate(e.target.value)} /></Field>
                <Field label="Latest time"><input type="time" className={inputCls} value={dTime} onChange={(e) => setDTime(e.target.value)} /></Field>
              </div>
              <Text className="text-xs text-muted">Site rules (entrance, check-in, opening hours) go to the driver by themselves. <button className="font-semibold text-brand" onClick={() => go(`${BASE}/sites`)}>Manage addresses</button></Text>
            </div>
          )}
          {step === 2 && (
            <div className="flex flex-col gap-5">
              <SubTitle>What are you sending?</SubTitle>
              <Field label="Describe the goods in your own words"><textarea className={inputCls + " h-24 py-2"} value={goods} onChange={(e) => { setGoods(e.target.value); setAi(null) }} placeholder="e.g. Vaccines in insulated boxes" /></Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Number of pallets"><input className={inputCls} value={pallets} onChange={(e) => setPallets(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
                <Field label="Total weight (kg)"><input className={inputCls} value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^0-9]/g, ""))} /></Field>
              </div>
              {!ai && <Btn className="w-fit" icon={reading ? undefined : <Sparkles size={14} />} disabled={goods.trim().length < 3 || reading} onClick={runAi}>{reading ? "The AI is reading…" : "Find the Goods Type"}</Btn>}
              {ai && (
                <div className="rounded-2xl border border-shade-c7d7fd bg-shade-f0f4ff p-5">
                  <Text className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-brand"><Sparkles size={13} /> The AI says · {ai.sure}% sure</Text>
                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <Field label="Goods type"><select className={inputCls} value={ai.category} onChange={(e) => { const r = docsFor(e.target.value); setAi({ ...r, category: e.target.value, sure: 100 }); setDocs(r.docs.map((n) => ({ name: n, status: "Missing" }))) }}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
                    <Field label="Van needed"><input className={inputCls} value={ai.needs} disabled /></Field>
                  </div>
                  <Text className="mt-3 text-sm text-body">You will need: <b>{ai.docs.join(", ")}</b>. Not right? Change the goods type above.</Text>
                </div>
              )}
            </div>
          )}
          {step === 3 && (
            <div className="flex flex-col gap-4">
              <SubTitle>Upload the documents</SubTitle>
              <Text className="-mt-2 text-sm text-muted">The AI checks each one: the right paper, readable, in date and matching your goods. EXTRIA makes the CMR waybill for you.</Text>
              {docs.map((d) => (
                <div key={d.name} className={cn("rounded-2xl border p-4", d.status === "Problem" ? "border-danger/40 bg-danger-bg" : d.status === "Passed" ? "border-shade-a7f3d0 bg-shade-ecfdf5" : "border-border")}>
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 place-items-center rounded-xl bg-white text-brand"><FileText size={18} /></div>
                    <div className="flex-1"><Text className="text-sm font-bold text-heading">{d.name}</Text><Text className={cn("text-xs", d.status === "Problem" ? "font-semibold text-danger" : "text-muted")}>{d.status === "Problem" ? d.note : d.status === "Checking" ? "The AI is checking it…" : d.status === "Passed" ? "Checked by the AI · all good" : "Not uploaded yet"}</Text></div>
                    {d.status === "Checking" ? <span className="size-5 animate-spin rounded-full border-2 border-brand border-t-transparent" /> : d.status === "Passed" ? <Status value="Passed" /> : <Btn kind={d.status === "Problem" ? "danger" : "soft"} onClick={() => upload(d.name)}>{d.status === "Problem" ? "Upload New One" : "Upload"}</Btn>}
                  </div>
                </div>
              ))}
              {draft && <Text className="text-xs text-muted">Saved by {draft.bookedBy}. You can leave and finish later: it stays in My Deliveries › Waiting for you.</Text>}
            </div>
          )}
          {step === 4 && (
            <div className="flex flex-col gap-5">
              <SubTitle>Price</SubTitle>
              <div className="rounded-2xl bg-surface p-5">
                <KV cols={3} items={[["Transport", eur(price)], ["VAT (21%)", eur(Math.round(price * 21) / 100)], ["Total", <b key="t" className="text-lg text-heading">{eur(withVatOf(price))}</b>]]} />
                <Text className="mt-2 text-xs text-muted">{fromName} → {toName} · {pallets} pallets · {ai?.category}. The price is fixed when you book.</Text>
              </div>
              <SubTitle>When do you want to pay?</SubTitle>
              <div className="grid grid-cols-2 gap-3">
                {([["On delivery", "Pay on delivery", "The day the goods arrive"], ["30 days", "Pay in 30 days", `By ${dueOf("30 days")}`], ["60 days", "Pay in 60 days", `By ${dueOf("60 days")}`], ["My date", "Choose my own date", "Pick the day you pay"]] as [Terms, string, string][]).map(([t, l, sub]) => (
                  <label key={t} className={cn("flex cursor-pointer gap-3 rounded-2xl border-2 p-4", terms === t ? "border-brand bg-shade-f8faff" : "border-border")}>
                    <input type="radio" className="mt-1" checked={terms === t} onChange={() => setTerms(t)} />
                    <div><Text className="text-sm font-bold text-heading">{l}{t === s.billing.terms ? <span className="ml-2 rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-bold text-brand">Your usual</span> : null}</Text><Text className="text-xs text-muted">{sub}</Text></div>
                  </label>
                ))}
              </div>
              {terms === "My date" && (
                <div className="rounded-2xl border border-border p-4">
                  <div className="flex items-end gap-4">
                    <Field label="I will pay on"><input type="date" aria-label="Payment date" className={inputCls} value={myDate} min={dDate} max={isoDate(addDays(deliverDay, 90))} onChange={(e) => setMyDate(e.target.value)} /></Field>
                    <Text className="pb-3 text-sm text-body"><CalendarDays size={15} className="mr-1 inline text-brand" />{myDateOk ? `You pay by ${dueOf("My date")}` : ""}</Text>
                  </div>
                  <Text className={cn("mt-2 text-xs", myDateOk ? "text-muted" : "font-semibold text-danger")}>{myDateOk ? "Any day from the delivery day up to 90 days after it." : "Please pick a day between the delivery day and 90 days after it."}</Text>
                </div>
              )}
              <SubTitle>How?</SubTitle>
              <div className="grid grid-cols-2 gap-3">
                {([["Bank transfer", Landmark, "We send the invoice with our bank details"], ["Card", CreditCard, `${s.billing.card} · charged on the pay day`]] as const).map(([m, I, sub]) => (
                  <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4", method === m ? "border-brand bg-shade-f8faff" : "border-border")}><input type="radio" checked={method === m} onChange={() => setMethod(m)} /><I size={18} className="text-brand" /><div><Text className="text-sm font-bold text-heading">{m}</Text><Text className="text-xs text-muted">{sub}</Text></div></label>
                ))}
              </div>
            </div>
          )}
          {step === 5 && (
            <div className="flex flex-col gap-5">
              <SubTitle>Check and book</SubTitle>
              <KV cols={2} items={[["Pickup", `${from === "new" ? newAddr : site(from)?.name} · ${dayLabel(pDate, pTime)}`], ["Drop-off", `${site(to)?.name} · by ${dayLabel(dDate, dTime)}`], ["Goods", `${goods} · ${pallets} pallets · ${weight} kg`], ["Goods type", `${ai?.category} · ${ai?.needs}`], ["Documents", `${docs.length} checked by the AI`], ["Price incl. VAT", eur(withVatOf(price))], ["You pay", terms === "On delivery" ? "On delivery" : terms === "My date" ? `On your date: ${dueOf(terms)}` : `In ${terms}: ${dueOf(terms)}`], ["Method", method]]} />
              <AIBox title="What happens next">EXTRIA finds the best carrier (the AI ranks them, a person sends the offer). You see the carrier, follow the van live, and chat in the Transport Room.</AIBox>
              <label className="flex items-center gap-2 text-sm text-body"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I confirm the details are right and accept the Customer Terms</label>
            </div>
          )}
          <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
            {step > 1 ? <Btn kind="outline" onClick={() => setStep(step - 1)}>Back</Btn> : <Btn kind="outline" onClick={() => go(BASE)}>Cancel</Btn>}
            {step < 5 ? <Btn disabled={!okStep} onClick={() => setStep(step + 1)}>Continue</Btn> : <Btn icon={<Truck size={14} />} disabled={!okStep} onClick={book}>Book Delivery</Btn>}
          </div>
        </Panel>
      </div>
    </PortalPage>
  )
}

/* ============================== Invoices & payments ============================== */
const toPayStates = ["To pay", "Due soon", "Overdue", "Disputed"]
export function CustomerInvoices() {
  const go = useNavigate()
  const s = useCustomer()
  const [tab, setTab] = useState<"To pay" | "After delivery" | "Paid">("To pay")
  const [q, setQ] = useState("")
  const lists = { "To pay": s.invoices.filter((i) => toPayStates.includes(i.status)), "After delivery": s.invoices.filter((i) => i.status === "After delivery"), Paid: s.invoices.filter((i) => i.status === "Paid") }
  const list = lists[tab].filter((i) => !q.trim() || [i.no, i.ref].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
  const sum = (a: typeof s.invoices) => eur(a.reduce((n, i) => n + i.amount, 0))
  return (
    <PortalPage title="Invoices & payments" sub="You choose when to pay for each delivery: on delivery, in 30 or 60 days, or on your own date. Pay by card or bank transfer.">
      <div className="grid grid-cols-4 gap-4">
        <Stat label="To pay" value={sum(lists["To pay"])} sub={`${lists["To pay"].length} invoices`} onClick={() => setTab("To pay")} />
        <Stat label="Overdue" value={sum(s.invoices.filter((i) => i.status === "Overdue"))} sub="Please pay these first" subColor="var(--color-danger)" />
        <Stat label="After delivery" value={sum(lists["After delivery"])} sub="Invoiced when delivered" onClick={() => setTab("After delivery")} />
        <Stat label="Paid" value={sum(lists.Paid)} sub="This year" subColor="var(--color-success)" onClick={() => setTab("Paid")} />
      </div>
      <Toolbar>
        <Chips options={["To pay", "After delivery", "Paid"] as const} value={tab} onChange={setTab} counts={{ "To pay": lists["To pay"].length, "After delivery": lists["After delivery"].length, Paid: lists.Paid.length }} />
        <SearchBox value={q} onChange={setQ} placeholder="Search by invoice or delivery" />
      </Toolbar>
      <DataTable head={["Invoice", "Delivery", "Amount", "When you pay", tab === "Paid" ? "Paid on" : "Pay by", "Status", ""]} isEmpty={list.length === 0} empty="Nothing here.">
        {list.map((i) => (
          <Row key={i.id} onClick={() => go(`${BASE}/invoices/${i.id}`)}>
            <Td className="font-bold text-heading">{i.no}</Td><Td>{i.ref}</Td><Td className="font-semibold text-heading">{eur(i.amount)}</Td>
            <Td>{i.terms === "My date" ? "Your own date" : i.terms === "On delivery" ? "On delivery" : `In ${i.terms}`}</Td><Td>{tab === "Paid" ? i.paidOn : i.due}</Td><Td><Status value={i.status} /></Td>
            <Td>{["To pay", "Due soon", "Overdue"].includes(i.status) && <Btn kind={i.status === "Overdue" ? "primary" : "soft"} onClick={() => go(`${BASE}/invoices/${i.id}?pay=1`)}>Pay Now</Btn>}</Td>
          </Row>
        ))}
      </DataTable>
      <Panel title="Your usual terms" right={<Btn kind="ghost" onClick={() => go(`${BASE}/account`)}>Change</Btn>}>
        <Text className="text-sm text-body">{s.billing.terms === "On delivery" ? "Pay on delivery" : `Pay in ${s.billing.terms}`} · {s.billing.method} · invoices go to {s.billing.email}. This is only the suggestion when you book; you can pick other terms or your own date for each delivery.</Text>
      </Panel>
    </PortalPage>
  )
}

export function CustomerInvoice() {
  const { id } = useParams()
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const inv = s.invoices.find((i) => i.id === id)
  const [tab, setTab] = useState("overview")
  const [pay, setPay] = useState(qs.get("pay") === "1")
  const [how, setHow] = useState<"Card" | "Bank transfer">(s.billing.method)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [why, setWhy] = useState("")
  const [toast, show] = useToast()
  if (!inv) return <PortalPage title="Invoice not found"><Btn className="w-fit" onClick={() => go(`${BASE}/invoices`)}>Back to Invoices</Btn></PortalPage>
  const d = s.deliveries.find((x) => x.id === inv.deliveryId)
  const open = ["To pay", "Due soon", "Overdue"].includes(inv.status)
  const net = Math.round((inv.amount / 1.21) * 100) / 100
  return (
    <DetailShell backLabel="Invoices & Payments" onBack={() => go(`${BASE}/invoices`)} crumb={inv.no} status={<Status value={inv.status} />}
      tabs={[["overview", "Overview"], ["history", "History"]]} tab={tab} setTab={setTab}
      actions={<>
        {inv.status !== "After delivery" && <Btn kind="outline" icon={<Download size={14} />} onClick={() => show(`${inv.no}.pdf downloaded`)}>Download PDF</Btn>}
        {open && <Btn kind="outline" onClick={() => setAsk(true)}>Question About This Invoice</Btn>}
        {open && <Btn icon={<Wallet size={14} />} onClick={() => setPay(true)}>Pay Now</Btn>}
      </>}
      header={
        <div className="flex items-center gap-5">
          <div className="grid size-16 place-items-center rounded-2xl bg-brand-light text-brand"><Wallet size={26} /></div>
          <div className="flex-1"><Text as="h2" className="text-xl font-bold text-heading">{eur(inv.amount)}</Text><Text className="mt-1 text-sm text-muted">{inv.no} · delivery {inv.ref} · {inv.terms === "My date" ? "your own date" : inv.terms === "On delivery" ? "pay on delivery" : `pay in ${inv.terms}`}</Text></div>
          <div className={cn("rounded-xl px-5 py-3 text-center", inv.status === "Overdue" ? "bg-danger-bg" : "bg-shade-eff6ff")}><Text className={cn("text-lg font-extrabold", inv.status === "Overdue" ? "text-danger" : "text-brand")}>{inv.status === "Paid" ? inv.paidOn : inv.due}</Text><Text className="text-xs font-semibold text-muted">{inv.status === "Paid" ? "Paid on" : "Pay by"}</Text></div>
        </div>}>
      {tab === "overview" && (
        <div className="grid grid-cols-2 gap-5">
          <Panel title="Invoice" className="border border-border shadow-none!"><KV cols={1} items={[["Invoice number", inv.no], ["Issued", inv.issued], ["Transport", eur(net)], ["VAT (21%)", eur(Math.round((inv.amount - net) * 100) / 100)], ["Total", <b key="t">{eur(inv.amount)}</b>], ["Sent to", s.billing.email]]} /></Panel>
          <div className="flex flex-col gap-5">
            <Panel title="Payment" className="border border-border shadow-none!">
              {inv.status === "Paid" && <Text className="flex items-center gap-2 text-sm font-semibold text-success"><CheckCircle2 size={16} /> Paid on {inv.paidOn} · {inv.method}</Text>}
              {inv.status === "After delivery" && <Text className="text-sm text-body">The invoice is made when the delivery is done. You pay {inv.terms === "On delivery" ? "on the delivery day" : `by ${inv.due}`}.</Text>}
              {inv.status === "Disputed" && <><Text className="text-sm text-body"><b>Your question:</b> {inv.dispute}</Text><Text className="mt-2 text-sm text-muted">EXTRIA Finance is checking it. You don’t need to pay until they answer.</Text></>}
              {(open || inv.status === "Checking" as string) && <Text className="text-sm text-body">{inv.status === "Overdue" ? `This was due on ${inv.due}. Please pay as soon as you can.` : `Please pay by ${inv.due}.`}</Text>}
              {open && <Btn className="mt-3" icon={<Wallet size={14} />} onClick={() => setPay(true)}>Pay Now</Btn>}
            </Panel>
            {d && <Panel title="Delivery" className="border border-border shadow-none!"><Text className="text-sm text-body">{d.ref} · {city(d.from)} → {city(d.to)} · {d.status}</Text><Btn kind="ghost" className="mt-1" onClick={() => go(`${BASE}/deliveries/${d.id}`)}>Open Delivery</Btn></Panel>}
          </div>
        </div>
      )}
      {tab === "history" && <Panel className="border border-border shadow-none!"><Timeline items={[...inv.history].reverse()} /></Panel>}
      {pay && open && (
        <Modal title={`Pay ${eur(inv.amount)}`} sub={`${inv.no} · delivery ${inv.ref}`} onClose={() => setPay(false)}
          footer={<><Btn kind="outline" onClick={() => setPay(false)}>Cancel</Btn><Btn disabled={busy} onClick={() => {
            setBusy(true)
            window.setTimeout(() => {
              updateInvoice(inv.id, { status: "Paid", paidOn: fmtDate(new Date()), method: how === "Card" ? `Card · ${s.billing.card}` : "Bank transfer" }, how === "Card" ? `Paid by card (${s.billing.card})` : "Bank transfer received")
              setBusy(false); setPay(false); show("Payment received. Thank you.")
            }, 1500)
          }}>{busy ? "Paying…" : how === "Card" ? `Pay ${eur(inv.amount)}` : "I Have Paid"}</Btn></>}>
          <div className="flex flex-col gap-3">
            {(["Card", "Bank transfer"] as const).map((m) => <label key={m} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3", how === m ? "border-brand bg-shade-f8faff" : "border-border")}><input type="radio" checked={how === m} onChange={() => setHow(m)} />{m === "Card" ? <CreditCard size={17} className="text-brand" /> : <Landmark size={17} className="text-brand" />}<Text className="text-sm font-semibold text-heading">{m === "Card" ? `Card · ${s.billing.card}` : "Bank transfer"}</Text></label>)}
            {how === "Bank transfer" && <div className="rounded-xl bg-surface p-3"><KV cols={1} items={[["Pay to", "EXTRIA Logistics S.L."], ["IBAN", "ES12 0049 1500 0512 3456 7890"], ["Reference", inv.no], ["Amount", eur(inv.amount)]]} /></div>}
          </div>
        </Modal>
      )}
      {ask && (
        <Modal title="Question about this invoice" sub="EXTRIA Finance answers within 1 working day. You don’t pay until it is sorted." onClose={() => setAsk(false)}
          footer={<><Btn kind="outline" onClick={() => setAsk(false)}>Cancel</Btn><Btn disabled={!why.trim()} onClick={() => { updateInvoice(inv.id, { status: "Disputed", dispute: why.trim() }, `You asked: ${why.trim()}`); setAsk(false); show("Sent to EXTRIA Finance") }}>Send</Btn></>}>
          <textarea className={inputCls + " h-28 py-2"} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. The price is different from the booking." />
        </Modal>
      )}
      {toast}
    </DetailShell>
  )
}

/* ============================== Email requests ============================== */
export function CustomerEmails() {
  const go = useNavigate()
  const s = useCustomer()
  const [f, setF] = useState<"All" | "Question for you" | "Being checked" | "Delivery created">("All")
  const list = s.emails.filter((e) => f === "All" || e.status === f)
  return (
    <PortalPage title="Email requests" sub="Send your delivery requests by email. The AI reads them and makes a booking; a person at EXTRIA checks it.">
      <div className="flex items-center gap-5 rounded-2xl bg-white p-5 preserve-2">
        <div className="grid size-12 place-items-center rounded-xl bg-brand-light text-brand"><Mail size={22} /></div>
        <div className="flex-1"><Text className="font-bold text-heading">Email your requests to orders@extria.com</Text><Text className="text-sm text-muted">Write from your company email. Say where from, where to, when, and what. Attach the invoice and packing list. If something is missing, we ask you here.</Text></div>
        <Btn kind="outline" onClick={() => { navigator.clipboard?.writeText("orders@extria.com"); }}>Copy Address</Btn>
      </div>
      <Toolbar><Chips options={["All", "Question for you", "Being checked", "Delivery created"] as const} value={f} onChange={setF} counts={{ All: s.emails.length, "Question for you": s.emails.filter((e) => e.status === "Question for you").length, "Being checked": s.emails.filter((e) => e.status === "Being checked").length, "Delivery created": s.emails.filter((e) => e.status === "Delivery created").length }} /></Toolbar>
      <DataTable head={["Subject", "Received", "Attachments", "Delivery", "Status"]} isEmpty={list.length === 0} empty="No emails here.">
        {list.map((e) => (
          <Row key={e.id} onClick={() => go(`${BASE}/emails/${e.id}`)}>
            <Td className="font-semibold text-heading">{e.subject}</Td><Td>{e.received}</Td><Td>{e.attachments.length || "—"}</Td>
            <Td>{e.deliveryId ? s.deliveries.find((d) => d.id === e.deliveryId)?.ref : "—"}</Td><Td><Status value={e.status} /></Td>
          </Row>
        ))}
      </DataTable>
    </PortalPage>
  )
}

export function CustomerEmail() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const e = s.emails.find((x) => x.id === id)
  const [tab, setTab] = useState("email")
  const [answer, setAnswer] = useState("")
  const [toast, show] = useToast()
  if (!e) return <PortalPage title="Email not found"><Btn className="w-fit" onClick={() => go(`${BASE}/emails`)}>Back</Btn></PortalPage>
  const d = s.deliveries.find((x) => x.id === e.deliveryId)
  const send = () => {
    updateEmail(e.id, { status: "Being checked", answer: answer.trim(), fields: e.fields.map((f) => (f[2] === "low" ? [f[0], answer.trim(), "high"] : f)) as typeof e.fields }, `You answered: ${answer.trim()}`)
    show("Thank you. EXTRIA is making the booking.")
    window.setTimeout(() => {
      const nid = "n" + Date.now()
      const nd: Delivery = { id: nid, ref: "EX-24095", from: "Barcelona, ES", to: "Lyon, FR", pickupSite: "s1", dropSite: "s2", pickup: "Fri 08:00", deliverBy: "Fri 18:00", eta: "Fri 18:00", goods: "Medical devices", pallets: 4, weight: "620 kg", category: "Medical devices", needs: "Light Commercial", price: 1040, terms: "30 days", due: fmtDate(addDays(new Date(), 33)), method: "Bank transfer", status: "Finding a carrier", progress: 0, bookedBy: "EXTRIA from your email", fromEmail: e.id,
        docs: [{ name: "Commercial invoice", status: "Passed" }, { name: "CE declaration", status: "Passed" }], room: [{ who: "AI Helper", text: "Made from your email. EXTRIA is finding the best carrier.", time: now(), kind: "ai" }], history: [{ when: `Today ${now()}`, text: "Created by EXTRIA from your email" }] }
      customerStore.set((x) => ({ ...x, deliveries: [nd, ...x.deliveries] }))
      updateEmail(e.id, { status: "Delivery created", deliveryId: nid }, "EXTRIA created delivery EX-24095")
      notify("Your email request is booked as EX-24095.", `${BASE}/deliveries/${nid}`)
    }, 2500)
  }
  return (
    <DetailShell backLabel="Email Requests" onBack={() => go(`${BASE}/emails`)} crumb={e.subject} status={<Status value={e.status} />}
      tabs={[["email", "Email and booking"], ["history", "History"]]} tab={tab} setTab={setTab}
      actions={<>{d && <Btn onClick={() => go(`${BASE}/deliveries/${d.id}`)}>Open {d.ref}</Btn>}<Btn kind="outline" icon={<Phone size={14} />} onClick={() => callExtria("About my email request", "")}>Call EXTRIA</Btn></>}
      header={<div className="flex items-center gap-5"><div className="grid size-16 place-items-center rounded-2xl bg-brand-light text-brand"><Mail size={26} /></div><div><Text as="h2" className="text-xl font-bold text-heading">{e.subject}</Text><Text className="mt-1 text-sm text-muted">From you to orders@extria.com · {e.received}</Text></div></div>}>
      {tab === "email" && (
        <div className="grid grid-cols-2 gap-5">
          <Panel title="Your email" className="border border-border shadow-none!">
            <Text className="whitespace-pre-line text-sm leading-relaxed text-body">{e.body}</Text>
            {e.attachments.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{e.attachments.map((a) => <span key={a} className="flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-body"><Paperclip size={12} /> {a}</span>)}</div>}
          </Panel>
          <div className="flex flex-col gap-5">
            {e.status === "Question for you" && (
              <Panel title="EXTRIA has a question" className="border-2 border-warning shadow-none!">
                <Text className="text-sm font-semibold text-heading">{e.question}</Text>
                <textarea className={inputCls + " mt-3 h-20 py-2"} value={answer} onChange={(x) => setAnswer(x.target.value)} placeholder="Your answer" />
                <Btn className="mt-3" icon={<Send size={14} />} disabled={!answer.trim()} onClick={send}>Send Answer</Btn>
              </Panel>
            )}
            {e.status === "Being checked" && <AIBox title="Being checked">Thank you{e.answer ? ` (“${e.answer}”)` : ""}. A person at EXTRIA is making the booking now.</AIBox>}
            {e.status === "Duplicate" && <AIBox title="Already booked">This looks like the same request as {d?.ref}. Nothing was booked twice. If it is a new delivery, reply to the email or call EXTRIA.</AIBox>}
            <Panel title="What the AI understood" className="border border-border shadow-none!">
              {e.fields.map(([k, v, c]) => <div key={k} className="flex items-center justify-between gap-3 border-b border-neutral-bg py-2 text-sm last:border-0"><span className="text-muted">{k}</span><span className={cn("text-right font-semibold", c === "low" ? "text-shade-d97706" : "text-heading")}>{v}</span></div>)}
              <Text className="mt-2 text-xs text-muted">Orange means the AI was not sure. A person checks everything before booking.</Text>
            </Panel>
          </div>
        </div>
      )}
      {tab === "history" && <Panel className="border border-border shadow-none!"><Timeline items={[...e.history].reverse()} /></Panel>}
      {toast}
    </DetailShell>
  )
}

/* ============================== Addresses & sites ============================== */
export function CustomerSites() {
  const go = useNavigate()
  const s = useCustomer()
  const [q, setQ] = useState("")
  const list = s.sites.filter((x) => !q.trim() || [x.name, x.address].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <PortalPage title="Addresses & sites" sub="Your pickup and drop-off places. The goods entrance, check-in and opening hours go to every driver, so they find the right door." right={<Btn icon={<Plus size={14} />} onClick={() => go(`${BASE}/sites/new`)}>Add Address</Btn>}>
      <Toolbar><SearchBox value={q} onChange={setQ} placeholder="Search addresses" /></Toolbar>
      <div className="grid grid-cols-2 gap-4">
        {list.map((x) => (
          <button key={x.id} onClick={() => go(`${BASE}/sites/${x.id}`)} className="rounded-2xl bg-white p-5 text-left preserve-2 hover:shadow-md">
            <div className="flex items-start gap-3">
              <div className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand"><Warehouse size={20} /></div>
              <div className="flex-1"><Text className="font-bold text-heading">{x.name}</Text><Text className="text-sm text-muted">{x.address}</Text></div>
              <Status value={x.kind} dot={false} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-body"><span><b>Entrance:</b> {x.entrance}</span><span><b>Hours:</b> {x.hours}</span></div>
            <Text className="mt-3 text-xs text-muted">Checked {x.checked}</Text>
          </button>
        ))}
      </div>
    </PortalPage>
  )
}

export function CustomerSite() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const isNew = id === "new"
  const ex = s.sites.find((x) => x.id === id)
  const [f, setF] = useState<Site>(ex || { id: "s" + Date.now(), name: "", address: "", entrance: "", checkin: "", hours: "Mon–Fri 08:00–17:00", parking: "", safety: "No special rules", contact: "", checked: "Not yet checked by a driver", kind: "Both" })
  const [toast, show] = useToast()
  const used = s.deliveries.filter((d) => d.pickupSite === id || d.dropSite === id)
  if (!isNew && !ex) return <PortalPage title="Address not found"><Btn className="w-fit" onClick={() => go(`${BASE}/sites`)}>Back</Btn></PortalPage>
  const set = (k: keyof Site) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    customerStore.set((x) => ({ ...x, sites: isNew ? [...x.sites, f] : x.sites.map((y) => (y.id === f.id ? f : y)) }))
    if (isNew) go(`${BASE}/sites/${f.id}`, { replace: true }); show(isNew ? "Address added" : "Saved. Drivers see the new details.")
  }
  return (
    <PortalPage title={isNew ? "Add an address" : f.name} sub={isNew ? "Add a place you send from or deliver to." : `${f.address} · checked ${f.checked}`} right={<><Btn kind="outline" onClick={() => go(`${BASE}/sites`)}>Back</Btn><Btn disabled={!f.name.trim() || !f.address.trim()} onClick={save}>{isNew ? "Add Address" : "Save Changes"}</Btn></>}>
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Address" className="col-span-2">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Name"><input className={inputCls} value={f.name} onChange={set("name")} placeholder="e.g. Madrid warehouse" /></Field>
            <Field label="Used for"><select className={inputCls} value={f.kind} onChange={set("kind")}><option>Pickup</option><option>Drop-off</option><option>Both</option></select></Field>
            <div className="col-span-2"><Field label="Full address"><input className={inputCls} value={f.address} onChange={set("address")} placeholder="Street, number, postcode, city" /></Field></div>
          </div>
          <SubTitle>For the driver</SubTitle>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Goods entrance"><input className={inputCls} value={f.entrance} onChange={set("entrance")} placeholder="e.g. Gate 4 on the side street" /></Field>
            <Field label="Check-in"><input className={inputCls} value={f.checkin} onChange={set("checkin")} placeholder="e.g. Security booth, show ID" /></Field>
            <Field label="Opening hours"><input className={inputCls} value={f.hours} onChange={set("hours")} /></Field>
            <Field label="Parking"><input className={inputCls} value={f.parking} onChange={set("parking")} placeholder="Where the van waits" /></Field>
            <Field label="Safety"><input className={inputCls} value={f.safety} onChange={set("safety")} placeholder="e.g. Hi-vis vest required" /></Field>
            <Field label="Contact on site"><input className={inputCls} value={f.contact} onChange={set("contact")} placeholder="Name or desk and phone" /></Field>
          </div>
        </Panel>
        <div className="flex flex-col gap-5">
          <Panel title="Kept up to date"><Text className="text-sm text-body">Drivers can send notes when something changes (for example a closed gate). EXTRIA checks them and updates the address. Last check: {f.checked}.</Text></Panel>
          {!isNew && <Panel title={`Deliveries here (${used.length})`}>{used.length === 0 ? <Text className="text-sm text-muted">None yet.</Text> : used.map((d) => <button key={d.id} onClick={() => go(`${BASE}/deliveries/${d.id}`)} className="flex w-full items-center justify-between border-b border-neutral-bg py-2 text-left text-sm last:border-0"><span className="font-semibold text-heading">{d.ref}</span><Status value={d.status === "Draft" ? "Waiting for you" : d.status} /></button>)}</Panel>}
        </div>
      </div>
      {toast}
    </PortalPage>
  )
}

/* ============================== Team ============================== */
const ROLE_CAN: Record<User["role"], string[]> = {
  "Account owner": ["Book and follow deliveries", "Transport Rooms and calls", "Invoices and payments", "Invite and manage the team", "Company details and billing"],
  Booker: ["Book and follow deliveries", "Transport Rooms and calls", "Addresses & sites"],
  "Finance (invoices only)": ["See and pay invoices", "Download invoices and proof of delivery"],
}
export function CustomerTeam() {
  const go = useNavigate()
  const s = useCustomer()
  const owner = s.me === "Owner"
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ name: "", email: "", phone: "", role: "Booker" as User["role"] })
  const [toast, show] = useToast()
  return (
    <PortalPage title="Team" sub="People at your company who can use EXTRIA. Each person has their own login and phone code." right={owner && <Btn icon={<UserPlus size={14} />} onClick={() => setAdd(true)}>Invite a Person</Btn>}>
      <div className="grid grid-cols-3 gap-4">{(Object.keys(ROLE_CAN) as User["role"][]).map((r) => <Panel key={r} title={r}><Text className="text-xs text-muted">{ROLE_CAN[r].join(" · ")}</Text></Panel>)}</div>
      <DataTable head={["Name", "Email", "Role", "Status", "Last sign-in"]} isEmpty={false} empty="">
        {s.users.map((u) => <Row key={u.email} onClick={() => go(`${BASE}/team/${slug(u.email)}`)}><Td className="font-semibold text-heading">{u.name}</Td><Td>{u.email}</Td><Td>{u.role}</Td><Td><Status value={u.status} /></Td><Td>{u.last}</Td></Row>)}
      </DataTable>
      {!owner && <Text className="text-xs text-muted">Only the account owner can invite or change people.</Text>}
      {add && (
        <Modal title="Invite a person" sub="They get an email to set a password, then a code on their phone each time they sign in." onClose={() => setAdd(false)}
          footer={<><Btn kind="outline" onClick={() => setAdd(false)}>Cancel</Btn><Btn disabled={!f.name.trim() || !f.email.includes("@")} onClick={() => { customerStore.set((x) => ({ ...x, users: [...x.users, { ...f, name: f.name.trim(), email: f.email.trim(), status: "Invited", last: "—", since: "Invited today" }] })); setAdd(false); show(`Invitation sent to ${f.email}`); setF({ name: "", email: "", phone: "", role: "Booker" }) }}>Send Invitation</Btn></>}>
          <div className="flex flex-col gap-3">
            <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Work email"><input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Mobile (for the sign-in code)"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+34 6.." /></Field>
            <Field label="Role"><select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as User["role"] })}><option>Booker</option><option>Finance (invoices only)</option><option>Account owner</option></select></Field>
            <Text className="text-xs text-muted">{ROLE_CAN[f.role].join(" · ")}</Text>
          </div>
        </Modal>
      )}
      {toast}
    </PortalPage>
  )
}

export function CustomerMember() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const u = s.users.find((x) => slug(x.email) === id)
  const [off, setOff] = useState(false)
  const [toast, show] = useToast()
  if (!u) return <PortalPage title="Person not found"><Btn className="w-fit" onClick={() => go(`${BASE}/team`)}>Back to Team</Btn></PortalPage>
  const owner = s.me === "Owner"
  const isMe = u.name === (owner ? "Laura Méndez" : "Jordi Puig")
  const set = (p: Partial<User>, msg: string) => { customerStore.set((x) => ({ ...x, users: x.users.map((y) => (y.email === u.email ? { ...y, ...p } : y)) })); show(msg) }
  return (
    <PortalPage title={u.name} sub={`${u.role} · ${u.email}`} right={<>
      <Btn kind="outline" onClick={() => go(`${BASE}/team`)}>Back to Team</Btn>
      {owner && !isMe && u.status === "Invited" && <Btn kind="outline" onClick={() => show(`Invitation sent again to ${u.email}`)}>Resend Invitation</Btn>}
      {owner && !isMe && (u.status === "Deactivated" ? <Btn kind="success" onClick={() => set({ status: "Active" }, `${u.name} can sign in again`)}>Turn Login Back On</Btn> : <Btn kind="danger" onClick={() => setOff(true)}>Turn Off Login</Btn>)}
    </>}>
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Details"><KV cols={1} items={[["Status", <Status key="s" value={u.status} />], ["Mobile", u.phone], ["Since", u.since], ["Last sign-in", u.last]]} /></Panel>
        <Panel title="Role" className="col-span-2">
          {owner && !isMe ? <select className={inputCls + " max-w-xs"} value={u.role} onChange={(e) => set({ role: e.target.value as User["role"] }, "Role changed")}><option>Account owner</option><option>Booker</option><option>Finance (invoices only)</option></select> : <Text className="font-semibold text-heading">{u.role}</Text>}
          <SubTitle>What {u.name.split(" ")[0]} can do</SubTitle>
          {ROLE_CAN[u.role].map((c) => <Text key={c} className="flex items-center gap-2 py-1 text-sm text-body"><CheckCircle2 size={15} className="text-success" /> {c}</Text>)}
        </Panel>
      </div>
      {off && <Modal title={`Turn off ${u.name}’s login?`} sub="They can’t sign in any more. Their bookings stay." onClose={() => setOff(false)} footer={<><Btn kind="outline" onClick={() => setOff(false)}>Cancel</Btn><Btn kind="danger" onClick={() => { set({ status: "Deactivated" }, `${u.name} can no longer sign in`); setOff(false) }}>Turn Off</Btn></>}><span /></Modal>}
      {toast}
    </PortalPage>
  )
}

/* ============================== Account & documents ============================== */
export function CustomerAccount() {
  const s = useCustomer()
  const owner = s.me === "Owner"
  const [bill, setBill] = useState(s.billing)
  const [pw, setPw] = useState(false)
  const [card, setCard] = useState(false)
  const [toast, show] = useToast()
  const setDoc = (name: string, status: "Checking" | "Passed" | "Valid", expiry?: string) => customerStore.set((x) => ({ ...x, docs: x.docs.map((d) => (d.name === name ? { ...d, status, expiry: expiry || d.expiry } : d)) }))
  return (
    <PortalPage title="Account & documents" sub="Your company, its checks, billing and your sign-in.">
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Company" className="col-span-2" right={<Btn kind="ghost" onClick={() => callExtria("Change company details")}>Ask EXTRIA to Change</Btn>}>
          <KV cols={2} items={[["Company", s.company.name], ["Tax number (CIF)", s.company.taxId], ["Address", s.company.address], ["Phone", s.company.phone], ["Industry", s.company.industry], ["Customer since", s.company.since]]} />
        </Panel>
        <Panel title="Your EXTRIA contact"><div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-full bg-brand-light font-bold text-brand">AF</div><div><Text className="font-bold text-heading">Albert Flores</Text><Text className="text-xs text-muted">Account manager</Text></div></div><Btn kind="outline" className="mt-4 w-full justify-center" icon={<Phone size={14} />} onClick={() => callExtria("Question for my account manager")}>Call EXTRIA</Btn></Panel>
      </div>
      <Panel title="Company checks and documents" right={<Status value="Verified" />}>
        {s.docs.map((d) => (
          <div key={d.name} className="flex items-center gap-4 border-b border-neutral-bg py-3 last:border-0">
            <div className="grid size-10 place-items-center rounded-xl bg-brand-light text-brand"><FileText size={17} /></div>
            <div className="flex-1"><Text className="text-sm font-semibold text-heading">{d.name}</Text><Text className="text-xs text-muted">{d.expiry}</Text></div>
            <Status value={d.status} />
            {owner && <Btn kind={d.status === "Expiring Soon" ? "primary" : "soft"} icon={<Plus size={14} />} onClick={() => { setDoc(d.name, "Checking"); show("Uploaded. The AI is reading it."); window.setTimeout(() => setDoc(d.name, d.status === "Passed" ? "Passed" : "Valid", d.status === "Passed" ? "Checked today" : "Expires 31 Jan 2028"), 2200) }}>Upload New</Btn>}
          </div>
        ))}
      </Panel>
      <div className="grid grid-cols-2 gap-5">
        {owner ? (
          <Panel title="Billing" right={<Btn kind="soft" onClick={() => { customerStore.set((x) => ({ ...x, billing: bill })); show("Billing saved") }}>Save</Btn>}>
            <div className="flex flex-col gap-4">
              <Field label="Invoices go to"><input className={inputCls} value={bill.email} onChange={(e) => setBill({ ...bill, email: e.target.value })} /></Field>
              <Field label="Usual payment terms (suggested when you book)"><select className={inputCls} value={bill.terms} onChange={(e) => setBill({ ...bill, terms: e.target.value as Terms })}><option value="On delivery">Pay on delivery</option><option value="30 days">Pay in 30 days</option><option value="60 days">Pay in 60 days</option></select></Field>
              <Field label="Usual way to pay"><select className={inputCls} value={bill.method} onChange={(e) => setBill({ ...bill, method: e.target.value as "Card" | "Bank transfer" })}><option>Bank transfer</option><option>Card</option></select></Field>
              <div className="flex items-center justify-between rounded-xl bg-surface p-3"><Text className="flex items-center gap-2 text-sm text-heading"><CreditCard size={16} className="text-brand" /> {s.billing.card}</Text><Btn kind="ghost" onClick={() => setCard(true)}>Change Card</Btn></div>
              <Text className="text-xs text-muted">For each delivery you can still pick other terms or your own payment date.</Text>
            </div>
          </Panel>
        ) : <Panel title="Billing"><Text className="text-sm text-muted">Billing is managed by your account owner.</Text></Panel>}
        <Panel title="Sign-in and security">
          <KV cols={1} items={[["Email", owner ? "l.mendez@iberiapharma.es" : "j.puig@iberiapharma.es"], ["Phone for codes", owner ? "+34 600 ••• 421" : "+34 600 ••• 019"], ["Password", "Changed 2 months ago"]]} />
          <Btn kind="outline" className="mt-4" onClick={() => setPw(true)}>Change Password</Btn>
        </Panel>
      </div>
      {pw && <Modal title="Change password" sub="Use at least 8 characters." onClose={() => setPw(false)} footer={<><Btn kind="outline" onClick={() => setPw(false)}>Cancel</Btn><Btn onClick={() => { setPw(false); show("Password changed") }}>Save</Btn></>}><div className="flex flex-col gap-3"><Field label="Current password"><input type="password" className={inputCls} /></Field><Field label="New password"><input type="password" className={inputCls} /></Field></div></Modal>}
      {card && <Modal title="Change card" sub="We check it is you with a code first." onClose={() => setCard(false)} footer={<Btn kind="outline" onClick={() => setCard(false)}>Close</Btn>}>
        <div className="flex flex-col gap-3"><Field label="Card number"><input className={inputCls} placeholder="•••• •••• •••• ••••" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Expiry"><input className={inputCls} placeholder="MM/YY" /></Field><Field label="CVC"><input className={inputCls} placeholder="•••" /></Field></div>
          <CodeCheck to="your phone" onDone={() => { customerStore.set((x) => ({ ...x, billing: { ...x.billing, card: "Mastercard ending 2290" } })); setCard(false); show("Card saved") }} /></div>
      </Modal>}
      {toast}
    </PortalPage>
  )
}

/* ============================== Help & support ============================== */
const FAQ = [
  ["How do I change a delivery?", "Before pickup, write in the delivery’s Transport Room or call EXTRIA. You can cancel it yourself until the driver picks up."],
  ["When do I pay?", "You choose when you book: on delivery, in 30 or 60 days, or on your own date. Invoices are in Invoices & Payments."],
  ["Can I talk to the driver?", "Yes, in the Transport Room. Phone numbers stay hidden, and you never call the carrier directly."],
  ["Which documents do I need?", "The AI tells you when you book, based on your goods, and checks each one you upload."],
]
export function CustomerSupport() {
  const go = useNavigate()
  const s = useCustomer()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ topic: "", ref: "", text: "" })
  const [faq, setFaq] = useState(-1)
  return (
    <PortalPage title="Help & support" sub="Ask a question here, by phone, or in a delivery’s Transport Room. The AI answers first; a person at EXTRIA takes over when needed." right={<><Btn kind="outline" icon={<Phone size={14} />} onClick={() => callExtria()}>Call EXTRIA</Btn><Btn icon={<Plus size={14} />} onClick={() => setOpen(true)}>Ask a Question</Btn></>}>
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Your questions" className="col-span-2">
          <DataTable head={["Number", "About", "Delivery", "Opened", "Status"]} isEmpty={s.tickets.length === 0} empty="No questions yet.">
            {s.tickets.map((t) => <Row key={t.id} onClick={() => go(`${BASE}/support/${t.id}`)}><Td className="font-bold text-heading">{t.no}</Td><Td>{t.topic}</Td><Td>{t.ref || "—"}</Td><Td>{t.opened}</Td><Td><Status value={t.status} /></Td></Row>)}
          </DataTable>
        </Panel>
        <Panel title="Common questions">
          {FAQ.map(([q, a], i) => <div key={q} className="border-b border-neutral-bg py-2 last:border-0"><button className="w-full text-left text-sm font-semibold text-heading" onClick={() => setFaq(faq === i ? -1 : i)}>{q}</button>{faq === i && <Text className="mt-1 text-sm text-muted">{a}</Text>}</div>)}
        </Panel>
      </div>
      {open && (
        <Modal title="Ask a question" sub="The AI answers straight away. You can ask for a person at any time." onClose={() => setOpen(false)}
          footer={<><Btn kind="outline" onClick={() => setOpen(false)}>Cancel</Btn><Btn disabled={!f.topic.trim() || !f.text.trim()} onClick={() => {
            const id = "t" + Date.now()
            customerStore.set((x) => ({ ...x, tickets: [{ id, no: `SUP-${3302 + x.tickets.length}`, topic: f.topic.trim(), ref: f.ref, status: "Answered", opened: `Today ${now()}`, msgs: [{ who: `${s.me === "Owner" ? "Laura Méndez" : "Jordi Puig"} (you)`, text: f.text.trim(), time: now() }, { who: "AI Helper", text: f.ref ? `I’ve looked at ${f.ref}. A person from EXTRIA will confirm the details here shortly.` : "Thank you. A person from EXTRIA will answer here shortly.", time: now(), kind: "ai" }] }, ...x.tickets] }))
            setOpen(false); setF({ topic: "", ref: "", text: "" }); go(`${BASE}/support/${id}`)
          }}>Send</Btn></>}>
          <div className="flex flex-col gap-3">
            <Field label="About"><input className={inputCls} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="e.g. Change the drop-off time" /></Field>
            <Field label="Delivery (optional)"><select className={inputCls} value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })}><option value="">None</option>{s.deliveries.filter((d) => d.status !== "Draft").map((d) => <option key={d.id}>{d.ref}</option>)}</select></Field>
            <Field label="Your question"><textarea className={inputCls + " h-24 py-2"} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
    </PortalPage>
  )
}

export function CustomerTicket() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const t = s.tickets.find((x) => x.id === id)
  const [msg, setMsg] = useState("")
  useEffect(() => {
    if (!t || t.status !== "Answered" || t.msgs.some((m) => m.who.includes("EXTRIA Support"))) return
    const h = window.setTimeout(() => customerStore.set((x) => ({ ...x, tickets: x.tickets.map((y) => (y.id === t.id ? { ...y, msgs: [...y.msgs, { who: "Sofia Marin (EXTRIA Support)", text: "Hello, I’m on it and will update you here within the hour.", time: now() }] } : y)) })), 4000)
    return () => window.clearTimeout(h)
  }, [t?.id])
  if (!t) return <PortalPage title="Question not found"><Btn className="w-fit" onClick={() => go(`${BASE}/support`)}>Back</Btn></PortalPage>
  const me = `${s.me === "Owner" ? "Laura Méndez" : "Jordi Puig"} (you)`
  const set = (p: Partial<typeof t>) => customerStore.set((x) => ({ ...x, tickets: x.tickets.map((y) => (y.id === t.id ? { ...y, ...p } : y)) }))
  const d = s.deliveries.find((x) => x.ref === t.ref)
  return (
    <PortalPage title={`${t.no} · ${t.topic}`} sub={`Opened ${t.opened}${t.ref ? ` · ${t.ref}` : ""}`} right={<><Btn kind="outline" onClick={() => go(`${BASE}/support`)}>Back</Btn>{d && <Btn kind="outline" onClick={() => go(`${BASE}/deliveries/${d.id}`)}>Open {d.ref}</Btn>}{t.status !== "Closed" ? <Btn kind="success" onClick={() => set({ status: "Closed" })}>Mark as Solved</Btn> : <Btn kind="outline" onClick={() => set({ status: "Open" })}>Open Again</Btn>}</>}>
      <Panel>
        <div className="flex flex-col gap-3">
          {t.msgs.map((m, i) => m.kind === "ai" ? <div key={i} className="max-w-[80%] rounded-xl border border-shade-c7d7fd bg-shade-f0f4ff px-4 py-2.5 text-sm text-body"><span className="mr-1.5 rounded bg-brand px-1 py-0.5 text-[10px] font-bold text-white">AI</span>{m.text}<span className="ml-2 text-[11px] text-muted">{m.time}</span></div>
            : <div key={i} className={cn("max-w-[70%]", m.who.includes("(you)") && "ml-auto")}><Text className={cn("mb-1 text-[11px] font-semibold text-muted", m.who.includes("(you)") && "text-right")}>{m.who} · {m.time}</Text><div className={cn("rounded-2xl px-4 py-2.5 text-sm", m.who.includes("(you)") ? "bg-brand text-white" : "bg-surface text-body")}>{m.text}</div></div>)}
        </div>
        {t.status !== "Closed" && <div className="mt-4 flex gap-2"><input className={inputCls} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && msg.trim()) { set({ status: "Open", msgs: [...t.msgs, { who: me, text: msg.trim(), time: now() }] }); setMsg("") } }} placeholder="Write a reply…" /><Btn icon={<Send size={14} />} disabled={!msg.trim()} onClick={() => { set({ status: "Open", msgs: [...t.msgs, { who: me, text: msg.trim(), time: now() }] }); setMsg("") }}>Send</Btn></div>}
      </Panel>
    </PortalPage>
  )
}
