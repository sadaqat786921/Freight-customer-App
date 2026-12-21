import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { Navigate, Outlet, useLocation, useNavigate } from "react-router"
import {
  AlertTriangle, Bell, Building2, ChevronDown, Clock, FileText, LayoutDashboard, LifeBuoy, LogOut, Mail, MapPin, MessageSquare, Mic, MicOff,
  Pause, Phone, PhoneCall, PhoneOff, Play, Plus, Search, Star, Truck, Users, Wallet, Warehouse,
} from "lucide-react"
import Text from "@/components/ui/Text"
import { notify as toast } from "@/components/ui/Toaster"
import Logo from "@/components/common/Logo"
import Button from "@/components/ui/Button"
import { Btn } from "@/phase2/ui"
import cn from "@/utils/cn"
import { customerStore, now, useCustomer, type Call, type CustomerState, type Delivery } from "@/phase2/external/customerStore"

export const BASE = "/portal/customer"
export const COMPANY = "Iberia Pharma Labs"
export const city = (s: string) => s.split(",")[0]

/* ============================== Calls: customers call EXTRIA only (never the carrier) ============================== */
type Live = { topic: string; ref: string; started: number }
let live: Live | null = null
const liveSubs = new Set<() => void>()
const setLive = (l: Live | null) => { live = l; liveSubs.forEach((f) => f()) }
const useLive = () => useSyncExternalStore((f) => { liveSubs.add(f); return () => { liveSubs.delete(f) } }, () => live)
/** Start a recorded call to the EXTRIA team. */
export const callExtria = (topic = "General question", ref = "") => setLive({ topic, ref, started: Date.now() })
export const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

function CallBar() {
  const c = useLive()
  const go = useNavigate()
  const [t, setT] = useState(Date.now())
  const [muted, setMuted] = useState(false)
  const [held, setHeld] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)
  useEffect(() => { if (!c) return; const i = setInterval(() => setT(Date.now()), 1000); return () => clearInterval(i) }, [c])
  if (!c && saved) {
    return (
      <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-2xl bg-[#0B1020] px-5 py-3 text-white shadow-xl">
        <Text className="text-sm">Call saved in Calls with recording, transcript and summary.</Text>
        <button className="text-sm font-bold text-shade-c7d7fd" onClick={() => { go(`${BASE}/calls/${saved}`); setSaved(null) }}>Open</button>
        <button className="text-sm text-shade-9ca3af" onClick={() => setSaved(null)}>Close</button>
      </div>
    )
  }
  if (!c) return null
  const secs = Math.floor((t - c.started) / 1000)
  const connected = secs >= 3
  const end = () => {
    const id = "c" + Date.now()
    const call: Call = {
      id, dir: connected ? "Outgoing" : "Missed", who: connected ? "Sofia Marin · EXTRIA Support" : "EXTRIA Support", topic: c.topic, ref: c.ref,
      length: connected ? mmss(Math.max(secs, 1)) : "0:00", when: `Today ${now()}`,
      summary: connected ? `You called EXTRIA about ${c.ref ? c.ref + ": " : ""}${c.topic.toLowerCase()}. The AI adds the full summary when the transcript is ready.` : "Nobody answered. EXTRIA will call you back.",
      lines: connected ? [["System", "This call is recorded."], ["Sofia", "Hello Laura, Sofia from EXTRIA. How can I help?"], ["You", c.topic + (c.ref ? ` (${c.ref})` : "")]] : [],
      actions: connected ? [] : ["Wait for EXTRIA to call back"],
    }
    customerStore.set((s) => ({ ...s, calls: [call, ...s.calls] }))
    setLive(null); setMuted(false); setHeld(false); setSaved(id)
  }
  return (
    <div className="fixed bottom-6 left-1/2 z-50 flex w-[620px] -translate-x-1/2 items-center gap-4 rounded-2xl bg-[#0B1020] px-5 py-3 text-white shadow-2xl">
      <div className="grid size-10 place-items-center rounded-full bg-brand"><Phone size={17} /></div>
      <div className="min-w-0 flex-1">
        <Text className="truncate text-sm font-bold">EXTRIA team · {c.topic}{c.ref ? ` · ${c.ref}` : ""}</Text>
        <Text className="text-xs text-shade-9ca3af">{connected ? (held ? "On hold" : `On call · ${mmss(secs)}`) : "Calling EXTRIA…"} · <span className="text-danger">● This call is recorded</span></Text>
      </div>
      <button aria-label={muted ? "Unmute" : "Mute"} onClick={() => setMuted(!muted)} className={muted ? "grid size-10 place-items-center rounded-full bg-white text-[#0B1020]" : "grid size-10 place-items-center rounded-full bg-white/10"}>{muted ? <MicOff size={17} /> : <Mic size={17} />}</button>
      <button aria-label={held ? "Resume" : "Hold"} disabled={!connected} onClick={() => setHeld(!held)} className={held ? "grid size-10 place-items-center rounded-full bg-white text-[#0B1020]" : "grid size-10 place-items-center rounded-full bg-white/10 disabled:opacity-40"}>{held ? <Play size={17} /> : <Pause size={17} />}</button>
      <button aria-label="End call" onClick={end} className="grid size-10 place-items-center rounded-full bg-danger"><PhoneOff size={17} /></button>
    </div>
  )
}

/* ============================== Sign-in look (same split screen as the admin) ============================== */
export function AuthShell({ side, wide, children }: { side?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <div className="flex h-full">
      <div className={cn("hidden shrink-0 flex-col justify-between p-10 lg:flex", "bg-sidebar!", "preserve-25")}>
        <div className="flex items-center gap-3"><Logo /><span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white/70">CUSTOMER</span></div>
        {side ?? (
          <div>
            <Text className={cn("text-white!", "preserve-39")}>Book, follow and pay for your deliveries.</Text>
            <Text className={cn("preserve-27")}>Tell us what to move. The AI checks your papers, EXTRIA finds the right carrier, and you follow every delivery live.</Text>
          </div>
        )}
        {side ? <span /> : (
          <div className="flex gap-8">
            {[["Live", "Tracking on every delivery"], ["Your terms", "Pay on delivery or later"], ["EU", "Spain and the EU"]].map(([n, l]) => (
              <div key={l}><Text className={cn("text-brand!", "preserve-40")}>{n}</Text><Text className={cn("preserve-41")}>{l}</Text></div>
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-1 justify-center overflow-auto bg-white! p-8">
        <div className={cn("my-auto", wide ? "w-full max-w-[560px]" : "preserve-29")}>
          <div className="mb-8 lg:hidden"><Logo dark /></div>
          {children}
        </div>
      </div>
    </div>
  )
}
export const AuthTitle = ({ title, sub }: { title: string; sub: string }) => (
  <><Text className={cn("text-heading!", "preserve-30")}>{title}</Text><Text className={cn("text-muted!", "preserve-31")}>{sub}</Text></>
)

/* ============================== Status helpers ============================== */
export const trackOf = (d: Delivery) => (d.problem ? "problem" : d.risk ? "delay" : d.status === "Delivered" ? "done" : d.status === "On the way" || d.status === "Picked Up" ? "ok" : "waiting") as "problem" | "delay" | "done" | "waiting" | "ok"
export const statusOf = (d: Delivery) => (d.problem ? "Problem" : d.risk && d.status !== "Delivered" ? "At Risk" : d.status === "Draft" ? "Waiting for you" : d.status)
export const running = (s: CustomerState) => s.deliveries.filter((d) => ["Finding a carrier", "Carrier found", "Picked Up", "On the way"].includes(d.status))

export function Stars({ n, size = 16 }: { n: number; size?: number }) {
  return <span className="inline-flex gap-0.5">{Array.from({ length: 5 }, (_, i) => <Star key={i} size={size} className={i < n ? "fill-warning text-warning" : "text-neutral-bg"} />)}</span>
}

/* ============================== Alerts (built from the data) ============================== */
export type Alert = { id: string; kind: "Deliveries" | "Documents" | "Invoices" | "Emails" | "Ratings"; level: "danger" | "warning" | "info"; title: string; text: string; action: string; link: string }
export function customerAlerts(s: CustomerState): Alert[] {
  const out: Alert[] = []
  const finance = s.me === "Owner"
  s.deliveries.forEach((d) => {
    if (d.status === "Draft") out.push({ id: "dr-" + d.id, kind: "Documents", level: "warning", title: `${d.ref} is waiting for your documents`, text: d.docs.filter((x) => x.status !== "Passed").map((x) => `${x.name}: ${x.note || "missing"}`).join(" · "), action: "Finish Booking", link: `${BASE}/book?draft=${d.id}` })
    if (["Delivered", "Draft", "Cancelled"].includes(d.status)) return
    if (d.problem) out.push({ id: "p-" + d.id, kind: "Deliveries", level: "danger", title: `Problem on ${d.ref}`, text: `${d.problem}. EXTRIA is handling it and will keep you informed.`, action: "Open Delivery", link: `${BASE}/deliveries/${d.id}` })
    else if (d.risk) out.push({ id: "r-" + d.id, kind: "Deliveries", level: "warning", title: `${d.ref} may arrive late`, text: `${d.risk}. New arrival ${d.eta}.`, action: "Open Delivery", link: `${BASE}/deliveries/${d.id}` })
    if (d.status === "Finding a carrier") out.push({ id: "f-" + d.id, kind: "Deliveries", level: "info", title: `EXTRIA is finding a carrier for ${d.ref}`, text: `Pickup ${d.pickup}. We tell you when a carrier accepts.`, action: "Open", link: `${BASE}/deliveries/${d.id}` })
  })
  s.deliveries.filter((d) => d.status === "Delivered" && !d.rating).forEach((d) => out.push({ id: "rt-" + d.id, kind: "Ratings", level: "info", title: `How did ${d.carrier} do on ${d.ref}?`, text: "Rate the carrier company. It helps us pick the best carriers for you.", action: "Rate", link: `${BASE}/deliveries/${d.id}?rate=1` }))
  s.emails.filter((e) => e.status === "Question for you").forEach((e) => out.push({ id: "em-" + e.id, kind: "Emails", level: "warning", title: "EXTRIA has a question about your email", text: `“${e.subject}”: ${e.question}`, action: "Answer", link: `${BASE}/emails/${e.id}` }))
  if (finance) s.invoices.forEach((i) => {
    if (i.status === "Overdue") out.push({ id: "io-" + i.id, kind: "Invoices", level: "danger", title: `Invoice ${i.no} is overdue`, text: `Was due ${i.due}`, action: "Pay Now", link: `${BASE}/invoices/${i.id}` })
    if (i.status === "Disputed") out.push({ id: "id-" + i.id, kind: "Invoices", level: "info", title: `EXTRIA is checking your question on ${i.no}`, text: i.dispute || "", action: "Open", link: `${BASE}/invoices/${i.id}` })
  })
  if (finance) s.docs.filter((d) => d.status === "Expiring Soon").forEach((d) => out.push({ id: "doc-" + d.name, kind: "Documents", level: "warning", title: `${d.name}: ${d.expiry.toLowerCase()}`, text: "Upload the new one so your pharma deliveries are not stopped.", action: "Upload", link: `${BASE}/account` }))
  return out
}
const alertStyle = { danger: ["bg-danger-bg", "text-danger", AlertTriangle], warning: ["bg-warning-bg", "text-shade-d97706", Clock], info: ["bg-brand-light", "text-brand", Bell] } as const
export function AlertRow({ a }: { a: Alert }) {
  const go = useNavigate()
  const [bg, fg, Icon] = alertStyle[a.level]
  return (
    <div className="flex items-center gap-4 border-b border-neutral-bg px-1 py-3.5 last:border-0">
      <div className={cn("grid size-10 shrink-0 place-items-center rounded-xl", bg, fg)}><Icon size={18} /></div>
      <div className="min-w-0 flex-1"><Text className="text-sm font-bold text-heading">{a.title}</Text><Text className="truncate text-xs text-muted">{a.text}</Text></div>
      <span className="hidden rounded-full bg-neutral-bg px-2.5 py-0.5 text-xs font-semibold text-body xl:inline">{a.kind}</span>
      <Btn kind={a.level === "danger" ? "primary" : "soft"} onClick={() => go(a.link)}>{a.action}</Btn>
    </div>
  )
}

/* ============================== Layout (same sidebar and top bar as the EXTRIA admin) ============================== */
type NavItem = { to: string; text: string; icon: typeof Truck; finance?: boolean; owner?: boolean }
export const NAV: { label: string; items: NavItem[] }[] = [
  { label: "Main", items: [
    { to: "", text: "Home", icon: LayoutDashboard },
    { to: "/book", text: "New Delivery", icon: Plus },
    { to: "/deliveries", text: "My Deliveries", icon: Truck },
    { to: "/tracking", text: "Live Tracking", icon: MapPin },
    { to: "/rooms", text: "Transport Room", icon: MessageSquare },
    { to: "/emails", text: "Email Requests", icon: Mail },
    { to: "/alerts", text: "Alerts", icon: Bell },
    { to: "/calls", text: "Calls", icon: PhoneCall },
  ] },
  { label: "Money", items: [
    { to: "/invoices", text: "Invoices & Payments", icon: Wallet, finance: true },
  ] },
  { label: "Company", items: [
    { to: "/sites", text: "Addresses & Sites", icon: Warehouse },
    { to: "/team", text: "Team", icon: Users },
    { to: "/account", text: "Account & Documents", icon: Building2 },
    { to: "/support", text: "Help & Support", icon: LifeBuoy },
  ] },
]
const sectionOf = (path: string) => {
  const seg = path.replace(BASE, "").split("/")[1] || ""
  return NAV.flatMap((g) => g.items).find((i) => i.to === (seg ? "/" + seg : "")) || NAV[0].items[0]
}

export function PortalPage({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  const loc = useLocation()
  const isDetail = loc.pathname.replace(BASE, "").split("/").filter(Boolean).length > 1
  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <div>
          {isDetail ? <Text as="h2" className="text-xl font-bold text-heading">{title}</Text> : <Text as="h2" className="sr-only">{title}</Text>}
          {sub && <Text className={cn("text-sm text-muted", isDetail && "mt-0.5")}>{sub}</Text>}
        </div>
        {right && <div className="flex items-center gap-2">{right}</div>}
      </div>
      {children}
    </div>
  )
}

export function CustomerLayout() {
  const go = useNavigate()
  const loc = useLocation()
  const s = useCustomer()
  const [bell, setBell] = useState(false)
  const [menu, setMenu] = useState(false)
  const unread = s.notifs.filter((n) => !n.read).length
  const current = sectionOf(loc.pathname)
  const owner = s.me === "Owner"
  const badges: Record<string, number> = {
    "/deliveries": s.deliveries.filter((d) => d.status === "Draft").length,
    "/rooms": s.deliveries.reduce((n, d) => n + (d.unread || 0), 0),
    "/emails": s.emails.filter((e) => e.status === "Question for you").length,
    "/alerts": customerAlerts(s).length,
    "/invoices": s.invoices.filter((i) => i.status === "Overdue").length,
    "/calls": s.calls.filter((c) => c.dir === "Missed").length,
  }
  const close = () => { setBell(false); setMenu(false) }
  const me = owner ? ["LM", "Laura Méndez", "Account owner"] : ["JP", "Jordi Puig", "Booker"]
  return (
    <div className="extria-shell">
      <aside className="extria-sidebar">
        <div className="extria-logo-block"><Logo /></div>
        <div className="extria-nav-section extria-nav-scroll">
          {NAV.map((g) => ({ ...g, items: g.items.filter((i) => owner || !i.finance) })).filter((g) => g.items.length).map((g) => (
            <div key={g.label} className="extria-nav-group">
              <Text className="extria-nav-label">{g.label}</Text>
              <nav className="extria-nav">
                {g.items.map(({ to, text, icon: Icon }) => {
                  const active = current.to === to
                  const count = badges[to] || 0
                  return (
                    <Button key={to} onClick={() => { close(); go(`${BASE}${to}`) }} className={active ? "extria-nav-item extria-nav-item--active" : "extria-nav-item"}>
                      <Icon size={17} />{text}
                      {count > 0 && <span className={active ? "extria-badge extria-badge--active" : ["/calls", "/alerts", "/invoices"].includes(to) ? "extria-badge extria-badge--alert" : "extria-badge"}>{count}</span>}
                    </Button>
                  )
                })}
              </nav>
            </div>
          ))}
        </div>
        <div className="extria-profile-area">
          <div className="extria-profile-divider" />
          <Button className={menu ? "extria-profile-btn extria-profile-btn--open" : "extria-profile-btn"} onClick={() => { setMenu(!menu); setBell(false) }}>
            <div className="extria-avatar">{me[0]}</div>
            <div className="extria-profile-text"><Text className="extria-profile-name">{me[1]}</Text><Text className="extria-profile-role">{me[2]} · {COMPANY}</Text></div>
            <ChevronDown size={14} className={`shrink-0 text-white/40 transition-transform ${menu ? "rotate-180" : ""}`} />
          </Button>
          {menu && (
            <div className="extria-account-menu">
              <Button className="extria-account-item" onClick={() => { close(); go(`${BASE}/account`) }}><Building2 size={15} /> Account & Documents</Button>
              <Button className="extria-account-item" onClick={() => { close(); go(`${BASE}/support`) }}><LifeBuoy size={15} /> Help & Support</Button>
              <div className="extria-menu-divider" />
              <Button className="extria-account-item extria-account-item--danger" onClick={() => { close(); go(`${BASE}/login`) }}><LogOut size={15} /> Log out</Button>
            </div>
          )}
        </div>
      </aside>
      <div className="extria-main">
        <header className="extria-topbar">
          <div className="extria-topbar-title"><Text as="h1" className="extria-page-title">{current.text}</Text></div>
          <div className="preserve-265" />
          <div className="extria-search-wrap">
            <Search size={14} className="extria-search-icon" />
            <input type="text" placeholder="Find a delivery or section..." aria-label="Find a delivery or section" className="extria-search-input"
              onKeyDown={(e) => {
                if (e.key !== "Enter") return
                const q = e.currentTarget.value.trim().toLowerCase()
                const d = s.deliveries.find((x) => x.ref.toLowerCase().includes(q) || x.to.toLowerCase().includes(q))
                const hit = NAV.flatMap((g) => g.items).find((i) => i.text.toLowerCase().includes(q))
                if (q && d) { go(`${BASE}/deliveries/${d.id}`); e.currentTarget.value = "" } else if (q && hit) { go(`${BASE}${hit.to}`); e.currentTarget.value = "" } else toast("Nothing matches that. Try a reference like EX-24081.")
              }} />
          </div>
          <div className="relative">
            <Button className="extria-bell-btn" aria-label="Notifications" onClick={() => { setBell(!bell); setMenu(false) }}><Bell size={18} />{unread > 0 && <span className="extria-bell-dot" />}</Button>
            {bell && (
              <div className="absolute right-0 top-11 z-40 w-96 rounded-2xl border border-border bg-white p-2 shadow-xl">
                <div className="flex items-center justify-between px-3 py-2">
                  <Text className="font-bold text-heading">Notifications</Text>
                  <button className="text-xs font-semibold text-brand" onClick={() => customerStore.set((x) => ({ ...x, notifs: x.notifs.map((n) => ({ ...n, read: true })) }))}>Mark all as read</button>
                </div>
                {s.notifs.map((n) => (
                  <button key={n.id} onClick={() => { customerStore.set((x) => ({ ...x, notifs: x.notifs.map((m) => (m.id === n.id ? { ...m, read: true } : m)) })); setBell(false); go(n.link) }}
                    className={cn("flex w-full gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-surface", !n.read && "bg-shade-f8faff")}>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-brand")} />
                    <span className="flex-1"><Text className="text-sm text-heading">{n.text}</Text><Text className="text-xs text-muted">{n.when}</Text></span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button className="extria-topbar-avatar" onClick={() => { setMenu(!menu); setBell(false) }}>{me[0]}</Button>
          <div className="preserve-266 flex gap-2">
            <Button onClick={() => go(`${BASE}/book`)} className="flex items-center gap-1.5 rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-bold text-heading hover:bg-surface"><Plus size={15} /> New Delivery</Button>
            <Button onClick={() => callExtria()} className={cn("flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white transition-all hover:bg-brand-hover", "preserve-264")}><Phone size={15} /> Call EXTRIA</Button>
          </div>
        </header>
        <main className="extria-content bg-canvas" onClick={() => { if (bell || menu) close() }}>
          {!owner && current.finance ? <Navigate to={BASE} replace /> : <Outlet />}
          <CallBar />
        </main>
      </div>
    </div>
  )
}
