import { useEffect, useState, useSyncExternalStore } from "react"
import { Navigate, Outlet, useLocation, useNavigate } from "react-router"
import { Home, Menu, MessageCircle, Mic, MicOff, Pause, Phone, PhoneOff, Play, Plus, Truck } from "lucide-react"
import { HomeIndicator, StatusBar, ToastHost, toast } from "@/mobile/kit"
import { customerStore, now, useCustomer, type Call, type CustomerState } from "@/phase2/external/customerStore"
import { customerAlerts, type Alert } from "@/phase2/external/customerKit"
import cn from "@/utils/cn"

export { city, running, statusOf, trackOf } from "@/phase2/external/customerKit"
export const meName = (s: CustomerState) => (s.me === "Owner" ? "Laura Méndez" : "Jordi Puig")
/** Alerts from the shared rules, with app links (same paths without the web prefix). */
export const appAlerts = (s: CustomerState): Alert[] => customerAlerts(s).map((a) => ({ ...a, link: a.link.replace("/portal/customer", "") || "/home" }))
export const appLink = (l: string) => l.replace("/portal/customer", "") || "/home"

/* ============================== Phone frame ============================== */
export function Frame() {
  const [small, setSmall] = useState(() => typeof window !== "undefined" && window.innerWidth < 480)
  useEffect(() => { const f = () => setSmall(window.innerWidth < 480); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f) }, [])
  const phone = (
    <div className={cn("relative overflow-hidden bg-white", small ? "h-[100dvh] w-full" : "h-[812px] w-[375px] rounded-[44px] shadow-[0_40px_80px_-30px_rgba(11,16,32,0.45),0_0_0_10px_#0B1020]")}>
      <Outlet />
      <CallScreen />
      <ToastHost />
    </div>
  )
  if (small) return phone
  return <div className="flex min-h-screen items-center justify-center bg-[#E9ECF5] py-10">{phone}</div>
}

/** Invoices are for the account owner (and finance); a booker is sent home. */
export function OwnerOnly({ children }: { children: React.ReactNode }) {
  const s = useCustomer()
  return s.me === "Owner" ? <>{children}</> : <Navigate to="/home" replace />
}

/* ============================== Calls: customers call EXTRIA only ============================== */
type Live = { topic: string; ref: string; started: number; muted: boolean; held: boolean }
let live: Live | null = null
const subs = new Set<() => void>()
const setLive = (l: Live | null) => { live = l; subs.forEach((f) => f()) }
const useLive = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => live)
export const callExtria = (topic = "General question", ref = "") => setLive({ topic, ref, started: Date.now(), muted: false, held: false })
export const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.max(0, n) % 60).padStart(2, "0")}`

function CallScreen() {
  const c = useLive()
  const go = useNavigate()
  const [, tick] = useState(0)
  useEffect(() => { if (!c) return; const i = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(i) }, [c])
  if (!c) return null
  const secs = Math.floor((Date.now() - c.started) / 1000)
  const on = secs >= 3
  const end = () => {
    const id = "c" + Date.now()
    const call: Call = {
      id, dir: on ? "Outgoing" : "Missed", who: on ? "Sofia Marin · EXTRIA Support" : "EXTRIA Support", topic: c.topic, ref: c.ref, length: on ? mmss(Math.max(secs, 1)) : "0:00", when: `Today ${now()}`,
      summary: on ? `You called EXTRIA${c.ref ? ` about ${c.ref}` : ""}: ${c.topic.toLowerCase()}. The AI adds the full summary when the transcript is ready.` : "Nobody answered. EXTRIA will call you back.",
      lines: on ? [["System", "This call is recorded."], ["Sofia", `Hello ${meName(customerStore.get()).split(" ")[0]}, Sofia from EXTRIA. How can I help?`], ["You", c.topic + (c.ref ? ` (${c.ref})` : "")]] : [],
      actions: on ? [] : ["Wait for EXTRIA to call back"],
    }
    customerStore.set((x) => ({ ...x, calls: [call, ...x.calls] }))
    setLive(null)
    go(`/calls/${id}`)
  }
  return (
    <div className="absolute inset-0 z-[60] flex flex-col bg-gradient-to-b from-[#1B2A6B] to-[#0B1020] text-white">
      <StatusBar dark />
      <div className="flex flex-1 flex-col items-center px-8 pt-16 text-center">
        <span className="relative grid size-24 place-items-center rounded-full bg-[#315BEA] text-3xl font-extrabold">{!on && <span className="absolute inset-0 animate-ping rounded-full bg-[#315BEA]/40" />}<span className="relative">EX</span></span>
        <p className="mt-6 text-[24px] font-bold">EXTRIA team</p>
        <p className="mt-1 text-[14px] text-white/60">Support & operations{c.ref ? ` · ${c.ref}` : ""}</p>
        <p className="mt-4 text-[15px] font-semibold">{on ? (c.held ? "On hold" : mmss(secs)) : "Calling…"}</p>
        <p className="mt-6 rounded-full bg-white/10 px-4 py-1.5 text-[12px] text-white/80"><span className="text-[#F87171]">●</span> This call is recorded</p>
        <p className="mt-3 text-[12px] text-white/50">{c.topic}</p>
      </div>
      <div className="flex items-center justify-center gap-6 pb-10">
        <button aria-label={c.muted ? "Unmute" : "Mute"} onClick={() => setLive({ ...c, muted: !c.muted })} className={cn("grid size-16 place-items-center rounded-full", c.muted ? "bg-white text-[#0B1020]" : "bg-white/10")}>{c.muted ? <MicOff size={24} /> : <Mic size={24} />}</button>
        <button aria-label="End call" onClick={end} className="grid size-20 place-items-center rounded-full bg-[#EF4444] shadow-lg"><PhoneOff size={30} /></button>
        <button aria-label={c.held ? "Resume" : "Hold"} disabled={!on} onClick={() => setLive({ ...c, held: !c.held })} className={cn("grid size-16 place-items-center rounded-full disabled:opacity-40", c.held ? "bg-white text-[#0B1020]" : "bg-white/10")}>{c.held ? <Play size={24} /> : <Pause size={24} />}</button>
      </div>
      <HomeIndicator dark />
    </div>
  )
}

/* ============================== Tab bar: Home · Deliveries · New (centre) · Room · More ============================== */
export function TabBar() {
  const go = useNavigate()
  const loc = useLocation()
  const s = useCustomer()
  const on = (...to: string[]) => to.some((t) => loc.pathname === t || loc.pathname.startsWith(t + "/"))
  const Tab = ({ to, also = [], label, icon: Icon, badge = 0 }: { to: string; also?: string[]; label: string; icon: typeof Home; badge?: number }) => (
    <button onClick={() => go(to)} className={cn("relative flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-semibold", on(to, ...also) ? "text-[#315BEA]" : "text-[#9AA2B5]")}>
      <span className={cn("grid h-8 w-12 place-items-center rounded-full", on(to, ...also) && "bg-[#EEF2FF]")}><Icon size={20} strokeWidth={on(to, ...also) ? 2.4 : 2} /></span>
      {label}
      {badge > 0 && <span className="absolute right-[calc(50%-22px)] top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white ring-2 ring-white">{badge}</span>}
    </button>
  )
  return (
    <div className="relative shrink-0 border-t border-[#EEF0F6] bg-white">
      <div className="flex px-2 pt-2">
        <Tab to="/home" label="Home" icon={Home} />
        <Tab to="/deliveries" also={["/tracking"]} label="Deliveries" icon={Truck} badge={s.deliveries.filter((d) => d.status === "Draft").length} />
        <div className="flex flex-1 flex-col items-center">
          <button aria-label="New Delivery" onClick={() => go("/book")} className="-mt-7 grid size-[60px] place-items-center rounded-full bg-[#315BEA] text-white shadow-[0_10px_24px_-8px_rgba(49,91,234,0.8)] ring-4 ring-white"><Plus size={28} /></button>
          <span className={cn("mt-1 text-[11px] font-semibold", on("/book") ? "text-[#315BEA]" : "text-[#9AA2B5]")}>Book</span>
        </div>
        <Tab to="/rooms" label="Room" icon={MessageCircle} badge={s.deliveries.reduce((n, d) => n + (d.unread || 0), 0)} />
        <Tab to="/more" also={["/alerts", "/calls", "/invoices", "/emails", "/sites", "/team", "/account", "/support"]} label="More" icon={Menu} badge={appAlerts(s).filter((a) => a.level === "danger").length} />
      </div>
      <HomeIndicator />
    </div>
  )
}

export const CallBtn = ({ topic, ref: r, label = "Call EXTRIA", className }: { topic?: string; ref?: string; label?: string; className?: string }) => (
  <button aria-label={label} onClick={() => callExtria(topic, r)} className={cn("grid size-10 place-items-center rounded-full border border-[#E8EBF3] bg-white text-[#0B1020]", className)}><Phone size={17} /></button>
)
export const done = (m: string) => toast(m)
