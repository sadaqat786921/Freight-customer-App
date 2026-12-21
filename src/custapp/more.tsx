import { useEffect, useState } from "react"
import { useNavigate, useParams, useSearchParams } from "react-router"
import {
  AlertTriangle, Bell, Building2, Check, CheckCircle2, ChevronRight, Clock, CreditCard, Download, FileText, Landmark, LifeBuoy, LogOut, Mail, MapPin, Paperclip, Pause, Phone,
  PhoneIncoming, PhoneMissed, PhoneOutgoing, Play, Plus, Send, ShieldCheck, Sparkles, Truck, UserPlus, Users, Wallet, Warehouse,
} from "lucide-react"
import { addDays, customerStore, eur, fmtDate, notify, now, updateEmail, updateInvoice, useCustomer, type Delivery, type Site, type Terms, type User } from "@/phase2/external/customerStore"
import { Avatar, Btn, Card, Chip, Empty, Field, Kv, ListRow, Note, Pills, Progress, Screen, SectionHead, Sheet, UTabs, inputCls, toast } from "@/mobile/kit"
import { TabBar, appAlerts, callExtria, meName } from "@/custapp/shell"
import { CodeBoxes } from "@/custapp/auth"
import cn from "@/utils/cn"

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
const toneOf = { danger: ["bg-[#FDECEC]", "text-[#DC2626]", AlertTriangle], warning: ["bg-[#FFF6E5]", "text-[#D97706]", Clock], info: ["bg-[#EEF2FF]", "text-[#315BEA]", Bell] } as const
const Timeline = ({ items }: { items: { when: string; text: string }[] }) => <div>{[...items].reverse().map((h, i) => <div key={i} className="flex gap-3 pb-4"><span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-[#315BEA]" /><div><p className="text-[13px] text-[#0B1020]">{h.text}</p><p className="text-[11px] text-[#A5ACBD]">{h.when}</p></div></div>)}</div>

/* ============================== More ============================== */
export function More() {
  const go = useNavigate()
  const s = useCustomer()
  const owner = s.me === "Owner"
  const alerts = appAlerts(s).length
  const missed = s.calls.filter((c) => c.dir === "Missed").length
  const emailQ = s.emails.filter((e) => e.status === "Question for you").length
  const overdue = s.invoices.filter((i) => i.status === "Overdue").length
  const groups: [string, [React.ReactNode, string, string, string, "blue" | "red" | "amber" | "green" | "purple" | "grey", boolean?][]][] = [
    ["Deliveries", [
      [<MapPin size={19} />, "Live Tracking", "All your deliveries on a map", "/tracking", "blue"],
      [<Bell size={19} />, "Alerts", alerts ? `${alerts} things to look at` : "All done", "/alerts", alerts ? "red" : "green"],
      [<Mail size={19} />, "Email Requests", emailQ ? `${emailQ} question for you` : "orders@extria.com", "/emails", emailQ ? "amber" : "blue"],
      [<Phone size={19} />, "Calls", missed ? `${missed} missed` : "Your calls with EXTRIA", "/calls", missed ? "red" : "blue"],
    ]],
    ["Money", [[<Wallet size={19} />, "Invoices & Payments", overdue ? `${overdue} overdue` : "Pay and download", "/invoices", overdue ? "red" : "green", true]]],
    ["Company", [
      [<Warehouse size={19} />, "Addresses & Sites", `${s.sites.length} saved addresses`, "/sites", "blue"],
      [<Users size={19} />, "Team", `${s.users.length} people`, "/team", "purple"],
      [<Building2 size={19} />, "Account & Documents", "Company, checks, billing", "/account", "grey"],
      [<LifeBuoy size={19} />, "Help & Support", "Ask a question", "/support", "amber"],
    ]],
  ]
  return (
    <Screen title="More" canvas tabs={<TabBar />}>
      <Card className="flex items-center gap-3">
        <Avatar name={meName(s)} size={52} />
        <div className="min-w-0 flex-1"><p className="text-[16px] font-bold text-[#0B1020]">{meName(s)}</p><p className="truncate text-[12px] text-[#7A8399]">{owner ? "Account owner" : "Booker"} · Iberia Pharma Labs</p></div>
        <Chip value={owner ? "Account owner" : "Booker"} />
      </Card>
      {groups.map(([g, items]) => {
        const shown = items.filter(([, , , , , ownerOnly]) => owner || !ownerOnly)
        if (!shown.length) return null
        return <div key={g}><SectionHead title={g} /><Card className="py-1">{shown.map(([icon, t, sub, to, tone]) => <ListRow key={t} icon={icon} tone={tone} title={t} sub={sub} onClick={() => go(to)} />)}</Card></div>
      })}
      <Card className="mt-6 py-1">
        <ListRow icon={<Phone size={19} />} tone="blue" title="Call EXTRIA" sub="Support and operations · recorded" onClick={() => callExtria()} />
        <ListRow icon={<LogOut size={19} />} tone="red" title={<span className="text-[#DC2626]">Log out</span>} onClick={() => go("/login")} />
      </Card>
    </Screen>
  )
}

/* ============================== Alerts ============================== */
export function Alerts() {
  const go = useNavigate()
  const s = useCustomer()
  const [f, setF] = useState<"All" | "Deliveries" | "Documents" | "Invoices" | "Emails" | "Ratings">("All")
  const all = appAlerts(s)
  const list = all.filter((a) => f === "All" || a.kind === f)
  const kinds = (s.me === "Owner" ? ["All", "Deliveries", "Documents", "Invoices", "Emails", "Ratings"] : ["All", "Deliveries", "Documents", "Emails", "Ratings"]) as ("All" | "Deliveries" | "Documents" | "Invoices" | "Emails" | "Ratings")[]
  return (
    <Screen title="Alerts" back="/more" canvas>
      <p className="mb-4 text-[13px] text-[#7A8399]">Everything that needs you. An alert goes away by itself when it’s done.</p>
      <Pills options={kinds} value={f} onChange={setF} counts={Object.fromEntries(kinds.map((k) => [k, k === "All" ? all.length : all.filter((a) => a.kind === k).length]))} />
      <div className="mt-4 flex flex-col gap-3">
        {list.length === 0 && <Card><Empty text="Nothing here. All done." /></Card>}
        {list.map((a) => { const [bg, fg, I] = toneOf[a.level]; return (
          <Card key={a.id} onClick={() => go(a.link)} className="flex items-center gap-3">
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", bg, fg)}><I size={19} /></span>
            <div className="min-w-0 flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{a.title}</p><p className="line-clamp-2 text-[12px] text-[#7A8399]">{a.text}</p></div>
            <span className="shrink-0 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-[12px] font-semibold text-[#315BEA]">{a.action}</span>
          </Card>
        ) })}
      </div>
    </Screen>
  )
}

/* ============================== Calls (EXTRIA only) ============================== */
export function Calls() {
  const go = useNavigate()
  const s = useCustomer()
  const [f, setF] = useState<"All" | "AI" | "People" | "Missed">("All")
  const list = s.calls.filter((c) => f === "All" || (f === "Missed" ? c.dir === "Missed" : f === "AI" ? c.byAI : !c.byAI && c.dir !== "Missed"))
  return (
    <Screen title="Calls" back="/more" canvas bottom={<Btn className="w-full" icon={<Phone size={16} />} onClick={() => callExtria()}>Call EXTRIA</Btn>}>
      <Note icon={<ShieldCheck size={16} />}>Every call is recorded, written down and summarised. You never call the carrier: use the Transport Room.</Note>
      <div className="mt-4"><Pills options={["All", "AI", "People", "Missed"] as const} value={f} onChange={setF} /></div>
      <Card className="mt-4 py-1">
        {list.length === 0 && <Empty text="No calls here." />}
        {list.map((c) => <ListRow key={c.id} tone={c.dir === "Missed" ? "red" : c.byAI ? "purple" : "blue"} icon={c.dir === "Missed" ? <PhoneMissed size={18} /> : c.byAI ? <Sparkles size={18} /> : c.dir === "Incoming" ? <PhoneIncoming size={18} /> : <PhoneOutgoing size={18} />}
          title={c.who.split(" · ")[0]} sub={`${c.topic} · ${c.when}`} onClick={() => go(`/calls/${c.id}`)}
          right={c.dir === "Missed" ? <span onClick={(e) => { e.stopPropagation(); callExtria(c.topic, c.ref) }} className="rounded-full bg-[#EEF2FF] px-3 py-1.5 text-[12px] font-semibold text-[#315BEA]">Call back</span> : <span className="text-[12px] text-[#A5ACBD]">{c.length}</span>} />)}
      </Card>
    </Screen>
  )
}

export function CallDetail() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const c = s.calls.find((x) => x.id === id)
  const [tab, setTab] = useState<"Summary" | "Transcript">("Summary")
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const total = c ? c.length.split(":").reduce((m, x) => m * 60 + Number(x), 0) : 0
  useEffect(() => { if (!playing) return; const t = window.setInterval(() => setPos((p) => (p + 1 >= total ? (setPlaying(false), total) : p + 1)), 1000); return () => window.clearInterval(t) }, [playing, total])
  if (!c) return <Screen title="Call" back="/calls"><Empty text="Not found." /></Screen>
  const d = s.deliveries.find((x) => x.ref === c.ref)
  const mm = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`
  return (
    <Screen title="Call" back="/calls" bottom={<div className="flex gap-3">{d && <Btn kind="outline" className="flex-1" onClick={() => go(`/deliveries/${d.id}`)}>{d.ref}</Btn>}<Btn className="flex-1" icon={<Phone size={16} />} onClick={() => callExtria(c.topic, c.ref)}>{c.dir === "Missed" ? "Call Back" : "Call Again"}</Btn></div>}>
      <div className="flex flex-col items-center text-center">
        <span className={cn("grid size-20 place-items-center rounded-full", c.byAI ? "bg-[#F3EEFF] text-[#7C3AED]" : "bg-[#315BEA] text-white")}>{c.byAI ? <Sparkles size={34} /> : <span className="text-[22px] font-extrabold">EX</span>}</span>
        <p className="mt-3 text-[18px] font-bold text-[#0B1020]">{c.who}</p>
        <p className="text-[12px] text-[#7A8399]">{c.dir === "Outgoing" ? "You called" : c.dir === "Incoming" ? "EXTRIA called you" : "Missed call"} · {c.when}</p>
        <Chip value={c.dir === "Missed" ? "Missed" : "Completed"} className="mt-2" />
      </div>
      {c.dir !== "Missed" && (
        <Card className="mt-5 flex items-center gap-3">
          <button aria-label={playing ? "Pause" : "Play recording"} onClick={() => { if (pos >= total) setPos(0); setPlaying(!playing) }} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#315BEA] text-white">{playing ? <Pause size={18} /> : <Play size={18} />}</button>
          <div className="flex-1"><Progress value={(pos / (total || 1)) * 100} /><p className="mt-1.5 text-[11px] text-[#7A8399]">{mm(pos)} / {c.length} · Recording</p></div>
        </Card>
      )}
      <div className="mt-5"><UTabs options={["Summary", "Transcript"] as const} value={tab} onChange={setTab} /></div>
      {tab === "Summary" && <div className="mt-4 flex flex-col gap-3"><Note icon={<Sparkles size={16} />}><b>AI summary · </b>{c.summary}</Note>{c.actions.map((a) => <p key={a} className="flex items-center gap-2 text-[13px] text-[#0B1020]"><CheckCircle2 size={15} className="text-[#315BEA]" /> {a}</p>)}</div>}
      {tab === "Transcript" && <div className="mt-4 flex flex-col gap-3">{c.lines.length === 0 && <Empty text="No transcript for a missed call." />}{c.lines.map(([w, t], i) => w === "System" ? <p key={i} className="text-center text-[11px] text-[#A5ACBD]">{t}</p> : <div key={i} className={cn("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[13px]", w === "You" ? "ml-auto rounded-br-md bg-[#315BEA] text-white" : "rounded-bl-md bg-[#F3F6FF] text-[#0B1020]")}><b className="block text-[11px] opacity-70">{w}</b>{t}</div>)}</div>}
    </Screen>
  )
}

/* ============================== Email requests ============================== */
export function Emails() {
  const go = useNavigate()
  const s = useCustomer()
  const [f, setF] = useState<"All" | "Question for you" | "Being checked" | "Delivery created">("All")
  const list = s.emails.filter((e) => f === "All" || e.status === f)
  return (
    <Screen title="Email Requests" back="/more" canvas>
      <Card className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Mail size={20} /></span>
        <div className="flex-1"><p className="text-[14px] font-bold text-[#0B1020]">orders@extria.com</p><p className="text-[12px] text-[#7A8399]">Email your requests. The AI makes the booking and a person checks it.</p></div>
        <button onClick={() => { navigator.clipboard?.writeText("orders@extria.com"); toast("Address copied") }} className="rounded-full bg-[#EEF2FF] px-3 py-1.5 text-[12px] font-semibold text-[#315BEA]">Copy</button>
      </Card>
      <div className="mt-4"><Pills options={["All", "Question for you", "Being checked", "Delivery created"] as const} value={f} onChange={setF} counts={{ "Question for you": s.emails.filter((e) => e.status === "Question for you").length }} /></div>
      <div className="mt-4 flex flex-col gap-3">
        {list.length === 0 && <Card><Empty text="No emails here." /></Card>}
        {list.map((e) => <Card key={e.id} onClick={() => go(`/emails/${e.id}`)}><div className="flex items-start justify-between gap-3"><p className="text-[14px] font-bold text-[#0B1020]">{e.subject}</p><Chip value={e.status} /></div><p className="mt-1 text-[12px] text-[#7A8399]">{e.received}{e.attachments.length ? ` · ${e.attachments.length} attachments` : ""}</p>{e.status === "Question for you" && <p className="mt-2 text-[13px] font-semibold text-[#D97706]">{e.question}</p>}</Card>)}
      </div>
    </Screen>
  )
}

export function EmailPage() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const e = s.emails.find((x) => x.id === id)
  const [answer, setAnswer] = useState("")
  if (!e) return <Screen title="Email" back="/emails"><Empty text="Not found." /></Screen>
  const d = s.deliveries.find((x) => x.id === e.deliveryId)
  const send = () => {
    updateEmail(e.id, { status: "Being checked", answer: answer.trim(), fields: e.fields.map((f) => (f[2] === "low" ? [f[0], answer.trim(), "high"] : f)) as typeof e.fields }, `You answered: ${answer.trim()}`)
    toast("Thank you. EXTRIA is making the booking.")
    window.setTimeout(() => {
      const nid = "n" + Date.now()
      const nd: Delivery = { id: nid, ref: "EX-24095", from: "Barcelona, ES", to: "Lyon, FR", pickupSite: "s1", dropSite: "s2", pickup: "Fri 08:00", deliverBy: "Fri 18:00", eta: "Fri 18:00", goods: "Medical devices", pallets: 4, weight: "620 kg", category: "Medical devices", needs: "Light Commercial", price: 1040, terms: "30 days", due: fmtDate(addDays(new Date(), 33)), method: "Bank transfer", status: "Finding a carrier", progress: 0, bookedBy: "EXTRIA from your email", fromEmail: e.id,
        docs: [{ name: "Commercial invoice", status: "Passed" }, { name: "CE declaration", status: "Passed" }], room: [{ who: "AI Helper", text: "Made from your email. EXTRIA is finding the best carrier.", time: now(), kind: "ai" }], history: [{ when: `Today ${now()}`, text: "Created by EXTRIA from your email" }] }
      customerStore.set((x) => ({ ...x, deliveries: [nd, ...x.deliveries] }))
      updateEmail(e.id, { status: "Delivery created", deliveryId: nid }, "EXTRIA created delivery EX-24095")
      notify("Your email request is booked as EX-24095.", `/portal/customer/deliveries/${nid}`)
    }, 2500)
  }
  return (
    <Screen title="Email request" back="/emails" bottom={d ? <Btn className="w-full" onClick={() => go(`/deliveries/${d.id}`)}>Open {d.ref}</Btn> : e.status === "Question for you" ? <Btn className="w-full" icon={<Send size={16} />} disabled={!answer.trim()} onClick={send}>Send Answer</Btn> : undefined}>
      <div className="flex items-start justify-between gap-3"><p className="text-[18px] font-extrabold text-[#0B1020]">{e.subject}</p><Chip value={e.status} /></div>
      <p className="mt-1 text-[12px] text-[#7A8399]">To orders@extria.com · {e.received}</p>
      {e.status === "Question for you" && (
        <div className="mt-4 rounded-[20px] border-2 border-[#F59E0B] bg-[#FFFBEB] p-4">
          <p className="text-[12px] font-bold uppercase text-[#B45309]">EXTRIA asks</p>
          <p className="mt-1 text-[14px] font-semibold text-[#0B1020]">{e.question}</p>
          <textarea className={inputCls + " mt-3 h-20 py-3"} value={answer} onChange={(x) => setAnswer(x.target.value)} placeholder="Your answer" />
        </div>
      )}
      {e.status === "Being checked" && <div className="mt-4"><Note icon={<Sparkles size={16} />}>Thank you{e.answer ? ` (“${e.answer}”)` : ""}. A person at EXTRIA is making the booking now.</Note></div>}
      {e.status === "Duplicate" && <div className="mt-4"><Note>This is the same request as {d?.ref}. Nothing was booked twice.</Note></div>}
      <SectionHead title="What the AI understood" />
      <Card className="py-1">{e.fields.map(([k, v, c]) => <div key={k} className="flex items-center justify-between gap-3 border-b border-[#F1F3F8] py-3 text-[13px] last:border-0"><span className="text-[#7A8399]">{k}</span><span className={cn("text-right font-semibold", c === "low" ? "text-[#D97706]" : "text-[#0B1020]")}>{v}</span></div>)}</Card>
      <p className="mt-2 text-[11px] text-[#7A8399]">Orange means the AI was not sure. A person checks everything before booking.</p>
      <SectionHead title="Your email" />
      <Card><p className="whitespace-pre-line text-[13px] leading-relaxed text-[#5B6478]">{e.body}</p>{e.attachments.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{e.attachments.map((a) => <span key={a} className="flex items-center gap-1.5 rounded-full bg-[#F1F3F8] px-3 py-1.5 text-[11px] font-semibold text-[#5B6478]"><Paperclip size={11} /> {a}</span>)}</div>}</Card>
      <SectionHead title="History" />
      <Timeline items={e.history} />
    </Screen>
  )
}

/* ============================== Invoices & payments ============================== */
export function Invoices() {
  const go = useNavigate()
  const s = useCustomer()
  const [tab, setTab] = useState<"To pay" | "After delivery" | "Paid">("To pay")
  const open = ["To pay", "Due soon", "Overdue", "Disputed"]
  const lists = { "To pay": s.invoices.filter((i) => open.includes(i.status)), "After delivery": s.invoices.filter((i) => i.status === "After delivery"), Paid: s.invoices.filter((i) => i.status === "Paid") }
  const total = lists["To pay"].reduce((a, i) => a + i.amount, 0)
  return (
    <Screen title="Invoices & Payments" back="/more" canvas>
      <div className="rounded-[28px] bg-[#0B1020] p-5 text-white">
        <p className="text-[12px] text-white/60">To pay</p><p className="text-[30px] font-extrabold">{eur(total)}</p>
        <p className="mt-1 text-[12px] text-white/60">{lists["To pay"].length} invoices · {s.invoices.filter((i) => i.status === "Overdue").length} overdue</p>
      </div>
      <p className="mt-3 text-[12px] text-[#7A8399]">You choose when to pay for each delivery: on delivery, in 30 or 60 days, or on your own date.</p>
      <div className="mt-4"><Pills options={["To pay", "After delivery", "Paid"] as const} value={tab} onChange={setTab} counts={{ "To pay": lists["To pay"].length, "After delivery": lists["After delivery"].length, Paid: lists.Paid.length }} /></div>
      <div className="mt-4 flex flex-col gap-3">
        {lists[tab].length === 0 && <Card><Empty text="Nothing here." /></Card>}
        {lists[tab].map((i) => (
          <Card key={i.id} onClick={() => go(`/invoices/${i.id}`)}>
            <div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{i.no} · {i.ref}</p><Chip value={i.status} /></div>
            <div className="mt-2 flex items-end justify-between"><p className="text-[20px] font-extrabold text-[#0B1020]">{eur(i.amount)}</p><p className={cn("text-[12px]", i.status === "Overdue" ? "font-semibold text-[#DC2626]" : "text-[#7A8399]")}>{i.status === "Paid" ? `Paid ${i.paidOn}` : i.terms === "On delivery" ? "On delivery" : `Pay by ${i.due}`}</p></div>
            <p className="mt-1 text-[11px] text-[#A5ACBD]">{i.terms === "My date" ? "Your own date" : i.terms === "On delivery" ? "Pay on delivery" : `Pay in ${i.terms}`}</p>
          </Card>
        ))}
      </div>
    </Screen>
  )
}

export function InvoicePage() {
  const { id } = useParams()
  const [qs] = useSearchParams()
  return <InvoiceInner key={`${id}-${qs.get("pay") || ""}`} />
}
function InvoiceInner() {
  const { id } = useParams()
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const inv = s.invoices.find((i) => i.id === id)
  const [pay, setPay] = useState(qs.get("pay") === "1")
  const [how, setHow] = useState<"Card" | "Bank transfer">(s.billing.method)
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState(false)
  const [why, setWhy] = useState("")
  if (!inv) return <Screen title="Invoice" back="/invoices"><Empty text="Not found." /></Screen>
  const open = ["To pay", "Due soon", "Overdue"].includes(inv.status)
  const d = s.deliveries.find((x) => x.id === inv.deliveryId)
  const net = Math.round((inv.amount / 1.21) * 100) / 100
  return (
    <Screen title={inv.no} back="/invoices" right={inv.status !== "After delivery" ? <button aria-label="Download PDF" onClick={() => toast(`${inv.no}.pdf downloaded`)} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><Download size={17} /></button> : undefined}
      bottom={open ? <div className="flex gap-3"><Btn kind="outline" className="flex-1" onClick={() => setAsk(true)}>Question</Btn><Btn className="flex-1" icon={<Wallet size={16} />} onClick={() => setPay(true)}>Pay Now</Btn></div> : undefined}>
      <div className={cn("rounded-[28px] p-5 text-center", inv.status === "Overdue" ? "bg-[#FDECEC]" : inv.status === "Paid" ? "bg-[#E9F8EF]" : "bg-[#F3F6FF]")}>
        <p className="text-[34px] font-extrabold text-[#0B1020]">{eur(inv.amount)}</p>
        <p className={cn("text-[13px] font-semibold", inv.status === "Overdue" ? "text-[#DC2626]" : "text-[#5B6478]")}>{inv.status === "Paid" ? `Paid on ${inv.paidOn}` : inv.status === "After delivery" ? "Invoiced after delivery" : `Pay by ${inv.due}`}</p>
        <Chip value={inv.status} className="mt-3" />
      </div>
      {inv.status === "Disputed" && <div className="mt-4"><Note tone="amber"><b>Your question:</b> {inv.dispute}. EXTRIA Finance is checking it. You don’t need to pay until they answer.</Note></div>}
      {inv.status === "After delivery" && <div className="mt-4"><Note>The invoice is made when the delivery is done. You pay {inv.terms === "On delivery" ? "on the delivery day" : `by ${inv.due}`}.</Note></div>}
      <Card className="mt-4"><Kv items={[["Delivery", inv.ref], ["When you pay", inv.terms === "My date" ? "Your own date" : inv.terms === "On delivery" ? "On delivery" : `In ${inv.terms}`], ["Issued", inv.issued], ["Transport", eur(net)], ["VAT (21%)", eur(Math.round((inv.amount - net) * 100) / 100)], ...(inv.method ? [["Paid by", inv.method] as [string, string]] : [])]} /></Card>
      {d && <Btn kind="ghost" className="mt-2 w-full" icon={<Truck size={16} />} onClick={() => go(`/deliveries/${d.id}`)}>Open {d.ref}</Btn>}
      <SectionHead title="History" />
      <Timeline items={inv.history} />
      {pay && open && (
        <Sheet title={`Pay ${eur(inv.amount)}`} sub={`${inv.no} · ${inv.ref}`} onClose={() => setPay(false)}
          footer={<Btn className="flex-1" disabled={busy} onClick={() => { setBusy(true); window.setTimeout(() => { updateInvoice(inv.id, { status: "Paid", paidOn: fmtDate(new Date()), method: how === "Card" ? `Card · ${s.billing.card}` : "Bank transfer" }, how === "Card" ? `Paid by card (${s.billing.card})` : "Bank transfer received"); setBusy(false); setPay(false); toast("Payment received. Thank you.") }, 1500) }}>{busy ? "Paying…" : how === "Card" ? `Pay ${eur(inv.amount)}` : "I Have Paid"}</Btn>}>
          <div className="flex flex-col gap-2">
            {([["Card", CreditCard, s.billing.card], ["Bank transfer", Landmark, "Pay from your bank"]] as const).map(([m, I, sub]) => <button key={m} onClick={() => setHow(m)} className={cn("flex items-center gap-3 rounded-2xl border-2 p-4 text-left", how === m ? "border-[#315BEA] bg-[#F3F6FF]" : "border-[#E8EBF3]")}><I size={19} className="text-[#315BEA]" /><span className="flex-1"><span className="block text-[14px] font-bold text-[#0B1020]">{m}</span><span className="text-[12px] text-[#7A8399]">{sub}</span></span>{how === m && <Check size={18} className="text-[#315BEA]" />}</button>)}
            {how === "Bank transfer" && <div className="rounded-2xl bg-[#F7F8FB] p-4"><Kv items={[["Pay to", "EXTRIA Logistics S.L."], ["IBAN", "ES12 0049 1500 0512 3456 7890"], ["Reference", inv.no]]} /></div>}
          </div>
        </Sheet>
      )}
      {ask && <Sheet title="Question about this invoice" sub="EXTRIA Finance answers within 1 working day. You don’t pay until it’s sorted." onClose={() => setAsk(false)} footer={<Btn className="flex-1" disabled={!why.trim()} onClick={() => { updateInvoice(inv.id, { status: "Disputed", dispute: why.trim() }, `You asked: ${why.trim()}`); setAsk(false); toast("Sent to EXTRIA Finance") }}>Send</Btn>}><textarea className={inputCls + " h-28 py-3"} value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. The price is different from the booking." /></Sheet>}
    </Screen>
  )
}

/* ============================== Addresses & sites ============================== */
export function Sites() {
  const go = useNavigate()
  const s = useCustomer()
  return (
    <Screen title="Addresses & Sites" back="/more" canvas bottom={<Btn className="w-full" icon={<Plus size={16} />} onClick={() => go("/sites/new")}>Add Address</Btn>}>
      <p className="mb-4 text-[13px] text-[#7A8399]">Goods entrance, check-in and opening hours go to every driver, so they find the right door.</p>
      <div className="flex flex-col gap-3">
        {s.sites.map((x) => (
          <Card key={x.id} onClick={() => go(`/sites/${x.id}`)}>
            <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Warehouse size={19} /></span><div className="min-w-0 flex-1"><p className="text-[14px] font-bold text-[#0B1020]">{x.name}</p><p className="truncate text-[12px] text-[#7A8399]">{x.address}</p></div><Chip value={x.kind} /></div>
            <p className="mt-3 border-t border-[#F1F3F8] pt-3 text-[12px] text-[#5B6478]"><b>Entrance:</b> {x.entrance}</p>
          </Card>
        ))}
      </div>
    </Screen>
  )
}

export function SitePage() {
  const { id } = useParams()
  return <SiteInner key={id} />
}
function SiteInner() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const isNew = id === "new"
  const ex = s.sites.find((x) => x.id === id)
  const [f, setF] = useState<Site>(ex || { id: "s" + Date.now(), name: "", address: "", entrance: "", checkin: "", hours: "Mon–Fri 08:00–17:00", parking: "", safety: "No special rules", contact: "", checked: "Not yet checked by a driver", kind: "Both" })
  if (!isNew && !ex) return <Screen title="Address" back="/sites"><Empty text="Not found." /></Screen>
  const set = (k: keyof Site) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const save = () => { customerStore.set((x) => ({ ...x, sites: isNew ? [...x.sites, f] : x.sites.map((y) => (y.id === f.id ? f : y)) })); toast(isNew ? "Address added" : "Saved. Drivers see the new details."); if (isNew) go(`/sites/${f.id}`, { replace: true }) }
  const used = s.deliveries.filter((d) => d.pickupSite === id || d.dropSite === id)
  return (
    <Screen title={isNew ? "Add Address" : f.name} back="/sites" bottom={<Btn className="w-full" disabled={!f.name.trim() || !f.address.trim()} onClick={save}>{isNew ? "Add Address" : "Save Changes"}</Btn>}>
      <div className="flex flex-col gap-4">
        <Field label="Name"><input className={inputCls} value={f.name} onChange={set("name")} placeholder="e.g. Madrid warehouse" /></Field>
        <Field label="Full address"><input className={inputCls} value={f.address} onChange={set("address")} placeholder="Street, number, postcode, city" /></Field>
        <Field label="Used for"><select className={inputCls} value={f.kind} onChange={set("kind")}><option>Pickup</option><option>Drop-off</option><option>Both</option></select></Field>
        <SectionHead title="For the driver" />
        <Field label="Goods entrance"><input className={inputCls} value={f.entrance} onChange={set("entrance")} placeholder="e.g. Gate 4 on the side street" /></Field>
        <Field label="Check-in"><input className={inputCls} value={f.checkin} onChange={set("checkin")} placeholder="e.g. Security booth, show ID" /></Field>
        <Field label="Opening hours"><input className={inputCls} value={f.hours} onChange={set("hours")} /></Field>
        <Field label="Parking"><input className={inputCls} value={f.parking} onChange={set("parking")} placeholder="Where the van waits" /></Field>
        <Field label="Safety"><input className={inputCls} value={f.safety} onChange={set("safety")} /></Field>
        <Field label="Contact on site"><input className={inputCls} value={f.contact} onChange={set("contact")} placeholder="Name or desk and phone" /></Field>
        {!isNew && <Note>Last checked {f.checked}. Drivers can send notes when something changes; EXTRIA checks them and updates the address.</Note>}
        {!isNew && used.length > 0 && <Card className="py-1">{used.map((d) => <ListRow key={d.id} icon={<Truck size={17} />} title={d.ref} sub={`${d.from} → ${d.to}`} right={<Chip value={d.status === "Draft" ? "Waiting for you" : d.status} />} onClick={() => go(d.status === "Draft" ? `/book?draft=${d.id}` : `/deliveries/${d.id}`)} />)}</Card>}
      </div>
    </Screen>
  )
}

/* ============================== Team ============================== */
const ROLE_CAN: Record<User["role"], string[]> = {
  "Account owner": ["Book and follow deliveries", "Transport Rooms and calls", "Invoices and payments", "Invite and manage the team", "Company details and billing"],
  Booker: ["Book and follow deliveries", "Transport Rooms and calls", "Addresses & sites"],
  "Finance (invoices only)": ["See and pay invoices", "Download invoices and proof of delivery"],
}
export function Team() {
  const go = useNavigate()
  const s = useCustomer()
  const owner = s.me === "Owner"
  const [add, setAdd] = useState(false)
  const [f, setF] = useState({ name: "", email: "", phone: "", role: "Booker" as User["role"] })
  return (
    <Screen title="Team" back="/more" canvas bottom={owner ? <Btn className="w-full" icon={<UserPlus size={16} />} onClick={() => setAdd(true)}>Invite a Person</Btn> : undefined}>
      <div className="flex flex-col gap-3">
        {s.users.map((u) => <Card key={u.email} onClick={() => go(`/team/${slug(u.email)}`)} className="flex items-center gap-3"><Avatar name={u.name} size={46} /><div className="min-w-0 flex-1"><p className="text-[15px] font-bold text-[#0B1020]">{u.name}</p><p className="truncate text-[12px] text-[#7A8399]">{u.role}</p></div><Chip value={u.status} /></Card>)}
      </div>
      {!owner && <p className="mt-4 text-center text-[12px] text-[#7A8399]">Only the account owner can invite or change people.</p>}
      {add && (
        <Sheet title="Invite a person" sub="They get an email to set a password, then a code on their phone each time." onClose={() => setAdd(false)}
          footer={<Btn className="flex-1" disabled={!f.name.trim() || !f.email.includes("@")} onClick={() => { customerStore.set((x) => ({ ...x, users: [...x.users, { ...f, name: f.name.trim(), email: f.email.trim(), status: "Invited", last: "—", since: "Invited today" }] })); setAdd(false); toast(`Invitation sent to ${f.email}`); setF({ name: "", email: "", phone: "", role: "Booker" }) }}>Send Invitation</Btn>}>
          <div className="flex flex-col gap-3">
            <Field label="Full name"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Work email"><input className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Mobile (for the sign-in code)"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="+34 6.." /></Field>
            <div className="flex flex-col gap-2">{(Object.keys(ROLE_CAN) as User["role"][]).map((r) => <button key={r} onClick={() => setF({ ...f, role: r })} className={cn("rounded-2xl border-2 p-3 text-left", f.role === r ? "border-[#315BEA] bg-[#F3F6FF]" : "border-[#E8EBF3]")}><p className="text-[14px] font-bold text-[#0B1020]">{r}</p><p className="text-[11px] text-[#7A8399]">{ROLE_CAN[r].join(" · ")}</p></button>)}</div>
          </div>
        </Sheet>
      )}
    </Screen>
  )
}

export function Member() {
  const { id } = useParams()
  const s = useCustomer()
  const u = s.users.find((x) => slug(x.email) === id)
  const [off, setOff] = useState(false)
  if (!u) return <Screen title="Person" back="/team"><Empty text="Not found." /></Screen>
  const owner = s.me === "Owner"
  const isMe = u.name === meName(s)
  const set = (p: Partial<User>, msg: string) => { customerStore.set((x) => ({ ...x, users: x.users.map((y) => (y.email === u.email ? { ...y, ...p } : y)) })); toast(msg) }
  const canEdit = owner && !isMe
  return (
    <Screen title="Team member" back="/team" bottom={canEdit ? (u.status === "Deactivated" ? <Btn kind="success" className="w-full" onClick={() => set({ status: "Active" }, `${u.name} can sign in again`)}>Turn Login Back On</Btn> : <div className="flex gap-3">{u.status === "Invited" && <Btn kind="outline" className="flex-1" onClick={() => toast(`Invitation sent again to ${u.email}`)}>Resend</Btn>}<Btn kind="danger" className="flex-1" onClick={() => setOff(true)}>Turn Off Login</Btn></div>) : undefined}>
      <div className="flex flex-col items-center text-center"><Avatar name={u.name} size={84} /><p className="mt-3 text-[20px] font-extrabold text-[#0B1020]">{u.name}</p><p className="text-[12px] text-[#7A8399]">{u.email}</p><Chip value={u.status} className="mt-2" /></div>
      <SectionHead title="Role" />
      {canEdit ? <div className="flex flex-col gap-2">{(Object.keys(ROLE_CAN) as User["role"][]).map((r) => <button key={r} onClick={() => set({ role: r }, "Role changed")} className={cn("flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left text-[14px] font-semibold", u.role === r ? "border-[#315BEA] bg-[#F3F6FF] text-[#0B1020]" : "border-[#E8EBF3] text-[#5B6478]")}>{r}{u.role === r && <Check size={16} className="ml-auto text-[#315BEA]" />}</button>)}</div> : <Card><p className="text-[14px] font-semibold text-[#0B1020]">{u.role}</p></Card>}
      <SectionHead title={`What ${u.name.split(" ")[0]} can do`} />
      <Card>{ROLE_CAN[u.role].map((c) => <p key={c} className="flex items-center gap-2 py-1.5 text-[13px] text-[#0B1020]"><CheckCircle2 size={15} className="text-[#16A34A]" /> {c}</p>)}</Card>
      <Card className="mt-4"><Kv items={[["Mobile", u.phone || "—"], ["Since", u.since], ["Last sign-in", u.last]]} /></Card>
      {off && <Sheet title={`Turn off ${u.name}’s login?`} sub="They can’t sign in any more. Their bookings stay." onClose={() => setOff(false)} footer={<><Btn kind="outline" className="flex-1" onClick={() => setOff(false)}>Cancel</Btn><Btn kind="danger" className="flex-1" onClick={() => { set({ status: "Deactivated" }, `${u.name} can no longer sign in`); setOff(false) }}>Turn Off</Btn></>}><span /></Sheet>}
    </Screen>
  )
}

/* ============================== Account & documents ============================== */
export function Account() {
  const s = useCustomer()
  const owner = s.me === "Owner"
  const [bill, setBill] = useState(s.billing)
  const [pw, setPw] = useState(false)
  const [card, setCard] = useState(false)
  const setDoc = (name: string, status: "Checking" | "Passed" | "Valid", expiry?: string) => customerStore.set((x) => ({ ...x, docs: x.docs.map((d) => (d.name === name ? { ...d, status, expiry: expiry || d.expiry } : d)) }))
  return (
    <Screen title="Account & Documents" back="/more" canvas>
      <Card className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Building2 size={22} /></span><div className="flex-1"><p className="text-[15px] font-bold text-[#0B1020]">{s.company.name}</p><p className="text-[12px] text-[#7A8399]">{s.company.taxId} · since {s.company.since}</p></div><Chip value="Verified" /></Card>
      <Card className="mt-3"><Kv items={[["Address", s.company.address], ["Phone", s.company.phone], ["Account manager", "Albert Flores (EXTRIA)"]]} /><Btn kind="soft" small className="mt-3" icon={<Phone size={14} />} onClick={() => callExtria("Change company details")}>Ask EXTRIA to Change</Btn></Card>
      <SectionHead title="Checks and documents" />
      <Card className="py-1">{s.docs.map((d) => <ListRow key={d.name} icon={<FileText size={18} />} tone={d.status === "Expiring Soon" ? "amber" : "green"} title={d.name} sub={d.expiry} right={<div className="flex items-center gap-2"><Chip value={d.status} />{owner && <button aria-label={`Upload new ${d.name}`} onClick={() => { setDoc(d.name, "Checking"); toast("Uploaded. The AI is reading it."); window.setTimeout(() => setDoc(d.name, d.status === "Passed" ? "Passed" : "Valid", d.status === "Passed" ? "Checked today" : "Expires 31 Jan 2028"), 2200) }} className="grid size-8 place-items-center rounded-full bg-[#EEF2FF] text-[#315BEA]"><Plus size={14} /></button>}</div>} />)}</Card>
      {owner ? (
        <>
          <SectionHead title="Billing" action="Save" onAction={() => { customerStore.set((x) => ({ ...x, billing: bill })); toast("Billing saved") }} />
          <Card className="flex flex-col gap-4">
            <Field label="Invoices go to"><input className={inputCls} value={bill.email} onChange={(e) => setBill({ ...bill, email: e.target.value })} /></Field>
            <Field label="Usual payment terms" hint="Only a suggestion: each booking can use other terms or your own date."><select className={inputCls} value={bill.terms} onChange={(e) => setBill({ ...bill, terms: e.target.value as Terms })}><option value="On delivery">Pay on delivery</option><option value="30 days">Pay in 30 days</option><option value="60 days">Pay in 60 days</option></select></Field>
            <Field label="Usual way to pay"><select className={inputCls} value={bill.method} onChange={(e) => setBill({ ...bill, method: e.target.value as "Card" | "Bank transfer" })}><option>Bank transfer</option><option>Card</option></select></Field>
            <button onClick={() => setCard(true)} className="flex items-center justify-between rounded-2xl bg-[#F7F8FB] p-4 text-left"><span className="flex items-center gap-2 text-[14px] text-[#0B1020]"><CreditCard size={17} className="text-[#315BEA]" /> {s.billing.card}</span><span className="text-[13px] font-semibold text-[#315BEA]">Change</span></button>
          </Card>
        </>
      ) : <Card className="mt-6"><p className="text-[13px] text-[#7A8399]">Billing is managed by your account owner.</p></Card>}
      <SectionHead title="Sign-in" />
      <Card className="py-1"><ListRow icon={<ShieldCheck size={18} />} title="Change password" sub="Changed 2 months ago" onClick={() => setPw(true)} /><ListRow icon={<Phone size={18} />} title="Phone for codes" sub={owner ? "+34 600 ••• 421" : "+34 600 ••• 019"} /></Card>
      {pw && <Sheet title="Change password" onClose={() => setPw(false)} footer={<Btn className="flex-1" onClick={() => { setPw(false); toast("Password changed") }}>Save</Btn>}><div className="flex flex-col gap-3"><Field label="Current password"><input type="password" className={inputCls} /></Field><Field label="New password"><input type="password" className={inputCls} /></Field></div></Sheet>}
      {card && <Sheet title="Change card" sub="We check it’s you with a code first." onClose={() => setCard(false)}><div className="flex flex-col gap-3"><Field label="Card number"><input className={inputCls} placeholder="•••• •••• •••• ••••" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Expiry"><input className={inputCls} placeholder="MM/YY" /></Field><Field label="CVC"><input className={inputCls} placeholder="•••" /></Field></div><CodeBoxes to="your phone" onDone={() => { customerStore.set((x) => ({ ...x, billing: { ...x.billing, card: "Mastercard ending 2290" } })); setCard(false); toast("Card saved") }} /></div></Sheet>}
    </Screen>
  )
}

/* ============================== Help & support ============================== */
const FAQ = [
  ["How do I change a delivery?", "Before pickup, write in the delivery’s Transport Room or call EXTRIA. You can cancel it yourself until the driver picks up."],
  ["When do I pay?", "You choose when you book: on delivery, in 30 or 60 days, or on your own date."],
  ["Can I talk to the driver?", "Yes, in the Transport Room. Phone numbers stay hidden, and you never call the carrier directly."],
  ["Which documents do I need?", "The AI tells you when you book, based on your goods, and checks each one you add."],
]
export function Support() {
  const go = useNavigate()
  const s = useCustomer()
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ topic: "", ref: "", text: "" })
  const [faq, setFaq] = useState(-1)
  return (
    <Screen title="Help & Support" back="/more" canvas bottom={<div className="flex gap-3"><Btn kind="outline" className="flex-1" icon={<Phone size={16} />} onClick={() => callExtria()}>Call</Btn><Btn className="flex-1" icon={<Plus size={16} />} onClick={() => setOpen(true)}>Ask a Question</Btn></div>}>
      <SectionHead title="Your questions" />
      <div className="-mt-1 flex flex-col gap-3">{s.tickets.map((t) => <Card key={t.id} onClick={() => go(`/support/${t.id}`)}><div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{t.no}{t.ref ? ` · ${t.ref}` : ""}</p><Chip value={t.status} /></div><p className="mt-1 text-[14px] font-bold text-[#0B1020]">{t.topic}</p><p className="text-[11px] text-[#A5ACBD]">{t.opened}</p></Card>)}</div>
      <SectionHead title="Common questions" />
      <Card className="py-1">{FAQ.map(([q, a], i) => <div key={q} className="border-b border-[#F1F3F8] py-3 last:border-0"><button className="flex w-full items-center justify-between text-left text-[14px] font-semibold text-[#0B1020]" onClick={() => setFaq(faq === i ? -1 : i)}>{q}<ChevronRight size={16} className={cn("text-[#B5BCCB] transition-transform", faq === i && "rotate-90")} /></button>{faq === i && <p className="mt-2 text-[13px] text-[#5B6478]">{a}</p>}</div>)}</Card>
      {open && (
        <Sheet title="Ask a question" sub="The AI answers straight away. A person from EXTRIA follows up." onClose={() => setOpen(false)}
          footer={<Btn className="flex-1" disabled={!f.topic.trim() || !f.text.trim()} onClick={() => { const id = "t" + Date.now(); customerStore.set((x) => ({ ...x, tickets: [{ id, no: `SUP-${3302 + x.tickets.length}`, topic: f.topic.trim(), ref: f.ref, status: "Answered", opened: `Today ${now()}`, msgs: [{ who: `${meName(s)} (you)`, text: f.text.trim(), time: now() }, { who: "AI Helper", text: f.ref ? `I’ve looked at ${f.ref}. A person from EXTRIA will confirm here shortly.` : "Thank you. A person from EXTRIA will answer here shortly.", time: now(), kind: "ai" }] }, ...x.tickets] })); setOpen(false); setF({ topic: "", ref: "", text: "" }); go(`/support/${id}`) }}>Send</Btn>}>
          <div className="flex flex-col gap-3">
            <Field label="About"><input className={inputCls} value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} placeholder="e.g. Change the drop-off time" /></Field>
            <Field label="Delivery (optional)"><select className={inputCls} value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })}><option value="">None</option>{s.deliveries.filter((d) => d.status !== "Draft").map((d) => <option key={d.id}>{d.ref}</option>)}</select></Field>
            <Field label="Your question"><textarea className={inputCls + " h-24 py-3"} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
          </div>
        </Sheet>
      )}
    </Screen>
  )
}

export function Ticket() {
  const { id } = useParams()
  const s = useCustomer()
  const t = s.tickets.find((x) => x.id === id)
  const [msg, setMsg] = useState("")
  useEffect(() => {
    if (!t || t.status !== "Answered" || t.msgs.some((m) => m.who.includes("EXTRIA Support"))) return
    const h = window.setTimeout(() => customerStore.set((x) => ({ ...x, tickets: x.tickets.map((y) => (y.id === t.id ? { ...y, msgs: [...y.msgs, { who: "Sofia Marin (EXTRIA Support)", text: "Hello, I’m on it and will update you here within the hour.", time: now() }] } : y)) })), 4000)
    return () => window.clearTimeout(h)
  }, [t?.id])
  if (!t) return <Screen title="Question" back="/support"><Empty text="Not found." /></Screen>
  const set = (p: Partial<typeof t>) => customerStore.set((x) => ({ ...x, tickets: x.tickets.map((y) => (y.id === t.id ? { ...y, ...p } : y)) }))
  const send = () => { if (!msg.trim()) return; set({ status: "Open", msgs: [...t.msgs, { who: `${meName(s)} (you)`, text: msg.trim(), time: now() }] }); setMsg("") }
  return (
    <Screen title={t.no} back="/support" right={t.status !== "Closed" ? <button onClick={() => set({ status: "Closed" })} className="text-[13px] font-semibold text-[#16A34A]">Solved</button> : <button onClick={() => set({ status: "Open" })} className="text-[13px] font-semibold text-[#315BEA]">Reopen</button>}
      bottom={t.status !== "Closed" ? <div className="flex items-center gap-2"><input className={inputCls + " h-11 rounded-full"} value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Write a reply…" /><button aria-label="Send" onClick={send} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#315BEA] text-white"><Send size={17} /></button></div> : undefined}>
      <p className="text-[17px] font-bold text-[#0B1020]">{t.topic}</p>
      <p className="mb-4 text-[12px] text-[#7A8399]">Opened {t.opened}{t.ref ? ` · ${t.ref}` : ""} · <Chip value={t.status} /></p>
      <div className="flex flex-col gap-3">{t.msgs.map((m, i) => m.kind === "ai" ? <div key={i} className="max-w-[86%] rounded-[20px] rounded-bl-md bg-[#F0F4FF] px-4 py-3 text-[13px] text-[#0B1020]"><p className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#315BEA]"><Sparkles size={12} /> AI Helper</p>{m.text}</div>
        : <div key={i} className={cn("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[13px]", m.who.includes("(you)") ? "ml-auto rounded-br-md bg-[#315BEA] text-white" : "rounded-bl-md bg-[#F3F6FF] text-[#0B1020]")}>{!m.who.includes("(you)") && <b className="block text-[11px] text-[#315BEA]">{m.who}</b>}{m.text}<p className={cn("mt-1 text-[10px]", m.who.includes("(you)") ? "text-white/70" : "text-[#A5ACBD]")}>{m.time}</p></div>)}</div>
    </Screen>
  )
}
