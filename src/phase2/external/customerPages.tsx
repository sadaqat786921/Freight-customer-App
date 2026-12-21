import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import {
  AlertTriangle, BadgeCheck, Camera, Check, CheckCircle2, Clock, Download, FileText, Mail, MapPin, MessageSquare, Pause, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing,
  Play, Plus, Send, ShieldCheck, Sparkles, Star, Truck, Wallet, X,
} from "lucide-react"
import Text from "@/components/ui/Text"
import Button from "@/components/ui/Button"
import { AIBox, Bar, Btn, Chips, DataTable, DetailShell, Field, KV, Modal, Panel, Row, SearchBox, Stat, Status, SubTitle, Td, Timeline, Toolbar, TwoLine, inputCls, useToast } from "@/phase2/ui"
import { CodeCheck, UploadBox } from "@/phase2/external/shell"
import { FleetMap, LiveMap } from "@/phase2/map"
import cn from "@/utils/cn"
import { customerStore, eur, now, updateDelivery, updateInvoice, useCustomer, withVatOf, termsLabel, type Delivery } from "@/phase2/external/customerStore"
import { AlertRow, AuthShell, AuthTitle, BASE, COMPANY, PortalPage, Stars, callExtria, city, customerAlerts, running, statusOf, trackOf } from "@/phase2/external/customerKit"

/* ============================== Sign in / forgot password ============================== */
export function CustomerLogin() {
  const go = useNavigate()
  const [email, setEmail] = useState("l.mendez@iberiapharma.es")
  const [pw, setPw] = useState("")
  const [show, setShow] = useState(false)
  const [step, setStep] = useState(0)
  const [err, setErr] = useState("")
  return (
    <AuthShell>
      {step === 0 ? (
        <>
          <AuthTitle title="Welcome back" sub="Sign in to your EXTRIA customer account." />
          <div className="flex flex-col gap-4">
            <Field label="Email"><input className={inputCls} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr("") }} /></Field>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-wide text-body">Password</Text>
                <button className="text-[13px] font-medium text-brand" onClick={() => go(`${BASE}/forgot`)}>Forgot password?</button>
              </div>
              <div className="relative">
                <input className={inputCls + " pr-16"} type={show ? "text" : "password"} value={pw} onChange={(e) => { setPw(e.target.value); setErr("") }} placeholder="Your password" />
                <button className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
              </div>
            </div>
            <Btn className="mt-1 h-11 w-full justify-center" onClick={() => (!email.includes("@") ? setErr("Please enter your email.") : !pw ? setErr("Please enter your password.") : setStep(1))}>Sign In</Btn>
            {err && <Text role="alert" className="text-sm font-semibold text-danger">{err}</Text>}
          </div>
          <div className="mt-6 rounded-xl bg-surface px-4 py-3 text-center text-sm text-body">First time here? <button className="font-semibold text-brand" onClick={() => go(`${BASE}/signup`)}>Open your invitation</button></div>
        </>
      ) : (
        <>
          <AuthTitle title="Check it’s you" sub="For your safety we sent a code to the phone ending in 421." />
          <CodeCheck to="your phone" onDone={() => { customerStore.set((x) => ({ ...x, me: email.trim().toLowerCase().startsWith("j.puig") ? "Booker" : "Owner" })); go(BASE) }} />
          <button className="mt-5 text-sm font-semibold text-muted hover:text-heading" onClick={() => setStep(0)}>← Use a different account</button>
        </>
      )}
      <Text className={cn("text-shade-9ca3af!", "preserve-46")}>Account owner: l.mendez@iberiapharma.es · Booker: j.puig@iberiapharma.es</Text>
    </AuthShell>
  )
}

export function CustomerForgot() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [pw, setPw] = useState("")
  return (
    <AuthShell>
      {step === 0 && <><AuthTitle title="Reset your password" sub="We send a code to your email to check it is you." /><div className="flex flex-col gap-4"><Field label="Email"><input className={inputCls} defaultValue="l.mendez@iberiapharma.es" /></Field><CodeCheck to="your email" onDone={() => setStep(1)} /></div></>}
      {step === 1 && <><AuthTitle title="Choose a new password" sub="Use at least 8 characters." /><div className="flex flex-col gap-4"><Field label="New password"><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 8 characters" /></Field><Btn className="h-11 w-full justify-center" disabled={pw.length < 8} onClick={() => setStep(2)}>Save New Password</Btn></div></>}
      {step === 2 && <div className="flex flex-col items-start gap-4"><div className="grid size-14 place-items-center rounded-2xl bg-success-bg text-success"><CheckCircle2 size={28} /></div><AuthTitle title="Password changed" sub="You can now sign in with your new password." /><Btn className="h-11 w-full justify-center" onClick={() => go(`${BASE}/login`)}>Back to Sign In</Btn></div>}
      {step < 2 && <button className="mt-6 text-sm font-semibold text-muted hover:text-heading" onClick={() => go(`${BASE}/login`)}>← Back to sign in</button>}
    </AuthShell>
  )
}

/* ============================== Sign-up from the invitation ============================== */
const SIGNUP: [string, string][] = [["Password", "Your login"], ["Company", "Details from your call"], ["Company papers", "Registration and tax ID"], ["Your ID", "ID card and selfie"], ["Billing", "Invoices and payment terms"]]
export function CustomerSignup() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [up, setUp] = useState<Record<string, boolean>>({})
  const [photos, setPhotos] = useState(false)
  const [checking, setChecking] = useState(false)
  const [terms, setTerms] = useState("30 days")
  const papers = ["Company registration", "Tax ID (CIF) certificate"]
  const done = step === 6
  const Head = ({ title, sub }: { title: string; sub: string }) => <div className="mb-6"><Text className="text-xs font-bold uppercase tracking-wide text-brand">Step {step} of {SIGNUP.length}</Text><Text className="mt-1.5 text-2xl font-extrabold text-heading">{title}</Text><Text className="mt-1 text-sm leading-relaxed text-muted">{sub}</Text></div>
  const Foot = ({ next, label = "Continue", disabled, icon }: { next?: () => void; label?: string; disabled?: boolean; icon?: React.ReactNode }) => (
    <div className="mt-8 flex items-center justify-between border-t border-border pt-5"><Btn kind="outline" onClick={() => setStep(step - 1)}>Back</Btn>{next && <Btn disabled={disabled} icon={icon} onClick={next}>{label}</Btn>}</div>
  )
  const side = (
    <div className="flex flex-col gap-8">
      <div><Text className="text-[26px] font-extrabold leading-tight text-white">{done ? "You’re all set" : "Open your EXTRIA account"}</Text><Text className="mt-2 text-sm leading-relaxed text-white/50">Invitation for {COMPANY} S.L. · l.mendez@iberiapharma.es</Text></div>
      <div className="flex flex-col">
        {SIGNUP.map(([name, hint], i) => {
          const n = i + 1
          const st = done || step > n ? "done" : step === n ? "now" : "next"
          return (
            <div key={name} className="flex gap-3">
              <div className="flex flex-col items-center"><div className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", st === "done" ? "bg-success text-white" : st === "now" ? "bg-brand text-white" : "bg-white/10 text-white/50")}>{st === "done" ? <Check size={15} /> : n}</div>{i < SIGNUP.length - 1 && <div className={cn("my-1 h-6 w-px", st === "done" ? "bg-success/60" : "bg-white/15")} />}</div>
              <div className="pt-1"><Text className={cn("text-sm font-semibold", st === "next" ? "text-white/50" : "text-white")}>{name}</Text><Text className="text-xs text-white/40">{hint}</Text></div>
            </div>
          )
        })}
      </div>
    </div>
  )
  return (
    <AuthShell side={side} wide>
      {step === 0 && (
        <div>
          <span className="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">You’re invited</span>
          <Text className="mt-4 text-[28px] font-extrabold leading-tight text-heading">Welcome to EXTRIA, Laura</Text>
          <Text className="mt-2 text-sm leading-relaxed text-body">Albert Flores from EXTRIA invited {COMPANY} S.L. to book deliveries online. Finish these steps to open your account. Your details from the call are already filled in.</Text>
          <div className="mt-6 rounded-2xl border border-border p-5">
            <Text className="text-xs font-bold uppercase tracking-wide text-muted">Have these ready</Text>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {([[FileText, "Company papers", "Registration and tax ID"], [Camera, "Your ID card", "And a phone for a selfie"], [Mail, "Billing email", "Where invoices go"], [Wallet, "Payment terms", "On delivery, 30 or 60 days"]] as const).map(([Icon, t, d]) => (
                <div key={t} className="flex gap-3 rounded-xl bg-surface p-3"><div className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand"><Icon size={17} /></div><div><Text className="text-sm font-semibold text-heading">{t}</Text><Text className="text-xs text-muted">{d}</Text></div></div>
              ))}
            </div>
          </div>
          <Btn className="mt-8 h-11 w-full justify-center" onClick={() => setStep(1)}>Start</Btn>
          <Text className="mt-4 text-center text-xs text-muted">Already have an account? <button className="font-semibold text-brand" onClick={() => go(`${BASE}/login`)}>Sign in</button></Text>
        </div>
      )}
      {step === 1 && (
        <div>
          <Head title="Create your password" sub="You sign in with your email and this password. We then send a code to your phone each time." />
          <div className="flex flex-col gap-4">
            <Field label="Email"><input className={inputCls} defaultValue="l.mendez@iberiapharma.es" disabled /></Field>
            <Field label="Password"><input type="password" className={inputCls} defaultValue="secretpass" /></Field>
            <label className="flex items-center gap-2 text-sm text-body"><input type="checkbox" defaultChecked /> I accept the Customer Terms</label>
            <CodeCheck to="your email" onDone={() => setStep(2)} />
          </div>
          <Foot />
        </div>
      )}
      {step === 2 && (
        <div>
          <Head title="Company details" sub="Filled in from your call with EXTRIA. Please check them." />
          <div className="grid grid-cols-2 gap-4">
            <Field label="Company"><input className={inputCls} defaultValue="Iberia Pharma Labs S.L." /></Field>
            <Field label="Tax number (CIF)"><input className={inputCls} defaultValue="ESB65432109" /></Field>
            <Field label="Address"><input className={inputCls} defaultValue="Carrer de la Indústria 88, 08025 Barcelona" /></Field>
            <Field label="Phone"><input className={inputCls} defaultValue="+34 932 118 400" /></Field>
            <Field label="Your name"><input className={inputCls} defaultValue="Laura Méndez" /></Field>
            <Field label="Your role"><input className={inputCls} defaultValue="Logistics Manager" /></Field>
          </div>
          <Foot next={() => setStep(3)} label="Looks Right" />
        </div>
      )}
      {step === 3 && (
        <div>
          <Head title="Company papers" sub="We check your company is real and allowed to trade. The AI reads each paper for you." />
          <div className="flex flex-col gap-3">{papers.map((n) => <UploadBox key={n} label={n} done={up[n]} onDone={() => setUp({ ...up, [n]: true })} />)}</div>
          <Foot next={() => setStep(4)} disabled={papers.some((p) => !up[p])} />
        </div>
      )}
      {step === 4 && (
        <div>
          <Head title="Your ID check" sub="A photo of your ID card or passport and a selfie. We check they match." />
          <div className="grid grid-cols-2 gap-4">
            {["ID card or passport", "Selfie"].map((n) => <div key={n} className={cn("flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed", photos ? "border-shade-a7f3d0 bg-shade-ecfdf5 text-success" : "border-border bg-surface text-muted")}>{photos ? <CheckCircle2 size={26} /> : <Camera size={26} />}<Text className="text-sm font-semibold">{n}{photos ? " · taken" : ""}</Text></div>)}
          </div>
          {photos ? <Foot next={() => setStep(5)} /> : <Foot next={() => setPhotos(true)} label="Take Photos" icon={<Camera size={14} />} />}
        </div>
      )}
      {step === 5 && (
        <div>
          <Head title="Billing" sub="Where we send invoices and how you usually pay. You can still choose for each delivery when you book." />
          <div className="flex flex-col gap-4">
            <Field label="Billing email"><input className={inputCls} defaultValue="facturas@iberiapharma.es" /></Field>
            <div>
              <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-body">Usual payment terms</Text>
              <div className="grid grid-cols-3 gap-2">{["On delivery", "30 days", "60 days"].map((t) => <label key={t} className={cn("flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold", terms === t ? "border-brand bg-shade-f8faff text-heading" : "border-border text-body")}><input type="radio" checked={terms === t} onChange={() => setTerms(t)} /> {t === "On delivery" ? "Pay on delivery" : `Pay in ${t}`}</label>)}</div>
              <Text className="mt-2 text-xs text-muted">When you book, you can also pick your own payment date.</Text>
            </div>
          </div>
          <Foot next={() => { setStep(6); setChecking(true); window.setTimeout(() => setChecking(false), 1800) }} label="Finish" />
        </div>
      )}
      {step === 6 && checking && (
        <div>
          <Text className="text-2xl font-extrabold text-heading">Checking your details…</Text>
          <Text className="mt-1 text-sm text-muted">Until every check passes, you can look around but not book.</Text>
          <div className="mt-6 flex flex-col gap-2">{["Company registration and owners", "Tax number", "Your ID and selfie", "Sanctions lists"].map((n) => <div key={n} className="flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm text-body"><span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />{n}</div>)}</div>
        </div>
      )}
      {step === 6 && !checking && (
        <div className="flex flex-col items-center text-center">
          <div className="grid size-16 place-items-center rounded-full bg-success-bg text-success"><BadgeCheck size={32} /></div>
          <Text className="mt-4 text-2xl font-extrabold text-heading">You’re verified</Text>
          <Text className="mt-2 max-w-md text-sm leading-relaxed text-muted">You can book your first delivery now. Add your pickup and drop-off addresses once, and invite your team so they can book too.</Text>
          <div className="mt-6 flex w-full gap-3"><Btn kind="outline" className="h-11 flex-1 justify-center" onClick={() => go(BASE)}>Go to Home</Btn><Btn className="h-11 flex-1 justify-center" onClick={() => go(`${BASE}/book`)}>Book a Delivery</Btn></div>
        </div>
      )}
    </AuthShell>
  )
}

/* ============================== Home ============================== */
const POS: [number, number][] = [[585, 345], [330, 400], [745, 228], [150, 495]]
export function CustomerHome() {
  const go = useNavigate()
  const s = useCustomer()
  const run = running(s)
  const alerts = customerAlerts(s)
  const toPay = s.invoices.filter((i) => ["To pay", "Due soon", "Overdue"].includes(i.status)).reduce((a, i) => a + i.amount, 0)
  const waiting = s.deliveries.filter((d) => d.status === "Draft").length + s.emails.filter((e) => e.status === "Question for you").length
  const onMap = run.filter((d) => d.status === "On the way" || d.status === "Picked Up")
  return (
    <PortalPage title="Home" sub={`Good afternoon, ${s.me === "Owner" ? "Laura" : "Jordi"}. Here is how your deliveries are doing.`}>
      <div className="grid grid-cols-4 gap-4">
        <Stat label="Active deliveries" value={run.length} sub={run.some((d) => d.risk || d.problem) ? `${run.filter((d) => d.risk || d.problem).length} may be late` : "All on time"} subColor={run.some((d) => d.risk || d.problem) ? "#D97706" : "var(--color-success)"} onClick={() => go(`${BASE}/deliveries`)} />
        <Stat label="Arriving today" value={run.filter((d) => d.eta.startsWith("Today")).length} sub="Follow them live" onClick={() => go(`${BASE}/tracking`)} />
        <Stat label="Waiting for you" value={waiting} sub="Documents or a question" subColor={waiting ? "#D97706" : undefined} pill={waiting ? "To do" : undefined} pillVariant="warning" onClick={() => go(`${BASE}/alerts`)} />
        {s.me === "Owner" ? <Stat label="To pay" value={eur(toPay)} sub={s.invoices.some((i) => i.status === "Overdue") ? "1 invoice overdue" : "No late invoices"} subColor={s.invoices.some((i) => i.status === "Overdue") ? "var(--color-danger)" : undefined} onClick={() => go(`${BASE}/invoices`)} />
          : <Stat label="Delivered" value={s.deliveries.filter((d) => d.status === "Delivered").length} sub="This month" subColor="var(--color-success)" onClick={() => go(`${BASE}/deliveries?tab=Delivered`)} />}
      </div>
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Needs your attention" className="col-span-2" right={<Btn kind="ghost" onClick={() => go(`${BASE}/alerts`)}>See All ({alerts.length})</Btn>}>
          {alerts.length === 0 ? <Text className="py-6 text-center text-sm text-muted">Nothing needs you right now.</Text> : alerts.slice(0, 5).map((a) => <AlertRow key={a.id} a={a} />)}
        </Panel>
        <Panel title="On the road now" right={<Btn kind="ghost" onClick={() => go(`${BASE}/tracking`)}>Open Map</Btn>}>
          <FleetMap height={250} onOpen={(id) => go(`${BASE}/deliveries/${id}`)} items={onMap.map((d, i) => ({ id: d.id, ref: d.ref, pos: POS[i] || [500, 300], state: (d.problem ? "problem" : d.risk ? "delay" : "ok") as "problem" | "delay" | "ok", label: `${d.ref} · ETA ${d.eta.replace(/^Today /, "")}` }))} />
          <Text className="mt-3 text-xs text-muted">{onMap.length} on the road · {run.length - onMap.length} waiting for pickup</Text>
        </Panel>
      </div>
      <div className="grid grid-cols-3 gap-5">
        <Panel title="Your deliveries now" className="col-span-2" right={<Btn kind="ghost" onClick={() => go(`${BASE}/deliveries`)}>See All</Btn>}>
          {run.length === 0 && <Text className="py-6 text-center text-sm text-muted">No deliveries running. <button className="font-semibold text-brand" onClick={() => go(`${BASE}/book`)}>Book one</button></Text>}
          {run.map((d) => (
            <button key={d.id} onClick={() => go(`${BASE}/deliveries/${d.id}`)} className="flex w-full items-center gap-4 border-b border-neutral-bg py-3 text-left last:border-0">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><Truck size={18} /></div>
              <div className="min-w-0 flex-1"><Text className="text-sm font-bold text-heading">{d.ref} · {city(d.from)} → {city(d.to)}</Text><Text className="text-xs text-muted">{d.carrier || "Finding a carrier"} · {d.status === "On the way" || d.status === "Picked Up" ? `Arriving ${d.eta}` : `Pickup ${d.pickup}`}</Text></div>
              <div className="w-28"><Bar value={Math.round(d.progress * 100)} color={d.risk ? "var(--color-warning)" : "var(--color-brand)"} /></div>
              <Status value={statusOf(d)} />
            </button>
          ))}
        </Panel>
        <Panel title="Book a delivery">
          <Text className="text-sm text-body">Tell us what to move and where. The AI finds the goods type and the papers you need, then EXTRIA finds the carrier.</Text>
          <Btn className="mt-4 w-full justify-center" icon={<Plus size={14} />} onClick={() => go(`${BASE}/book`)}>New Delivery</Btn>
          <div className="mt-4 rounded-xl bg-surface p-3">
            <Text className="flex items-center gap-1.5 text-sm font-semibold text-heading"><Mail size={14} /> Or send an email</Text>
            <Text className="mt-1 text-xs text-muted">Write to <b className="text-heading">orders@extria.com</b> and the AI turns it into a delivery. <button className="font-semibold text-brand" onClick={() => go(`${BASE}/emails`)}>See your emails</button></Text>
          </div>
        </Panel>
      </div>
    </PortalPage>
  )
}

/* ============================== My deliveries ============================== */
export function CustomerDeliveries() {
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const [tab, setTab] = useState<"Active" | "Waiting for you" | "Delivered" | "Cancelled">((qs.get("tab") as "Delivered") || "Active")
  const [q, setQ] = useState("")
  const lists = { Active: running(s), "Waiting for you": s.deliveries.filter((d) => d.status === "Draft"), Delivered: s.deliveries.filter((d) => d.status === "Delivered"), Cancelled: s.deliveries.filter((d) => d.status === "Cancelled") }
  const list = lists[tab].filter((d) => !q.trim() || [d.ref, d.from, d.to, d.goods, d.carrier].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <PortalPage title="My deliveries" sub="Every delivery you booked, by the website or by email. Open one for live tracking, the Transport Room, documents and payment." right={<Btn kind="outline" icon={<MapPin size={14} />} onClick={() => go(`${BASE}/tracking`)}>Live Tracking</Btn>}>
      <div className="grid grid-cols-4 gap-4">
        <Stat label="Active" value={lists.Active.length} sub="Booked or on the road" onClick={() => setTab("Active")} />
        <Stat label="Finding a carrier" value={lists.Active.filter((d) => d.status === "Finding a carrier").length} sub="EXTRIA is on it" />
        <Stat label="Waiting for you" value={lists["Waiting for you"].length} sub="Finish the booking" subColor={lists["Waiting for you"].length ? "#D97706" : undefined} onClick={() => setTab("Waiting for you")} />
        <Stat label="Delivered" value={lists.Delivered.length} sub="Recent" subColor="var(--color-success)" onClick={() => setTab("Delivered")} />
      </div>
      <Toolbar>
        <Chips options={["Active", "Waiting for you", "Delivered", "Cancelled"] as const} value={tab} onChange={setTab} counts={{ Active: lists.Active.length, "Waiting for you": lists["Waiting for you"].length, Delivered: lists.Delivered.length, Cancelled: lists.Cancelled.length }} />
        <SearchBox value={q} onChange={setQ} placeholder="Search by reference, city, goods or carrier" />
      </Toolbar>
      <DataTable head={["Reference", "Route", "Goods", "Carrier", tab === "Delivered" ? "Delivered" : "Pickup", tab === "Delivered" ? "Rating" : "Arrival", "Status"]} isEmpty={list.length === 0} empty="Nothing here.">
        {list.map((d) => (
          <Row key={d.id} onClick={() => go(d.status === "Draft" ? `${BASE}/book?draft=${d.id}` : `${BASE}/deliveries/${d.id}`)}>
            <Td className="font-bold text-heading">{d.ref}</Td><Td>{city(d.from)} → {city(d.to)}</Td><Td>{d.goods} · {d.pallets} pallets</Td>
            <Td>{d.carrier || <span className="text-muted">{d.status === "Draft" ? "—" : "Finding a carrier"}</span>}</Td>
            <Td>{d.status === "Delivered" ? d.pod?.time : d.pickup}</Td>
            <Td>{d.status === "Delivered" ? (d.rating ? <Stars n={d.rating.stars} size={13} /> : <span className="font-semibold text-brand">Rate now</span>) : d.eta || "—"}</Td>
            <Td><Status value={statusOf(d)} /></Td>
          </Row>
        ))}
      </DataTable>
    </PortalPage>
  )
}

/* ============================== One delivery ============================== */
export function CustomerDelivery() {
  const { id } = useParams()
  return <DeliveryPage key={id} />
}
const STEPS = ["Booked", "Carrier found", "Picked up", "On the way", "Delivered"]
const stepAt = (d: Delivery) => ({ "Finding a carrier": 0, "Carrier found": 1, "Picked Up": 2, "On the way": 3, Delivered: 4 } as Record<string, number>)[d.status] ?? 0

function DeliveryPage() {
  const { id } = useParams()
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const d = s.deliveries.find((x) => x.id === id)
  const [tab, setTab] = useState("overview")
  const [msg, setMsg] = useState("")
  const [problem, setProblem] = useState(false)
  const [pKind, setPKind] = useState("It is late")
  const [pText, setPText] = useState("")
  const [cancel, setCancel] = useState(false)
  const [cReason, setCReason] = useState("")
  const [rate, setRate] = useState(qs.get("rate") === "1")
  const [stars, setStars] = useState(0)
  const [rText, setRText] = useState("")
  const [toast, show] = useToast()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (tab === "room" && d?.unread) updateDelivery(d.id, { unread: 0 }) }, [tab, d?.id, d?.unread])
  if (!d) return <PortalPage title="Delivery not found"><Btn className="w-fit" onClick={() => go(`${BASE}/deliveries`)}>Back to My Deliveries</Btn></PortalPage>
  const inv = s.invoices.find((i) => i.deliveryId === d.id)
  const delivered = d.status === "Delivered"
  const cancelled = d.status === "Cancelled"
  const beforePickup = d.status === "Finding a carrier" || d.status === "Carrier found"
  const moving = d.status === "On the way" || d.status === "Picked Up"
  const at = stepAt(d)
  const owner = s.me === "Owner"
  const me = owner ? "Laura Méndez (you)" : "Jordi Puig (you)"
  const pickSite = s.sites.find((x) => x.id === d.pickupSite)
  const dropSite = s.sites.find((x) => x.id === d.dropSite)
  const send = () => { if (!msg.trim()) return; updateDelivery(d.id, { room: [...d.room, { who: me, text: msg.trim(), time: now() }] }); setMsg(""); window.setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50) }
  const bubble = (m: Delivery["room"][number]) => {
    if (m.kind === "break" || m.kind === "back" || m.kind === "alert") return <div className={cn("rounded-xl border px-4 py-3 text-sm", m.kind === "break" ? "border-shade-c7d7fd bg-shade-f0f4ff text-heading" : m.kind === "back" ? "border-shade-a7f3d0 bg-shade-ecfdf5 text-heading" : "border-danger/30 bg-danger-bg text-danger")}><Text className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted">{m.kind === "break" ? "Driver break" : m.kind === "back" ? "Back on the road" : "Alert"} · {m.time}</Text>{m.text}</div>
    if (m.kind === "ai" || m.who.startsWith("AI")) return <div className="mx-auto max-w-[85%] rounded-xl border border-shade-c7d7fd bg-shade-f0f4ff px-4 py-2.5 text-sm text-body"><span className="mr-1.5 rounded bg-brand px-1 py-0.5 text-[10px] font-bold text-white">AI</span>{m.text}<span className="ml-2 text-[11px] text-muted">{m.time}</span></div>
    const mine = m.who.includes("(you)")
    return <div className={cn("max-w-[70%]", mine && "ml-auto")}><Text className={cn("mb-1 text-[11px] font-semibold text-muted", mine && "text-right")}>{m.who} · {m.time}</Text><div className={cn("rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-tr-sm bg-brand text-white" : "rounded-tl-sm bg-white text-body shadow-sm")}>{m.text}</div></div>
  }
  const carrierPanel = (
    <Panel title="Carrier" className="border border-border shadow-none!">
      {d.carrier ? (
        <>
          <div className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-xl bg-brand-light text-brand"><Truck size={20} /></div><div><Text className="font-bold text-heading">{d.carrier}</Text><Text className="text-xs text-muted">Van {d.van} · driver {d.driver}</Text></div></div>
          <Text className="mt-3 text-xs text-muted">Talk to the carrier and driver in the Transport Room. For anything else, call EXTRIA.</Text>
          <div className="mt-3 grid grid-cols-2 gap-2"><Btn kind="outline" icon={<MessageSquare size={14} />} onClick={() => setTab("room")}>Message</Btn><Btn kind="outline" icon={<Phone size={14} />} onClick={() => callExtria("About this delivery", d.ref)}>Call EXTRIA</Btn></div>
        </>
      ) : <AIBox title="Finding the best carrier">The AI ranks carriers by route, van type and report card. A person at EXTRIA sends the offer. We tell you as soon as a carrier accepts.</AIBox>}
    </Panel>
  )
  const total = withVatOf(d.price)
  return (
    <DetailShell backLabel="My Deliveries" onBack={() => go(`${BASE}/deliveries`)} crumb={d.ref} status={<Status value={statusOf(d)} />}
      tabs={[["overview", "Overview"], ["tracking", "Live Tracking"], ["room", `Transport Room (${d.room.length})`], ["sites", "Pickup & Drop-off"], ["documents", "Documents"], ["payment", "Payment"], ["history", "History"]]}
      tab={tab} setTab={setTab}
      actions={<>
        <Btn kind="outline" icon={<Phone size={14} />} onClick={() => callExtria("About this delivery", d.ref)}>Call EXTRIA</Btn>
        {(beforePickup || moving) && <Btn kind="outline" icon={<AlertTriangle size={14} />} onClick={() => setProblem(true)}>Report a Problem</Btn>}
        {beforePickup && <Btn kind="danger" onClick={() => setCancel(true)}>Cancel Delivery</Btn>}
        {delivered && !d.rating && <Btn icon={<Star size={14} />} onClick={() => setRate(true)}>Rate the Carrier</Btn>}
      </>}
      header={
        <div className="flex items-center gap-5">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-light text-brand"><Truck size={28} /></div>
          <div className="flex-1">
            <Text as="h2" className="text-xl font-bold text-heading">{d.from} → {d.to}</Text>
            <Text className="mt-1 text-sm text-muted">{d.goods} · {d.pallets} pallets · {d.weight}</Text>
            <span className="mt-2 inline-block rounded-full bg-neutral-bg px-2.5 py-0.5 text-xs font-semibold text-body">{d.category} · {d.needs}</span>
          </div>
          {[[eur(total), "Price incl. VAT"], [d.pickup, "Pickup"], [delivered ? d.pod?.time || "" : d.eta || d.deliverBy, delivered ? "Delivered" : d.risk ? "New arrival" : "Arrival"]].map(([v, k]) => (
            <div key={k} className="rounded-xl bg-shade-eff6ff px-5 py-3 text-center"><Text className={cn("text-lg font-extrabold", k === "New arrival" ? "text-shade-d97706" : "text-brand")}>{v}</Text><Text className="text-xs font-semibold text-muted">{k}</Text></div>
          ))}
        </div>}>
      {d.problem && <div className="mb-5 flex items-center gap-2 rounded-xl bg-danger-bg px-4 py-3 text-sm text-danger"><AlertTriangle size={16} /><span><b>Problem reported:</b> {d.problem}. EXTRIA is handling it and will call you.</span></div>}
      {cancelled && <div className="mb-5 flex items-center gap-2 rounded-xl bg-neutral-bg px-4 py-3 text-sm text-body"><X size={16} /> This delivery was cancelled. Nothing will be charged.</div>}

      {tab === "overview" && (
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 flex flex-col gap-5">
            {!cancelled && <div className="grid grid-cols-5 gap-2">{STEPS.map((st, i) => <div key={st}><div className={cn("h-1.5 rounded-full", i < at || delivered ? "bg-success" : i === at ? "bg-brand" : "bg-neutral-bg")} /><Text className={cn("mt-1.5 text-xs font-semibold", i <= at ? "text-heading" : "text-shade-9ca3af")}>{st}</Text></div>)}</div>}
            {delivered ? (
              <Panel title="Proof of delivery" className="border border-border shadow-none!" right={<Btn kind="soft" icon={<Download size={14} />} onClick={() => show("Proof of delivery downloaded (PDF)")}>Download</Btn>}>
                <div className="flex items-center gap-4">
                  <div className="flex gap-2">{Array.from({ length: d.pod?.photos || 0 }, (_, i) => <button key={i} onClick={() => show(`Photo ${i + 1} opened`)} className="grid size-16 place-items-center rounded-lg bg-neutral-bg text-muted hover:ring-2 hover:ring-brand"><Camera size={18} /></button>)}</div>
                  <KV cols={2} items={[["Signed by", d.pod?.signedBy || "—"], ["Delivered", d.pod?.time || "—"], ["Carrier", d.carrier || "—"], ["Van", d.van || "—"]]} />
                </div>
              </Panel>
            ) : !cancelled && (
              <div className="overflow-hidden rounded-2xl border border-border">
                <Button className="block w-full" onClick={() => setTab("tracking")} title="Open live tracking"><LiveMap compact height={220} state={trackOf(d)} progress={d.progress} /></Button>
                <div className="flex items-center justify-between p-4">
                  <TwoLine top={moving ? `Arriving ${d.eta}${d.risk ? ` · ${d.risk}` : ""}` : `Pickup ${d.pickup}`} bottom={moving ? `Live GPS from the driver app · updated 1 min ago` : "Live tracking starts when the driver picks up"} />
                  <Btn kind="soft" onClick={() => setTab("tracking")}>Open Live Tracking</Btn>
                </div>
              </div>
            )}
            <Panel title="Latest in the Transport Room" className="border border-border shadow-none!" right={<Btn kind="ghost" onClick={() => setTab("room")}>Open Room{d.unread ? ` (${d.unread} new)` : ""}</Btn>}>
              {d.room.slice(-2).map((m, i) => <div key={i} className="border-b border-neutral-bg py-2 last:border-0"><Text className="text-xs font-bold text-muted">{m.who} · {m.time}</Text><Text className="mt-0.5 text-sm text-body">{m.text}</Text></div>)}
              {d.room.length === 0 && <Text className="text-sm text-muted">No messages yet.</Text>}
            </Panel>
            {delivered && (
              <Panel title="Your rating of the carrier" className="border border-border shadow-none!">
                {d.rating ? <><Stars n={d.rating.stars} size={18} /><Text className="mt-2 text-sm text-body">“{d.rating.text}”</Text><Text className="mt-1 text-xs text-muted">You rated {d.carrier}, the carrier company.</Text></>
                  : <div className="flex items-center justify-between"><Text className="text-sm text-body">How did {d.carrier} do? Your rating helps EXTRIA choose carriers for you.</Text><Btn icon={<Star size={14} />} onClick={() => setRate(true)}>Rate the Carrier</Btn></div>}
              </Panel>
            )}
          </div>
          <div className="flex flex-col gap-5">
            {!cancelled && carrierPanel}
            <Panel title="Payment" className="border border-border shadow-none!">
              <div className="flex items-center justify-between"><Text className="text-xl font-bold text-heading">{eur(total)}</Text>{inv && <Status value={inv.status} />}</div>
              <Text className="mt-1 text-xs text-muted">{termsLabel(d.terms, d.due)} · {d.method}</Text>
              {owner && inv && <Btn kind={inv.status === "Overdue" ? "primary" : "outline"} className="mt-3 w-full justify-center" onClick={() => go(`${BASE}/invoices/${inv.id}`)}>Open Invoice</Btn>}
              {!owner && <Text className="mt-2 text-xs text-muted">Invoices are handled by your account owner.</Text>}
            </Panel>
            <Panel title="Booked by" className="border border-border shadow-none!"><Text className="text-sm text-body">{d.bookedBy}{d.fromEmail ? " · from an email" : ""}</Text>{d.fromEmail && <Btn kind="ghost" className="mt-1" onClick={() => go(`${BASE}/emails/${d.fromEmail}`)}>See the email</Btn>}</Panel>
          </div>
        </div>
      )}

      {tab === "tracking" && (
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 overflow-hidden rounded-2xl border border-border">
            <LiveMap height={520} state={trackOf(d)} progress={d.progress} from={city(d.from)} to={city(d.to)} eta={delivered ? "Delivered" : moving ? d.eta.replace(/^Today /, "") : "Pickup " + d.pickup.replace(/^(Today|Tomorrow) /, "")}>
              <div className="absolute bottom-4 left-4 right-4 flex items-center gap-4 rounded-2xl bg-white p-4 shadow-lg">
                <div className="grid size-12 place-items-center rounded-xl bg-brand-light text-brand"><Truck size={22} /></div>
                <div className="flex-1">
                  <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{delivered ? "Delivered" : moving ? "Arriving" : "Waiting for pickup"}</Text>
                  <Text className="text-2xl font-extrabold text-heading">{delivered ? d.pod?.time : moving ? d.eta : d.pickup}</Text>
                  {d.risk && !delivered && <Text className="text-xs font-semibold text-shade-d97706">{d.risk}</Text>}
                </div>
                <Status value={statusOf(d)} />
              </div>
            </LiveMap>
          </div>
          <div className="flex flex-col gap-5">
            {carrierPanel}
            <Panel title="Trip" className="border border-border shadow-none!"><KV cols={1} items={[["Pickup", `${pickSite?.name || city(d.from)} · ${d.pickup}`], ["Drop-off", `${dropSite?.name || city(d.to)} · by ${d.deliverBy}`], ["Progress", `${Math.round(d.progress * 100)}%`], ["Temperature", d.category.includes("°C") ? "4 °C · within range" : "Not needed"]]} /></Panel>
          </div>
        </div>
      )}

      {tab === "room" && (
        <Panel title="Transport Room" className="border border-border shadow-none!" right={<Text className="text-xs text-muted">You, the carrier, the driver and EXTRIA. Messages are translated and phone numbers stay hidden.</Text>}>
          <div className="flex max-h-[440px] flex-col gap-3 overflow-auto bg-canvas p-4">
            {d.room.length === 0 && <Text className="py-3 text-sm text-muted">No messages yet.</Text>}
            {d.room.map((m, i) => <div key={i}>{bubble(m)}</div>)}
            <div ref={end} />
          </div>
          {!delivered && !cancelled ? (
            <div className="mt-3 flex gap-2"><input className={inputCls} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Write a message… (translated for everyone)" /><Btn icon={<Send size={14} />} disabled={!msg.trim()} onClick={send}>Send</Btn></div>
          ) : <Text className="mt-3 text-center text-xs text-muted">This delivery is finished. The room is kept as a record.</Text>}
        </Panel>
      )}

      {tab === "sites" && (
        <div className="grid grid-cols-2 gap-5">
          {([["Pickup", pickSite], ["Drop-off", dropSite]] as const).map(([t, x]) => x && (
            <div key={t} className="rounded-2xl border border-border p-5">
              <Text className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted"><MapPin size={13} /> {t}</Text>
              <Text className="mt-1 text-lg font-bold text-heading">{x.name}</Text><Text className="text-sm text-muted">{x.address}</Text>
              <div className="mt-3"><KV cols={1} items={[["Goods entrance", x.entrance], ["Check-in", x.checkin], ["Opening hours", x.hours], ["Safety", x.safety], ["Contact", x.contact]]} /></div>
              <Btn kind="ghost" className="mt-2" onClick={() => go(`${BASE}/sites/${x.id}`)}>Edit this site</Btn>
            </div>
          ))}
        </div>
      )}

      {tab === "documents" && (
        <div className="grid grid-cols-2 gap-5">
          <Panel title="Your documents (checked by the AI)" className="border border-border shadow-none!">
            {d.docs.map((x) => <div key={x.name} className="flex items-center gap-2 border-b border-neutral-bg py-2.5 text-sm text-body last:border-0"><FileText size={14} className="text-brand" /> {x.name}<span className="ml-auto"><Status value={x.status} /></span></div>)}
          </Panel>
          <Panel title="Made by EXTRIA" className="border border-border shadow-none!">
            {[["CMR waybill", d.status === "Finding a carrier" ? "Ready at pickup" : "Signed"], ["Proof of delivery", delivered ? "Ready" : "After delivery"], ...(d.category.includes("°C") ? [["Temperature log", delivered ? "Ready" : "Live"]] : [])].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-neutral-bg py-2.5 text-sm last:border-0"><span className="text-body">{k}</span><span className="flex items-center gap-2"><Status value={v} />{(v === "Ready" || v === "Signed") && <button aria-label={`Download ${k}`} onClick={() => show(`${k} downloaded`)} className="text-brand"><Download size={15} /></button>}</span></div>
            ))}
          </Panel>
        </div>
      )}

      {tab === "payment" && (
        <div className="grid grid-cols-2 gap-5">
          <Panel title="Price" className="border border-border shadow-none!"><KV cols={1} items={[["Transport", eur(d.price)], [`VAT (21%)`, eur(Math.round(d.price * 21) / 100)], ["Total", <b key="t">{eur(total)}</b>]]} /></Panel>
          <Panel title="How you pay" className="border border-border shadow-none!">
            <KV cols={1} items={[["Payment terms", d.terms === "My date" ? "Your own date" : d.terms === "On delivery" ? "Pay on delivery" : `Pay in ${d.terms}`], ["Pay by", d.terms === "On delivery" ? "The day of delivery" : d.due], ["Method", d.method], ["Invoice", inv ? `${inv.no} · ${inv.status}` : "—"]]} />
            {owner && inv && <Btn className="mt-3" onClick={() => go(`${BASE}/invoices/${inv.id}`)}>Open Invoice</Btn>}
          </Panel>
        </div>
      )}

      {tab === "history" && <Panel className="border border-border shadow-none!"><Timeline items={[...d.history].reverse()} /></Panel>}

      {problem && (
        <Modal title="Report a problem" sub="EXTRIA sees it straight away and calls you. The carrier is told in the Transport Room." onClose={() => setProblem(false)}
          footer={<><Btn kind="outline" onClick={() => setProblem(false)}>Cancel</Btn><Btn kind="danger" onClick={() => {
            updateDelivery(d.id, { problem: pKind, room: [...d.room, { who: me, text: `Problem: ${pKind}.${pText ? " " + pText : ""}`, time: now() }, { who: "AI Helper", text: "EXTRIA has been told. A person will call you.", time: now(), kind: "ai" }] }, `Problem reported: ${pKind}`)
            setProblem(false); setPText(""); show("Sent to EXTRIA. They will call you.")
          }}>Send</Btn></>}>
          <div className="grid grid-cols-2 gap-2">{["It is late", "Wrong address or time", "Goods damaged", "Driver didn’t arrive", "Documents problem", "Other"].map((p) => <label key={p} className={cn("flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold", pKind === p ? "border-danger bg-danger-bg text-danger" : "border-border text-body")}><input type="radio" checked={pKind === p} onChange={() => setPKind(p)} /> {p}</label>)}</div>
          <textarea value={pText} onChange={(e) => setPText(e.target.value)} placeholder="Tell us more (optional)" className="mt-3 h-20 w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-brand" />
        </Modal>
      )}
      {cancel && (
        <Modal title={`Cancel ${d.ref}?`} sub={d.status === "Carrier found" ? `${d.carrier} has already accepted. EXTRIA tells them straight away.` : "EXTRIA stops looking for a carrier."} onClose={() => setCancel(false)}
          footer={<><Btn kind="outline" onClick={() => setCancel(false)}>Keep Delivery</Btn><Btn kind="danger" disabled={!cReason} onClick={() => {
            updateDelivery(d.id, { status: "Cancelled", progress: 0, room: [...d.room, { who: "AI Helper", text: `The customer cancelled this delivery (${cReason}).`, time: now(), kind: "ai" }] }, `Cancelled by you: ${cReason}`)
            customerStore.set((x) => ({ ...x, invoices: x.invoices.filter((i) => i.deliveryId !== d.id) }))
            setCancel(false); show("Delivery cancelled")
          }}>Cancel Delivery</Btn></>}>
          <div className="flex flex-col gap-2">{["Goods not ready", "Date changed", "Booked by mistake", "Other"].map((r) => <label key={r} className={cn("flex items-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold", cReason === r ? "border-brand bg-shade-f8faff text-heading" : "border-border text-body")}><input type="radio" checked={cReason === r} onChange={() => setCReason(r)} /> {r}</label>)}</div>
        </Modal>
      )}
      {rate && delivered && !d.rating && (
        <Modal title={`Rate ${d.carrier}`} sub="You rate the carrier company, not the driver." onClose={() => setRate(false)}
          footer={<><Btn kind="outline" onClick={() => setRate(false)}>Later</Btn><Btn disabled={!stars} onClick={() => {
            updateDelivery(d.id, { rating: { stars, text: rText.trim() || (stars >= 4 ? "Good service." : "Could be better.") } }, `You rated the carrier ${stars} stars`)
            setRate(false); show("Thank you for your rating")
          }}>Send Rating</Btn></>}>
          <div className="flex justify-center gap-2 py-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} stars`} onClick={() => setStars(n)}><Star size={34} className={n <= stars ? "fill-warning text-warning" : "text-neutral-bg"} /></button>)}</div>
          <textarea value={rText} onChange={(e) => setRText(e.target.value)} placeholder="What went well, or what could be better? (optional)" className="mt-3 h-20 w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-brand" />
        </Modal>
      )}
      {toast}
    </DetailShell>
  )
}

/* ============================== Live tracking (all deliveries) ============================== */
export function CustomerTracking() {
  const go = useNavigate()
  const s = useCustomer()
  const run = running(s)
  const live = run.filter((d) => d.status === "On the way" || d.status === "Picked Up")
  return (
    <PortalPage title="Live tracking" sub="All your deliveries on the road right now. Positions come from the driver app. Click one to open it.">
      <div className="grid grid-cols-4 gap-4">
        <Stat label="On the road" value={live.length} sub="Moving now" />
        <Stat label="On time" value={live.filter((d) => !d.risk && !d.problem).length} sub="No delay expected" subColor="var(--color-success)" />
        <Stat label="May be late" value={live.filter((d) => d.risk).length} sub="New arrival shared" subColor="#D97706" />
        <Stat label="Waiting for pickup" value={run.length - live.length} sub="Tracking starts at pickup" />
      </div>
      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2"><FleetMap height={520} onOpen={(id) => go(`${BASE}/deliveries/${id}`)} items={live.map((d, i) => ({ id: d.id, ref: d.ref, pos: POS[i] || [500, 300], state: (d.problem ? "problem" : d.risk ? "delay" : "ok") as "problem" | "delay" | "ok", label: `${d.ref} · ETA ${d.eta.replace(/^Today /, "")}` }))} /></div>
        <div className="flex flex-col gap-3">
          {run.map((d) => (
            <button key={d.id} onClick={() => go(`${BASE}/deliveries/${d.id}`)} className="rounded-2xl bg-white p-4 text-left preserve-2">
              <div className="flex items-center justify-between gap-2"><Text className="font-bold text-heading">{d.ref}</Text><Status value={statusOf(d)} /></div>
              <Text className="mt-1 text-sm text-body">{city(d.from)} → {city(d.to)}</Text>
              <Text className="mt-0.5 text-xs text-muted">{d.carrier || "Finding a carrier"} · {d.status === "On the way" ? `Arriving ${d.eta}` : `Pickup ${d.pickup}`}</Text>
              {d.risk && <Text className="mt-2 text-xs font-semibold text-shade-d97706">{d.risk}</Text>}
              <div className="mt-3"><Bar value={Math.round(d.progress * 100)} color={d.risk ? "var(--color-warning)" : "var(--color-brand)"} /></div>
            </button>
          ))}
        </div>
      </div>
    </PortalPage>
  )
}

/* ============================== Transport rooms ============================== */
export function CustomerRooms() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const [q, setQ] = useState("")
  const [msg, setMsg] = useState("")
  const endRef = useRef<HTMLDivElement>(null)
  const me = s.me === "Owner" ? "Laura Méndez (you)" : "Jordi Puig (you)"
  const rooms = s.deliveries.filter((d) => d.status !== "Draft" && d.room.length).filter((d) => !q.trim() || [d.ref, d.from, d.to, d.carrier].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
  const room = s.deliveries.find((d) => d.id === id) || rooms[0]
  useEffect(() => { if (room?.unread) updateDelivery(room.id, { unread: 0 }); endRef.current?.scrollIntoView() }, [room?.id, room?.room.length])
  const send = () => { if (!room || !msg.trim()) return; updateDelivery(room.id, { room: [...room.room, { who: me, text: msg.trim(), time: now() }] }); setMsg("") }
  return (
    <PortalPage title="Transport rooms" sub="One room for each delivery: you, the carrier, the driver and EXTRIA. Driver breaks and new arrival times show here by themselves.">
      <div className="grid h-[640px] grid-cols-[340px_1fr] overflow-hidden rounded-2xl bg-white preserve-2">
        <div className="flex flex-col border-r border-border">
          <div className="border-b border-border p-3"><SearchBox value={q} onChange={setQ} placeholder="Search rooms" /></div>
          <div className="flex-1 overflow-auto">
            {rooms.map((d) => {
              const last = d.room[d.room.length - 1]
              return (
                <button key={d.id} onClick={() => go(`${BASE}/rooms/${d.id}`)} className={cn("flex w-full gap-3 border-b border-neutral-bg px-4 py-3.5 text-left", room?.id === d.id ? "bg-shade-f8faff" : "hover:bg-surface")}>
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-light text-brand"><Truck size={17} /></div>
                  <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><Text className="truncate text-sm font-bold text-heading">{d.ref} · {city(d.from)} → {city(d.to)}</Text><Text className="shrink-0 text-[11px] text-muted">{last?.time}</Text></div><Text className="truncate text-xs text-muted">{last ? `${last.who.split(" (")[0]}: ${last.text}` : ""}</Text></div>
                  {!!d.unread && <span className="mt-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{d.unread}</span>}
                </button>
              )
            })}
          </div>
        </div>
        {room ? (
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
              <div className="min-w-0 flex-1"><Text className="font-bold text-heading">{room.ref} · {city(room.from)} → {city(room.to)}</Text><Text className="text-xs text-muted">{room.carrier || "Carrier not chosen yet"}{room.driver ? ` · driver ${room.driver}` : ""} · EXTRIA · AI Helper</Text></div>
              <Status value={statusOf(room)} />
              <Btn kind="outline" icon={<Phone size={14} />} onClick={() => callExtria("About this delivery", room.ref)}>Call EXTRIA</Btn>
              <Btn kind="soft" onClick={() => go(`${BASE}/deliveries/${room.id}`)}>Open Delivery</Btn>
            </div>
            <div className="flex flex-1 flex-col gap-3 overflow-auto bg-canvas p-5">
              {room.room.map((m, i) => {
                if (m.kind === "break" || m.kind === "back" || m.kind === "alert") return <div key={i} className={cn("mx-6 rounded-xl border px-4 py-3 text-sm", m.kind === "break" ? "border-shade-c7d7fd bg-shade-f0f4ff text-heading" : m.kind === "back" ? "border-shade-a7f3d0 bg-shade-ecfdf5 text-heading" : "border-danger/30 bg-danger-bg text-danger")}><Text className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted">{m.kind === "break" ? "Driver break" : m.kind === "back" ? "Back on the road" : "Alert"} · {m.time}</Text>{m.text}</div>
                if (m.kind === "ai" || m.who.startsWith("AI")) return <div key={i} className="mx-auto max-w-[80%] rounded-xl border border-shade-c7d7fd bg-shade-f0f4ff px-4 py-2.5 text-sm text-body"><span className="mr-1.5 rounded bg-brand px-1 py-0.5 text-[10px] font-bold text-white">AI</span>{m.text}<span className="ml-2 text-[11px] text-muted">{m.time}</span></div>
                const mine = m.who.includes("(you)")
                return <div key={i} className={cn("max-w-[70%]", mine && "ml-auto")}><Text className={cn("mb-1 text-[11px] font-semibold text-muted", mine && "text-right")}>{m.who} · {m.time}</Text><div className={cn("rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-tr-sm bg-brand text-white" : "rounded-tl-sm bg-white text-body shadow-sm")}>{m.text}</div></div>
              })}
              <div ref={endRef} />
            </div>
            {room.status !== "Delivered" && room.status !== "Cancelled" ? (
              <div className="flex gap-2 border-t border-border p-3"><input className={inputCls} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Write a message… (translated for everyone)" /><Btn icon={<Send size={14} />} disabled={!msg.trim()} onClick={send}>Send</Btn></div>
            ) : <Text className="border-t border-border p-3 text-center text-xs text-muted">This delivery is finished. The room is kept as a record.</Text>}
          </div>
        ) : <div className="grid place-items-center text-sm text-muted">No rooms yet</div>}
      </div>
    </PortalPage>
  )
}

/* ============================== Alerts ============================== */
export function CustomerAlerts() {
  const s = useCustomer()
  const [f, setF] = useState<"All" | "Deliveries" | "Documents" | "Invoices" | "Emails" | "Ratings">("All")
  const all = customerAlerts(s)
  const list = all.filter((a) => f === "All" || a.kind === f)
  const count = (k: string) => all.filter((a) => a.kind === k).length
  const kinds = (s.me === "Owner" ? ["All", "Deliveries", "Documents", "Invoices", "Emails", "Ratings"] : ["All", "Deliveries", "Documents", "Emails", "Ratings"]) as ("All" | "Deliveries" | "Documents" | "Invoices" | "Emails" | "Ratings")[]
  return (
    <PortalPage title="Alerts" sub="Everything that needs you, in one place. An alert goes away by itself when it is done.">
      <div className="grid grid-cols-4 gap-4">
        <Stat label="Urgent" value={all.filter((a) => a.level === "danger").length} sub="Problems and late invoices" subColor="var(--color-danger)" />
        <Stat label="To do" value={all.filter((a) => a.level === "warning").length} sub="Documents, questions, delays" subColor="#D97706" />
        <Stat label="For your information" value={all.filter((a) => a.level === "info").length} sub="Carriers, ratings" />
        <Stat label="Deliveries" value={count("Deliveries")} sub="Delays and problems" onClick={() => setF("Deliveries")} />
      </div>
      <Toolbar><Chips options={kinds} value={f} onChange={setF} counts={Object.fromEntries(kinds.map((k) => [k, k === "All" ? all.length : count(k)]))} /></Toolbar>
      <Panel>{list.length === 0 ? <Text className="py-8 text-center text-sm text-muted">Nothing here. All done.</Text> : list.map((a) => <AlertRow key={a.id} a={a} />)}</Panel>
    </PortalPage>
  )
}

/* ============================== Calls (with EXTRIA only) ============================== */
export function CustomerCalls() {
  const go = useNavigate()
  const s = useCustomer()
  const [f, setF] = useState<"All" | "Answered by AI" | "With people" | "Missed">("All")
  const list = s.calls.filter((c) => f === "All" || (f === "Missed" ? c.dir === "Missed" : f === "Answered by AI" ? c.byAI : !c.byAI && c.dir !== "Missed"))
  return (
    <PortalPage title="Calls" sub="Your calls with EXTRIA. Every call is recorded, written down and summarised. You never call the carrier: use the Transport Room." right={<Btn icon={<Phone size={14} />} onClick={() => callExtria()}>Call EXTRIA</Btn>}>
      <div className="grid grid-cols-4 gap-4">
        <Stat label="Calls this week" value={s.calls.length} sub="With EXTRIA" />
        <Stat label="Answered by the AI" value={s.calls.filter((c) => c.byAI).length} sub="Day and night" />
        <Stat label="With a person" value={s.calls.filter((c) => !c.byAI && c.dir !== "Missed").length} sub="EXTRIA team" />
        <Stat label="Missed" value={s.calls.filter((c) => c.dir === "Missed").length} sub="Call back" subColor="var(--color-danger)" onClick={() => setF("Missed")} />
      </div>
      <Toolbar><Chips options={["All", "Answered by AI", "With people", "Missed"] as const} value={f} onChange={setF} /></Toolbar>
      <DataTable head={["", "Who", "About", "Reference", "Length", "When", ""]} isEmpty={list.length === 0} empty="No calls here.">
        {list.map((c) => (
          <Row key={c.id} onClick={() => go(`${BASE}/calls/${c.id}`)}>
            <Td><span className={cn("grid size-8 place-items-center rounded-lg", c.dir === "Missed" ? "bg-danger-bg text-danger" : c.byAI ? "bg-shade-f0f4ff text-brand" : "bg-brand-light text-brand")}>{c.dir === "Missed" ? <PhoneMissed size={15} /> : c.byAI ? <Sparkles size={15} /> : c.dir === "Incoming" ? <PhoneIncoming size={15} /> : <PhoneOutgoing size={15} />}</span></Td>
            <Td className="font-semibold text-heading">{c.who}</Td><Td>{c.topic}</Td><Td>{c.ref || "—"}</Td><Td>{c.length}</Td><Td>{c.when}</Td>
            <Td>{c.dir === "Missed" ? <Btn kind="soft" onClick={() => callExtria(c.topic, c.ref)}>Call Back</Btn> : <Status value="Completed" />}</Td>
          </Row>
        ))}
      </DataTable>
    </PortalPage>
  )
}

export function CustomerCallDetail() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const c = s.calls.find((x) => x.id === id)
  const [tab, setTab] = useState("summary")
  const [playing, setPlaying] = useState(false)
  if (!c) return <PortalPage title="Call not found"><Btn className="w-fit" onClick={() => go(`${BASE}/calls`)}>Back to Calls</Btn></PortalPage>
  const d = s.deliveries.find((x) => x.ref === c.ref)
  return (
    <DetailShell backLabel="Calls" onBack={() => go(`${BASE}/calls`)} crumb={c.topic} status={<Status value={c.dir === "Missed" ? "Missed" : "Completed"} />}
      tabs={[["summary", "Summary"], ["transcript", "Transcript"]]} tab={tab} setTab={setTab}
      actions={<><Btn icon={<Phone size={14} />} onClick={() => callExtria(c.topic, c.ref)}>{c.dir === "Missed" ? "Call Back" : "Call Again"}</Btn>{d && <Btn kind="outline" onClick={() => go(`${BASE}/deliveries/${d.id}`)}>Open {d.ref}</Btn>}</>}
      header={
        <div className="flex items-center gap-5">
          <div className={cn("grid size-16 place-items-center rounded-2xl", c.byAI ? "bg-shade-f0f4ff text-brand" : "bg-brand-light text-brand")}>{c.byAI ? <Sparkles size={26} /> : <Phone size={26} />}</div>
          <div className="flex-1"><Text as="h2" className="text-xl font-bold text-heading">{c.who}</Text><Text className="mt-1 text-sm text-muted">{c.dir === "Outgoing" ? "You called" : c.dir === "Incoming" ? "EXTRIA called you" : "Missed call"} · {c.when} · {c.length}</Text></div>
          {c.dir !== "Missed" && <Btn kind="outline" icon={playing ? <Pause size={14} /> : <Play size={14} />} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play Recording"}</Btn>}
        </div>}>
      {tab === "summary" && (
        <div className="flex flex-col gap-4">
          <AIBox title="AI summary">{c.summary}</AIBox>
          {c.actions.length > 0 && <Panel title="Next steps" className="border border-border shadow-none!">{c.actions.map((a) => <Text key={a} className="flex items-center gap-2 py-1 text-sm text-body"><CheckCircle2 size={15} className="text-brand" /> {a}</Text>)}</Panel>}
          <Text className="flex items-center gap-1.5 text-xs text-muted"><ShieldCheck size={13} /> Recorded and kept with your account. Only you and EXTRIA can play it.</Text>
        </div>
      )}
      {tab === "transcript" && (
        <div className="flex flex-col gap-3">
          {c.lines.length === 0 && <Text className="text-sm text-muted">No transcript for a missed call.</Text>}
          {c.lines.map(([w, t], i) => w === "System" ? <Text key={i} className="text-center text-xs text-muted">{t}</Text> : <div key={i} className={cn("max-w-[70%]", w === "You" && "ml-auto")}><Text className={cn("mb-1 text-[11px] font-semibold text-muted", w === "You" && "text-right")}>{w}</Text><div className={cn("rounded-2xl px-4 py-2.5 text-sm", w === "You" ? "bg-brand text-white" : "bg-surface text-body")}>{t}</div></div>)}
        </div>
      )}
    </DetailShell>
  )
}

