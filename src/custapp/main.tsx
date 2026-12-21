import { useEffect, useRef, useState } from "react"
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router"
import { AlertTriangle, Bell, Camera, ChevronRight, Clock, Download, FileText, Mail, MapPin, MessageCircle, Phone, Plus, Search, Send, ShieldCheck, Sparkles, Star, Truck, Wallet, X } from "lucide-react"
import { FleetMap, LiveMap } from "@/phase2/map"
import { customerStore, eur, now, termsLabel, updateDelivery, useCustomer, withVatOf, type Delivery, type Msg } from "@/phase2/external/customerStore"
import { Btn, Card, Chip, Empty, Kv, Note, Pills, Progress, Screen, SectionHead, Sheet, StatusBar, UTabs, inputCls, toast } from "@/mobile/kit"
import { TabBar, appAlerts, appLink, callExtria, city, meName, running, statusOf, trackOf } from "@/custapp/shell"
import cn from "@/utils/cn"

const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 19 ? "Good afternoon" : "Good evening" }
const POS: [number, number][] = [[585, 345], [330, 400], [745, 228], [150, 495]]
const toneOf = { danger: ["bg-[#FDECEC]", "text-[#DC2626]", AlertTriangle], warning: ["bg-[#FFF6E5]", "text-[#D97706]", Clock], info: ["bg-[#EEF2FF]", "text-[#315BEA]", Bell] } as const

/* ============================== Home ============================== */
export function HomeScreen() {
  const go = useNavigate()
  const s = useCustomer()
  const run = running(s)
  const alerts = appAlerts(s)
  const unread = s.notifs.filter((n) => !n.read).length
  const waiting = s.deliveries.filter((d) => d.status === "Draft").length + s.emails.filter((e) => e.status === "Question for you").length
  const toPay = s.invoices.filter((i) => ["To pay", "Due soon", "Overdue"].includes(i.status))
  const moving = run.find((d) => d.status === "On the way" || d.status === "Picked Up")
  return (
    <div className="flex h-full flex-col bg-[#F6F7FB]">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="rounded-b-[32px] bg-[#315BEA] pb-6 text-white">
          <StatusBar dark />
          <div className="flex items-center gap-3 px-5 pt-2">
            <span className="grid size-12 place-items-center rounded-full bg-white/20 text-[16px] font-bold">{s.me === "Owner" ? "LM" : "JP"}</span>
            <div className="min-w-0 flex-1"><p className="text-[13px] text-white/75">{greeting()},</p><p className="truncate text-[19px] font-bold">{meName(s)}</p></div>
            <button aria-label="Notifications" onClick={() => go("/notifications")} className="relative grid size-11 place-items-center rounded-full bg-white/15"><Bell size={19} />{unread > 0 && <span className="absolute right-2.5 top-2.5 size-2.5 rounded-full bg-[#F87171] ring-2 ring-[#315BEA]" />}</button>
            <button aria-label="Call EXTRIA" onClick={() => callExtria()} className="grid size-11 place-items-center rounded-full bg-white/15"><Phone size={19} /></button>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); const q = new FormData(e.currentTarget).get("q"); go(`/deliveries?q=${encodeURIComponent(String(q || ""))}`) }} className="mx-5 mt-5 flex h-12 items-center gap-3 rounded-2xl bg-white px-4 text-[#0B1020]">
            <Search size={18} className="text-[#A5ACBD]" /><input name="q" aria-label="Search deliveries" placeholder="Search by reference or city" className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-[#A5ACBD]" />
          </form>
          <button onClick={() => go("/book")} className="mx-5 mt-3 flex w-[calc(100%-40px)] items-center gap-3 rounded-2xl bg-white/12 bg-white/10 p-3.5 text-left">
            <span className="grid size-11 place-items-center rounded-2xl bg-white text-[#315BEA]"><Plus size={22} /></span>
            <span className="flex-1"><span className="block text-[15px] font-bold">Book a delivery</span><span className="text-[12px] text-white/75">The AI checks your goods and papers</span></span>
            <ChevronRight size={18} className="text-white/70" />
          </button>
        </div>

        <div className="px-5 pb-6 pt-5">
          <div className="grid grid-cols-3 gap-2">
            {([[run.length, "Active", "/deliveries"], [run.filter((d) => d.eta.startsWith("Today")).length, "Arriving today", "/tracking"], [waiting, "Waiting for you", "/alerts"]] as const).map(([v, k, to]) => (
              <button key={k} onClick={() => go(to)} className="rounded-[20px] bg-white p-3 text-center shadow-sm"><p className={cn("text-[24px] font-extrabold", k === "Waiting for you" && v ? "text-[#D97706]" : "text-[#0B1020]")}>{v}</p><p className="text-[11px] text-[#7A8399]">{k}</p></button>
            ))}
          </div>

          {s.me === "Owner" && toPay.length > 0 && (
            <button onClick={() => go("/invoices")} className="mt-3 flex w-full items-center gap-3 rounded-[24px] bg-[#0B1020] p-4 text-left text-white">
              <span className="grid size-11 place-items-center rounded-2xl bg-white/10"><Wallet size={20} /></span>
              <span className="flex-1"><span className="block text-[12px] text-white/60">To pay</span><span className="text-[20px] font-extrabold">{eur(toPay.reduce((a, i) => a + i.amount, 0))}</span></span>
              {toPay.some((i) => i.status === "Overdue") && <span className="rounded-full bg-[#EF4444]/20 px-3 py-1 text-[11px] font-semibold text-[#FCA5A5]">1 overdue</span>}
              <ChevronRight size={18} className="text-white/50" />
            </button>
          )}

          <SectionHead title="Needs your attention" action={alerts.length ? `All (${alerts.length})` : undefined} onAction={() => go("/alerts")} />
          {alerts.length === 0 ? <Card><p className="text-[13px] text-[#7A8399]">Nothing needs you right now.</p></Card> : (
            <Card className="py-1">{alerts.slice(0, 3).map((a) => { const [bg, fg, I] = toneOf[a.level]; return (
              <button key={a.id} onClick={() => go(a.link)} className="flex w-full items-center gap-3 border-b border-[#F1F3F8] py-3 text-left last:border-0">
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", bg, fg)}><I size={18} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold text-[#0B1020]">{a.title}</span><span className="block truncate text-[12px] text-[#7A8399]">{a.text}</span></span>
                <ChevronRight size={16} className="text-[#B5BCCB]" />
              </button>) })}</Card>
          )}

          {moving && (
            <>
              <SectionHead title="On the road now" action="Map" onAction={() => go("/tracking")} />
              <Card onClick={() => go(`/deliveries/${moving.id}`)} className="overflow-hidden p-0">
                <LiveMap compact height={140} state={trackOf(moving)} progress={moving.progress} />
                <div className="p-4"><div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{moving.ref} · {moving.carrier}</p><Chip value={statusOf(moving)} /></div><p className="mt-1 text-[17px] font-bold text-[#0B1020]">{city(moving.from)} → {city(moving.to)}</p><p className={cn("mt-1 text-[13px]", moving.risk ? "font-semibold text-[#D97706]" : "text-[#7A8399]")}>Arriving {moving.eta}{moving.risk ? ` · ${moving.risk}` : ""}</p></div>
              </Card>
            </>
          )}

          <SectionHead title="Your deliveries" action="See all" onAction={() => go("/deliveries")} />
          <div className="flex flex-col gap-3">{run.filter((d) => d.id !== moving?.id).map((d) => <DeliveryCard key={d.id} d={d} />)}</div>

          <Card className="mt-4 flex items-center gap-3" onClick={() => go("/emails")}>
            <span className="grid size-11 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Mail size={19} /></span>
            <div className="flex-1"><p className="text-[14px] font-bold text-[#0B1020]">Or send an email</p><p className="text-[12px] text-[#7A8399]">Write to orders@extria.com. The AI makes the booking.</p></div>
            <ChevronRight size={16} className="text-[#B5BCCB]" />
          </Card>
        </div>
      </div>
      <TabBar />
    </div>
  )
}

export function DeliveryCard({ d }: { d: Delivery }) {
  const go = useNavigate()
  return (
    <Card onClick={() => go(d.status === "Draft" ? `/book?draft=${d.id}` : `/deliveries/${d.id}`)}>
      <div className="flex items-center justify-between"><p className="text-[12px] font-semibold text-[#7A8399]">{d.ref}</p><Chip value={statusOf(d)} /></div>
      <div className="mt-3 flex gap-3">
        <div className="flex flex-col items-center pt-1"><span className="size-2.5 rounded-full border-2 border-[#315BEA]" /><span className="my-1 h-6 w-0.5 bg-[#DDE3F5]" /><span className="size-2.5 rounded-full bg-[#315BEA]" /></div>
        <div className="flex-1 text-[13px]"><p className="font-semibold text-[#0B1020]">{d.from}</p><p className="text-[#7A8399]">Pickup {d.pickup}</p><p className="mt-1.5 font-semibold text-[#0B1020]">{d.to}</p><p className="text-[#7A8399]">{d.status === "Delivered" ? `Delivered ${d.pod?.time}` : d.status === "Draft" ? "Waiting for your documents" : `Arrive ${d.eta || d.deliverBy}`}</p></div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-[#F1F3F8] pt-3 text-[12px]"><span className="text-[#7A8399]">{d.goods} · {d.pallets} pallets</span><span className="font-semibold text-[#0B1020]">{d.carrier || (d.status === "Draft" ? "—" : "Finding a carrier")}</span></div>
      {["Picked Up", "On the way"].includes(d.status) && <div className="mt-3"><Progress value={d.progress * 100} color={d.risk ? "#F59E0B" : "#315BEA"} /></div>}
    </Card>
  )
}

/* ============================== Notifications ============================== */
export function Notifications() {
  const go = useNavigate()
  const s = useCustomer()
  return (
    <Screen title="Notifications" back="/home" canvas right={<button onClick={() => customerStore.set((x) => ({ ...x, notifs: x.notifs.map((n) => ({ ...n, read: true })) }))} className="text-[13px] font-semibold text-[#315BEA]">Read all</button>}>
      <Card className="py-1">
        {s.notifs.length === 0 && <Empty text="No notifications." />}
        {s.notifs.map((n) => (
          <button key={n.id} onClick={() => { customerStore.set((x) => ({ ...x, notifs: x.notifs.map((m) => (m.id === n.id ? { ...m, read: true } : m)) })); go(appLink(n.link)) }} className="flex w-full gap-3 border-b border-[#F1F3F8] py-3.5 text-left last:border-0">
            <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-[#315BEA]")} />
            <span className="flex-1"><span className={cn("block text-[14px] text-[#0B1020]", !n.read && "font-semibold")}>{n.text}</span><span className="text-[12px] text-[#A5ACBD]">{n.when}</span></span>
          </button>
        ))}
      </Card>
    </Screen>
  )
}

/* ============================== Deliveries ============================== */
export function Deliveries() {
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const [tab, setTab] = useState<"Active" | "Waiting for you" | "Delivered" | "Cancelled">((qs.get("tab") as "Active") || "Active")
  const [q, setQ] = useState(qs.get("q") || "")
  const lists = { Active: running(s), "Waiting for you": s.deliveries.filter((d) => d.status === "Draft"), Delivered: s.deliveries.filter((d) => d.status === "Delivered"), Cancelled: s.deliveries.filter((d) => d.status === "Cancelled") }
  const all = q.trim() ? s.deliveries : lists[tab]
  const list = all.filter((d) => !q.trim() || [d.ref, d.from, d.to, d.goods, d.carrier].join(" ").toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <Screen title="My Deliveries" canvas right={<button aria-label="Live tracking" onClick={() => go("/tracking")} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3] bg-white"><MapPin size={17} /></button>} tabs={<TabBar />}>
      <div className="flex h-12 items-center gap-3 rounded-2xl border border-[#E8EBF3] bg-white px-4"><Search size={18} className="text-[#A5ACBD]" /><input aria-label="Search deliveries" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference, city, goods or carrier" className="flex-1 bg-transparent text-[14px] outline-none" />{q && <button aria-label="Clear search" onClick={() => setQ("")}><X size={16} className="text-[#A5ACBD]" /></button>}</div>
      {!q.trim() && <div className="mt-4"><Pills options={["Active", "Waiting for you", "Delivered", "Cancelled"] as const} value={tab} onChange={setTab} counts={{ Active: lists.Active.length, "Waiting for you": lists["Waiting for you"].length, Delivered: lists.Delivered.length, Cancelled: lists.Cancelled.length }} /></div>}
      <div className="mt-4 flex flex-col gap-3">
        {list.length === 0 && <Card><Empty text="Nothing here." /></Card>}
        {list.map((d) => <DeliveryCard key={d.id} d={d} />)}
      </div>
    </Screen>
  )
}

/* ============================== One delivery ============================== */
const STEPS = ["Booked", "Carrier", "Picked up", "On the way", "Delivered"]
const stepAt = (d: Delivery) => ({ "Finding a carrier": 0, "Carrier found": 1, "Picked Up": 2, "On the way": 3, Delivered: 4 } as Record<string, number>)[d.status] ?? 0
const PROBLEMS = ["It is late", "Wrong address or time", "Goods damaged", "Driver didn’t arrive", "Documents problem", "Other"]
/** Fresh page state for each delivery (tabs, sheets). */
export function DeliveryPage() {
  const { id } = useParams()
  const [qs] = useSearchParams()
  return <DeliveryInner key={`${id}-${qs.get("rate") || ""}`} />
}
function DeliveryInner() {
  const { id } = useParams()
  const go = useNavigate()
  const [qs] = useSearchParams()
  const s = useCustomer()
  const d = s.deliveries.find((x) => x.id === id)
  const [tab, setTab] = useState<"Overview" | "Sites" | "Documents" | "Payment" | "History">("Overview")
  const [problem, setProblem] = useState(false)
  const [pKind, setPKind] = useState("")
  const [pText, setPText] = useState("")
  const [cancel, setCancel] = useState(false)
  const [cWhy, setCWhy] = useState("")
  const [rate, setRate] = useState(qs.get("rate") === "1")
  const [stars, setStars] = useState(0)
  const [rText, setRText] = useState("")
  if (!d) return <Screen title="Delivery" back="/deliveries"><Empty text="Not found." /></Screen>
  if (d.status === "Draft") return <Navigate to={`/book?draft=${d.id}`} replace />
  const delivered = d.status === "Delivered"
  const cancelled = d.status === "Cancelled"
  const beforePickup = d.status === "Finding a carrier" || d.status === "Carrier found"
  const moving = d.status === "On the way" || d.status === "Picked Up"
  const at = stepAt(d)
  const inv = s.invoices.find((i) => i.deliveryId === d.id)
  const me = `${meName(s)} (you)`
  const pick = s.sites.find((x) => x.id === d.pickupSite)
  const drop = s.sites.find((x) => x.id === d.dropSite)
  const bottom = cancelled ? undefined
    : delivered ? (d.rating ? <Btn className="w-full" icon={<MessageCircle size={16} />} onClick={() => go(`/rooms/${d.id}`)}>Transport Room</Btn> : <div className="flex gap-3"><Btn kind="outline" className="flex-1" onClick={() => go(`/rooms/${d.id}`)}>Room</Btn><Btn className="flex-1" icon={<Star size={16} />} onClick={() => setRate(true)}>Rate Carrier</Btn></div>)
    : <div className="flex gap-3">{beforePickup ? <Btn kind="danger" className="flex-1" onClick={() => setCancel(true)}>Cancel</Btn> : <Btn kind="outline" className="flex-1" icon={<AlertTriangle size={16} />} onClick={() => setProblem(true)}>Problem</Btn>}<Btn className="flex-1" icon={<MessageCircle size={16} />} onClick={() => go(`/rooms/${d.id}`)}>Room{d.unread ? ` (${d.unread})` : ""}</Btn></div>
  return (
    <Screen title={d.ref} back="/deliveries" right={<button aria-label="Call EXTRIA" onClick={() => callExtria("About this delivery", d.ref)} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><Phone size={17} /></button>} bottom={bottom}>
      {!cancelled && !delivered && <button aria-label="Open live tracking" onClick={() => go(`/deliveries/${d.id}/track`)} className="block w-full overflow-hidden rounded-[24px]"><LiveMap compact height={170} state={trackOf(d)} progress={d.progress} /></button>}
      <div className="mt-4 flex items-start justify-between gap-3">
        <div><p className="text-[20px] font-extrabold text-[#0B1020]">{city(d.from)} → {city(d.to)}</p><p className="text-[13px] text-[#7A8399]">{d.goods} · {d.pallets} pallets · {d.weight}</p></div>
        <Chip value={statusOf(d)} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[[eur(withVatOf(d.price)), "Price"], [d.pickup.replace(/^(Today|Tomorrow) /, "$1\n"), "Pickup"], [delivered ? d.pod?.time || "" : d.eta || d.deliverBy, delivered ? "Delivered" : d.risk ? "New arrival" : "Arrival"]].map(([v, k]) => <div key={k} className="rounded-2xl bg-[#F3F6FF] px-2 py-3 text-center"><p className={cn("whitespace-pre-line text-[13px] font-bold leading-tight", k === "New arrival" ? "text-[#D97706]" : "text-[#0B1020]")}>{v}</p><p className="mt-1 text-[11px] text-[#7A8399]">{k}</p></div>)}
      </div>
      {!cancelled && <div className="mt-4 grid grid-cols-5 gap-1.5">{STEPS.map((st, i) => <div key={st}><div className={cn("h-1.5 rounded-full", i < at || delivered ? "bg-[#16A34A]" : i === at ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} /><p className={cn("mt-1 text-[10px] font-semibold", i <= at ? "text-[#0B1020]" : "text-[#A5ACBD]")}>{st}</p></div>)}</div>}
      {d.problem && <div className="mt-4"><Note tone="red" icon={<AlertTriangle size={16} />}><b>Problem reported:</b> {d.problem}. EXTRIA will call you.</Note></div>}
      {d.risk && !d.problem && moving && <div className="mt-4"><Note tone="amber" icon={<Clock size={16} />}>{d.risk}. New arrival {d.eta}.</Note></div>}
      {cancelled && <div className="mt-4"><Note icon={<X size={16} />}>This delivery was cancelled. Nothing will be charged.</Note></div>}

      <div className="mt-5"><UTabs options={["Overview", "Sites", "Documents", "Payment", "History"] as const} value={tab} onChange={setTab} /></div>
      {tab === "Overview" && (
        <div className="mt-4 flex flex-col gap-4">
          {d.carrier ? (
            <Card>
              <div className="flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#EEF2FF] text-[#315BEA]"><Truck size={21} /></span><div className="flex-1"><p className="text-[15px] font-bold text-[#0B1020]">{d.carrier}</p><p className="text-[12px] text-[#7A8399]">Van {d.van} · driver {d.driver}</p></div></div>
              <p className="mt-3 text-[12px] text-[#7A8399]">Message the carrier and driver in the Transport Room. For anything else, call EXTRIA.</p>
              <div className="mt-3 grid grid-cols-2 gap-2"><Btn kind="soft" small icon={<MessageCircle size={14} />} onClick={() => go(`/rooms/${d.id}`)}>Message</Btn><Btn kind="soft" small icon={<Phone size={14} />} onClick={() => callExtria("About this delivery", d.ref)}>Call EXTRIA</Btn></div>
            </Card>
          ) : !cancelled && <Note icon={<Sparkles size={16} />}><b>Finding the best carrier.</b> The AI ranks carriers by route, van type and report card. A person at EXTRIA sends the offer. We tell you as soon as one accepts.</Note>}
          {delivered && (
            <Card>
              <div className="flex items-center justify-between"><p className="text-[14px] font-bold text-[#0B1020]">Proof of delivery</p><button aria-label="Download proof of delivery" onClick={() => toast("Proof of delivery downloaded")} className="text-[#315BEA]"><Download size={18} /></button></div>
              <div className="mt-3 flex gap-2">{Array.from({ length: d.pod?.photos || 0 }, (_, i) => <button key={i} aria-label={`Photo ${i + 1}`} onClick={() => toast(`Photo ${i + 1} opened`)} className="grid size-16 place-items-center rounded-xl bg-[#F1F3F8] text-[#7A8399]"><Camera size={18} /></button>)}</div>
              <p className="mt-3 text-[13px] text-[#5B6478]">Signed by <b className="text-[#0B1020]">{d.pod?.signedBy}</b> · {d.pod?.time}</p>
            </Card>
          )}
          {delivered && (
            <Card>
              <p className="text-[14px] font-bold text-[#0B1020]">Your rating of the carrier</p>
              {d.rating ? <><div className="mt-2 flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={18} className={i < d.rating!.stars ? "fill-[#F59E0B] text-[#F59E0B]" : "text-[#E3E7F0]"} />)}</div><p className="mt-2 text-[13px] text-[#5B6478]">“{d.rating.text}”</p></>
                : <><p className="mt-1 text-[13px] text-[#7A8399]">How did {d.carrier} do? You rate the company, not the driver.</p><Btn small className="mt-3" icon={<Star size={14} />} onClick={() => setRate(true)}>Rate the Carrier</Btn></>}
            </Card>
          )}
          <Card onClick={() => go(`/rooms/${d.id}`)}>
            <div className="flex items-center justify-between"><p className="text-[14px] font-bold text-[#0B1020]">Transport Room</p><span className="text-[12px] font-semibold text-[#315BEA]">{d.unread ? `${d.unread} new` : "Open"}</span></div>
            {d.room.slice(-2).map((m, i) => <p key={i} className="mt-2 truncate text-[13px] text-[#5B6478]"><b className="text-[#0B1020]">{m.who.split(" (")[0]}:</b> {m.text}</p>)}
          </Card>
          {moving && <Btn kind="outline" className="w-full" icon={<MapPin size={16} />} onClick={() => go(`/deliveries/${d.id}/track`)}>Open Live Tracking</Btn>}
          {d.fromEmail && <Btn kind="ghost" className="w-full" icon={<Mail size={16} />} onClick={() => go(`/emails/${d.fromEmail}`)}>Booked from your email</Btn>}
        </div>
      )}
      {tab === "Sites" && (
        <div className="mt-4 flex flex-col gap-3">
          {([["Pickup", pick, d.pickup], ["Drop-off", drop, `by ${d.deliverBy}`]] as const).map(([t, x, when]) => x && (
            <Card key={t}><p className="text-[11px] font-bold uppercase text-[#7A8399]">{t} · {when}</p><p className="mt-1 text-[15px] font-bold text-[#0B1020]">{x.name}</p><p className="text-[12px] text-[#7A8399]">{x.address}</p><div className="mt-2"><Kv items={[["Goods entrance", x.entrance], ["Check-in", x.checkin], ["Hours", x.hours], ["Safety", x.safety]]} /></div><button onClick={() => go(`/sites/${x.id}`)} className="mt-2 text-[13px] font-semibold text-[#315BEA]">Edit this address</button></Card>
          ))}
        </div>
      )}
      {tab === "Documents" && (
        <div className="mt-4 flex flex-col gap-3">
          <Card className="py-1"><p className="pt-3 text-[13px] font-bold text-[#0B1020]">Your papers (checked by the AI)</p>{d.docs.map((x) => <div key={x.name} className="flex items-center gap-3 border-b border-[#F1F3F8] py-3 last:border-0"><FileText size={16} className="text-[#315BEA]" /><span className="flex-1 text-[13px] text-[#0B1020]">{x.name}</span><Chip value={x.status} /></div>)}</Card>
          <Card className="py-1"><p className="pt-3 text-[13px] font-bold text-[#0B1020]">Made by EXTRIA</p>{[["CMR waybill", d.status === "Finding a carrier" ? "Ready at pickup" : "Signed"], ["Proof of delivery", delivered ? "Ready" : "After delivery"], ...(d.category.includes("°C") ? [["Temperature log", delivered ? "Ready" : "Live"]] : [])].map(([k, v]) => <div key={k} className="flex items-center gap-3 border-b border-[#F1F3F8] py-3 last:border-0"><FileText size={16} className="text-[#315BEA]" /><span className="flex-1 text-[13px] text-[#0B1020]">{k}</span>{(v === "Ready" || v === "Signed") ? <button aria-label={`Download ${k}`} onClick={() => toast(`${k} downloaded`)} className="text-[#315BEA]"><Download size={16} /></button> : <Chip value={v} />}</div>)}</Card>
        </div>
      )}
      {tab === "Payment" && (
        <div className="mt-4 flex flex-col gap-3">
          <Card><Kv items={[["Transport", eur(d.price)], ["VAT (21%)", eur(Math.round(d.price * 21) / 100)], ["Total", eur(withVatOf(d.price))]]} /></Card>
          <Card><Kv items={[["When you pay", termsLabel(d.terms, d.due)], ["Method", d.method], ["Invoice", inv ? `${inv.no} · ${inv.status}` : "—"]]} />{s.me === "Owner" && inv && <Btn kind="soft" small className="mt-3" onClick={() => go(`/invoices/${inv.id}`)}>Open Invoice</Btn>}</Card>
          {s.me !== "Owner" && <p className="text-[12px] text-[#7A8399]">Invoices are handled by your account owner.</p>}
        </div>
      )}
      {tab === "History" && <div className="mt-4">{[...d.history].reverse().map((h, i) => <div key={i} className="flex gap-3 pb-4"><span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-[#315BEA]" /><div><p className="text-[13px] text-[#0B1020]">{h.text}</p><p className="text-[11px] text-[#A5ACBD]">{h.when}</p></div></div>)}</div>}

      {problem && (
        <Sheet title="Report a problem" sub="EXTRIA sees it straight away and calls you. The carrier is told in the Transport Room." onClose={() => setProblem(false)}
          footer={<Btn kind="danger" className="flex-1" disabled={!pKind} onClick={() => { updateDelivery(d.id, { problem: pKind, room: [...d.room, { who: me, text: `Problem: ${pKind}.${pText ? " " + pText : ""}`, time: now() }, { who: "AI Helper", text: "EXTRIA has been told. A person will call you.", time: now(), kind: "ai" }] }, `Problem reported: ${pKind}`); setProblem(false); toast("Sent. EXTRIA will call you.") }}>Send</Btn>}>
          <div className="flex flex-wrap gap-2">{PROBLEMS.map((p) => <button key={p} onClick={() => setPKind(p)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-semibold", pKind === p ? "border-[#DC2626] bg-[#FDECEC] text-[#DC2626]" : "border-[#E3E7F0] text-[#5B6478]")}>{p}</button>)}</div>
          <textarea className={inputCls + " mt-4 h-20 py-3"} value={pText} onChange={(e) => setPText(e.target.value)} placeholder="Tell us more (optional)" />
        </Sheet>
      )}
      {cancel && (
        <Sheet title={`Cancel ${d.ref}?`} sub={d.status === "Carrier found" ? `${d.carrier} has already accepted. EXTRIA tells them straight away.` : "EXTRIA stops looking for a carrier."} onClose={() => setCancel(false)}
          footer={<><Btn kind="outline" className="flex-1" onClick={() => setCancel(false)}>Keep It</Btn><Btn kind="danger" className="flex-1" disabled={!cWhy} onClick={() => { updateDelivery(d.id, { status: "Cancelled", progress: 0, room: [...d.room, { who: "AI Helper", text: `The customer cancelled this delivery (${cWhy}).`, time: now(), kind: "ai" }] }, `Cancelled by you: ${cWhy}`); customerStore.set((x) => ({ ...x, invoices: x.invoices.filter((i) => i.deliveryId !== d.id) })); setCancel(false); toast("Delivery cancelled") }}>Cancel Delivery</Btn></>}>
          <div className="flex flex-col gap-2">{["Goods not ready", "Date changed", "Booked by mistake", "Other"].map((r) => <button key={r} onClick={() => setCWhy(r)} className={cn("flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left text-[14px] font-semibold", cWhy === r ? "border-[#315BEA] bg-[#F3F6FF] text-[#0B1020]" : "border-[#E8EBF3] text-[#5B6478]")}>{r}</button>)}</div>
        </Sheet>
      )}
      {rate && delivered && !d.rating && (
        <Sheet title={`Rate ${d.carrier}`} sub="You rate the carrier company, not the driver." onClose={() => setRate(false)}
          footer={<><Btn kind="outline" className="flex-1" onClick={() => setRate(false)}>Later</Btn><Btn className="flex-1" disabled={!stars} onClick={() => { updateDelivery(d.id, { rating: { stars, text: rText.trim() || (stars >= 4 ? "Good service." : "Could be better.") } }, `You rated the carrier ${stars} stars`); setRate(false); toast("Thank you for your rating") }}>Send Rating</Btn></>}>
          <div className="flex justify-center gap-2 py-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} stars`} onClick={() => setStars(n)}><Star size={36} className={n <= stars ? "fill-[#F59E0B] text-[#F59E0B]" : "text-[#E3E7F0]"} /></button>)}</div>
          <textarea className={inputCls + " mt-3 h-20 py-3"} value={rText} onChange={(e) => setRText(e.target.value)} placeholder="What went well, or what could be better? (optional)" />
        </Sheet>
      )}
    </Screen>
  )
}

/* ============================== Live tracking (one delivery, full screen) ============================== */
export function DeliveryTrack() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const d = s.deliveries.find((x) => x.id === id)
  if (!d) return <Screen title="Tracking" back="/deliveries"><Empty text="Not found." /></Screen>
  const moving = d.status === "On the way" || d.status === "Picked Up"
  return (
    <div className="relative h-full bg-[#EEF1F6]">
      <LiveMap height="100%" state={trackOf(d)} progress={d.progress} from={city(d.from)} to={city(d.to)} eta={moving ? d.eta.replace(/^Today /, "") : "Pickup " + d.pickup.replace(/^(Today|Tomorrow) /, "")} />
      <div className="absolute inset-x-0 top-0"><StatusBar /><div className="flex items-center gap-3 px-5"><button aria-label="Go back" onClick={() => go(`/deliveries/${d.id}`)} className="grid size-10 place-items-center rounded-full bg-white shadow"><ChevronRight size={20} className="rotate-180" /></button><span className="rounded-full bg-white px-4 py-2 text-[14px] font-bold text-[#0B1020] shadow">{d.ref}</span></div></div>
      <div className="absolute inset-x-4 bottom-6 rounded-[28px] bg-white p-5 shadow-[0_20px_40px_-20px_rgba(11,16,32,0.4)]">
        <div className="flex items-center justify-between"><p className="text-[12px] font-semibold uppercase text-[#7A8399]">{moving ? "Arriving" : "Waiting for pickup"}</p><Chip value={statusOf(d)} /></div>
        <p className="mt-1 text-[26px] font-extrabold text-[#0B1020]">{moving ? d.eta : d.pickup}</p>
        {d.risk && <p className="text-[13px] font-semibold text-[#D97706]">{d.risk}</p>}
        <p className="mt-2 text-[13px] text-[#7A8399]">{d.carrier ? `${d.carrier} · van ${d.van} · driver ${d.driver}` : "Finding a carrier"}</p>
        <div className="mt-3"><Progress value={d.progress * 100} color={d.risk ? "#F59E0B" : "#315BEA"} /></div>
        <div className="mt-4 grid grid-cols-2 gap-2"><Btn kind="outline" small icon={<Phone size={14} />} onClick={() => callExtria("About this delivery", d.ref)}>Call EXTRIA</Btn><Btn small icon={<MessageCircle size={14} />} onClick={() => go(`/rooms/${d.id}`)}>Room</Btn></div>
      </div>
    </div>
  )
}

/* ============================== Live tracking (all) ============================== */
export function Tracking() {
  const go = useNavigate()
  const s = useCustomer()
  const run = running(s)
  const live = run.filter((d) => d.status === "On the way" || d.status === "Picked Up")
  return (
    <Screen title="Live Tracking" back="/deliveries" canvas>
      <div className="overflow-hidden rounded-[24px]"><FleetMap height={280} onOpen={(id) => go(`/deliveries/${id}/track`)} items={live.map((d, i) => ({ id: d.id, ref: d.ref, pos: POS[i] || [500, 300], state: (d.problem ? "problem" : d.risk ? "delay" : "ok") as "problem" | "delay" | "ok", label: `${d.ref} · ${d.eta.replace(/^Today /, "")}` }))} /></div>
      <SectionHead title={`${live.length} on the road · ${run.length - live.length} waiting`} />
      <div className="flex flex-col gap-3">
        {run.map((d) => (
          <Card key={d.id} onClick={() => go(live.includes(d) ? `/deliveries/${d.id}/track` : `/deliveries/${d.id}`)}>
            <div className="flex items-center justify-between"><p className="text-[14px] font-bold text-[#0B1020]">{d.ref} · {city(d.from)} → {city(d.to)}</p><Chip value={statusOf(d)} /></div>
            <p className="mt-1 text-[12px] text-[#7A8399]">{d.carrier || "Finding a carrier"} · {live.includes(d) ? `Arriving ${d.eta}` : `Pickup ${d.pickup}`}</p>
            {live.includes(d) && <div className="mt-3"><Progress value={d.progress * 100} color={d.risk ? "#F59E0B" : "#315BEA"} /></div>}
          </Card>
        ))}
      </div>
    </Screen>
  )
}

/* ============================== Transport rooms ============================== */
export function Rooms() {
  const go = useNavigate()
  const s = useCustomer()
  const list = s.deliveries.filter((d) => d.status !== "Draft" && d.room.length)
  return (
    <Screen title="Transport Rooms" canvas tabs={<TabBar />}>
      <p className="mb-4 text-[13px] text-[#7A8399]">One chat per delivery with the carrier, the driver and EXTRIA. Driver breaks and new arrival times show here by themselves.</p>
      <div className="flex flex-col gap-3">
        {list.map((d) => { const last = d.room[d.room.length - 1]; return (
          <Card key={d.id} onClick={() => go(`/rooms/${d.id}`)} className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#EEF2FF] text-[13px] font-bold text-[#315BEA]">{d.ref.slice(-3)}</span>
            <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><p className="truncate text-[14px] font-bold text-[#0B1020]">{city(d.from)} → {city(d.to)}</p><span className="shrink-0 text-[11px] text-[#A5ACBD]">{last.time}</span></div><p className="truncate text-[12px] text-[#7A8399]">{last.who.split(" (")[0]}: {last.text}</p></div>
            {!!d.unread && <span className="grid size-5 place-items-center rounded-full bg-[#EF4444] text-[10px] font-bold text-white">{d.unread}</span>}
          </Card>
        ) })}
        {list.length === 0 && <Card><Empty text="No rooms yet." /></Card>}
      </div>
    </Screen>
  )
}

const QUICK = ["Thank you", "Please call the site before arrival", "Is it on time?", "The goods are ready"]
export function Room() {
  const { id } = useParams()
  const go = useNavigate()
  const s = useCustomer()
  const d = s.deliveries.find((x) => x.id === id)
  const [text, setText] = useState("")
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { if (d?.unread) updateDelivery(d.id, { unread: 0 }) }, [d?.id, d?.unread])
  useEffect(() => { end.current?.scrollIntoView() }, [d?.room.length])
  if (!d) return <Screen title="Room" back="/rooms"><Empty text="Not found." /></Screen>
  const closed = d.status === "Delivered" || d.status === "Cancelled"
  const send = (t: string) => { if (!t.trim()) return; updateDelivery(d.id, { room: [...d.room, { who: `${meName(s)} (you)`, text: t.trim(), time: now() }] }); setText("") }
  return (
    <div className="flex h-full flex-col bg-[#F6F7FB]">
      <div className="shrink-0 bg-white">
        <StatusBar />
        <div className="flex h-14 items-center gap-3 px-5">
          <button aria-label="Go back" onClick={() => go("/rooms")} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><ChevronRight size={20} className="rotate-180" /></button>
          <button onClick={() => go(`/deliveries/${d.id}`)} className="min-w-0 flex-1 text-center"><p className="truncate text-[16px] font-bold text-[#0B1020]">{d.ref} · {city(d.to)}</p><p className="truncate text-[11px] text-[#7A8399]">{d.carrier || "Carrier not chosen yet"}{d.driver ? ` · driver ${d.driver}` : ""} · EXTRIA</p></button>
          <button aria-label="Call EXTRIA" onClick={() => callExtria("About this delivery", d.ref)} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><Phone size={17} /></button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <p className="mb-4 flex items-center justify-center gap-1.5 text-[11px] text-[#A5ACBD]"><ShieldCheck size={13} /> Messages are translated · phone numbers stay hidden</p>
        <div className="flex flex-col gap-3">{d.room.map((m, i) => <Bubble key={i} m={m} mine={m.who.includes("(you)")} />)}</div>
        <div ref={end} />
      </div>
      {closed ? <p className="shrink-0 bg-white px-5 py-4 text-center text-[12px] text-[#7A8399]">This delivery is finished. The room is kept as a record.</p> : (
        <div className="shrink-0 border-t border-[#EEF0F6] bg-white px-4 pb-1 pt-3">
          <div className="-mx-4 mb-2 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">{QUICK.map((q) => <button key={q} onClick={() => send(q)} className="shrink-0 rounded-full border border-[#E3E7F0] px-3 py-1.5 text-[12px] font-semibold text-[#5B6478]">{q}</button>)}</div>
          <div className="flex items-center gap-2"><input className={inputCls + " h-11 rounded-full"} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder="Write a message…" /><button aria-label="Send" onClick={() => send(text)} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#315BEA] text-white"><Send size={17} /></button></div>
          <div className="flex h-6 items-center justify-center"><span className="h-[5px] w-[134px] rounded-full bg-[#0B1020]" /></div>
        </div>
      )}
    </div>
  )
}

export function Bubble({ m, mine }: { m: Msg; mine: boolean }) {
  if (m.kind === "break" || m.kind === "back" || m.kind === "alert") {
    const st = { break: "bg-[#EEF0FF] text-[#3730A3] border-[#DCDFFE]", back: "bg-[#E9F8EF] text-[#166534] border-[#C9EED8]", alert: "bg-[#FDECEC] text-[#991B1B] border-[#F8CFCF]" }[m.kind]
    return <div className={cn("mx-2 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed", st)}><p className="mb-1 text-[10px] font-bold uppercase tracking-wide opacity-70">{m.kind === "break" ? "Driver break" : m.kind === "back" ? "Back on the road" : "Alert"} · {m.time}</p>{m.text}</div>
  }
  if (m.kind === "ai" || m.who.startsWith("AI")) return <div className="max-w-[86%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-[13px] text-[#0B1020] shadow-sm"><p className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#315BEA]"><Sparkles size={12} /> AI Helper</p>{m.text}<p className="mt-1 text-[10px] text-[#A5ACBD]">{m.time}</p></div>
  return (
    <div className={cn("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[13px]", mine ? "ml-auto rounded-br-md bg-[#315BEA] text-white" : "rounded-bl-md bg-white text-[#0B1020] shadow-sm")}>
      {!mine && <p className="mb-0.5 text-[11px] font-bold text-[#315BEA]">{m.who}</p>}{m.text}<p className={cn("mt-1 text-[10px]", mine ? "text-white/70" : "text-[#A5ACBD]")}>{m.time}</p>
    </div>
  )
}
