import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { BatteryFull, ChevronLeft, ChevronRight, Signal, Wifi, X } from "lucide-react"
import cn from "@/utils/cn"

/*
 * EXTRIA Carrier App: phone building blocks (375 × 812).
 * Clean white screens, soft rounded cards, blue #315BEA accents, round back buttons,
 * pill tabs, full-width rounded buttons and a sticky bottom bar, like the agreed reference.
 */

export const BLUE = "#315BEA"

/* ---------- small in-app toast ---------- */
let toastMsg: string | null = null
const toastSubs = new Set<() => void>()
export const toast = (m: string) => { toastMsg = m; toastSubs.forEach((f) => f()); window.setTimeout(() => { if (toastMsg === m) { toastMsg = null; toastSubs.forEach((f) => f()) } }, 2600) }
const useToastMsg = () => useSyncExternalStore((f) => { toastSubs.add(f); return () => { toastSubs.delete(f) } }, () => toastMsg)
export function ToastHost() {
  const m = useToastMsg()
  if (!m) return null
  return <div className="pointer-events-none absolute inset-x-4 top-14 z-[70] rounded-2xl bg-[#0B1020] px-4 py-3 text-[13px] font-medium text-white shadow-xl">{m}</div>
}

/* ---------- status bar ---------- */
export function StatusBar({ dark }: { dark?: boolean }) {
  const [t, setT] = useState("9:41")
  useEffect(() => { setT("9:41") }, [])
  return (
    <div className={cn("flex h-11 shrink-0 items-center justify-between px-7 text-[15px] font-semibold", dark ? "text-white" : "text-[#0B1020]")}>
      <span>{t}</span>
      <span className="flex items-center gap-1.5"><Signal size={15} strokeWidth={2.5} /><Wifi size={15} strokeWidth={2.5} /><BatteryFull size={20} strokeWidth={2} /></span>
    </div>
  )
}

export const HomeIndicator = ({ dark }: { dark?: boolean }) => (
  <div className="flex h-6 shrink-0 items-center justify-center"><span className={cn("h-[5px] w-[134px] rounded-full", dark ? "bg-white/70" : "bg-[#0B1020]")} /></div>
)

/* ---------- round icon button ---------- */
export function IconBtn({ children, onClick, label, dot, className }: { children: ReactNode; onClick?: () => void; label: string; dot?: boolean; className?: string }) {
  return (
    <button aria-label={label} onClick={onClick} className={cn("relative grid size-10 shrink-0 place-items-center rounded-full border border-[#E8EBF3] bg-white text-[#0B1020] active:scale-95", className)}>
      {children}
      {dot && <span className="absolute right-2 top-2 size-2 rounded-full bg-[#EF4444] ring-2 ring-white" />}
    </button>
  )
}

/* ---------- screen ---------- */
export function Screen({ title, back, right, children, bottom, tabs, canvas, noPad }: {
  title?: string; back?: string | true; right?: ReactNode; children: ReactNode; bottom?: ReactNode; tabs?: ReactNode; canvas?: boolean; noPad?: boolean
}) {
  const go = useNavigate()
  return (
    <div className={cn("flex h-full flex-col", canvas ? "bg-[#F6F7FB]" : "bg-white")}>
      <StatusBar />
      {(title || back || right) && (
        <div className="flex h-14 shrink-0 items-center gap-3 px-5">
          {back ? <IconBtn label="Go back" onClick={() => (back === true ? go(-1) : go(back))}><ChevronLeft size={20} /></IconBtn> : <span className="w-10" />}
          <h1 className="min-w-0 flex-1 truncate text-center text-[17px] font-bold text-[#0B1020]">{title}</h1>
          <div className="flex min-w-10 justify-end gap-2">{right}</div>
        </div>
      )}
      <div className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain", !noPad && "px-5 pb-6 pt-2")}>{children}</div>
      {bottom && <div className="shrink-0 border-t border-[#EEF0F6] bg-white px-5 pb-1 pt-3">{bottom}<HomeIndicator /></div>}
      {tabs}
      {!bottom && !tabs && <HomeIndicator />}
    </div>
  )
}

/* ---------- buttons ---------- */
export function Btn({ children, onClick, kind = "primary", disabled, className, icon, small }: {
  children: ReactNode; onClick?: () => void; kind?: "primary" | "outline" | "soft" | "danger" | "success" | "ghost"; disabled?: boolean; className?: string; icon?: ReactNode; small?: boolean
}) {
  const k = {
    primary: "bg-[#315BEA] text-white shadow-[0_8px_20px_-8px_rgba(49,91,234,0.7)]",
    outline: "border border-[#DDE2EE] bg-white text-[#0B1020]",
    soft: "bg-[#EEF2FF] text-[#315BEA]",
    danger: "bg-[#FDECEC] text-[#DC2626]",
    success: "bg-[#16A34A] text-white",
    ghost: "text-[#315BEA]",
  }[kind]
  return (
    <button disabled={disabled} onClick={onClick} className={cn("inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-40", small ? "h-9 px-4 text-[13px]" : "h-12 px-6 text-[15px]", k, className)}>
      {icon}{children}
    </button>
  )
}

/* ---------- surfaces ---------- */
export const Card = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  <div onClick={onClick} className={cn("rounded-[20px] border border-[#EEF0F6] bg-white p-4 shadow-[0_2px_10px_-4px_rgba(11,16,32,0.08)]", onClick && "cursor-pointer active:scale-[0.99]", className)}>{children}</div>
)

export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="mb-3 mt-6 flex items-center justify-between first:mt-0">
      <h2 className="text-[16px] font-bold text-[#0B1020]">{title}</h2>
      {action && <button onClick={onAction} className="text-[13px] font-semibold text-[#315BEA]">{action}</button>}
    </div>
  )
}

export function ListRow({ icon, title, sub, right, onClick, tone = "blue" }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; onClick?: () => void; tone?: "blue" | "red" | "amber" | "green" | "purple" | "grey" }) {
  const t = { blue: "bg-[#EEF2FF] text-[#315BEA]", red: "bg-[#FDECEC] text-[#DC2626]", amber: "bg-[#FFF6E5] text-[#D97706]", green: "bg-[#E9F8EF] text-[#16A34A]", purple: "bg-[#F3EEFF] text-[#7C3AED]", grey: "bg-[#F1F3F8] text-[#5B6478]" }[tone]
  const inner = (
    <>
      {icon && <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", t)}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-[#0B1020]">{title}</span>
        {sub && <span className="mt-0.5 block truncate text-[12px] text-[#7A8399]">{sub}</span>}
      </span>
      {right ?? (onClick && <ChevronRight size={18} className="shrink-0 text-[#B5BCCB]" />)}
    </>
  )
  // A row without its own action is a plain row, so buttons inside it (like Upload) still work.
  if (!onClick) return <div className="flex w-full items-center gap-3 py-3 text-left">{inner}</div>
  return <div role="button" tabIndex={0} onClick={onClick} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()} className="flex w-full cursor-pointer items-center gap-3 py-3 text-left">{inner}</div>
}

/* ---------- pills & tabs ---------- */
export function Pills<T extends string>({ options, value, onChange, counts }: { options: readonly T[]; value: T; onChange: (v: T) => void; counts?: Partial<Record<T, number>> }) {
  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold", value === o ? "bg-[#315BEA] text-white" : "border border-[#E3E7F0] bg-white text-[#5B6478]")}>
          {o}{counts?.[o] !== undefined && <span className={cn("rounded-full px-1.5 text-[11px]", value === o ? "bg-white/25" : "bg-[#F1F3F8]")}>{counts[o]}</span>}
        </button>
      ))}
    </div>
  )
}

export function UTabs<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex border-b border-[#EEF0F6]">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={cn("relative flex-1 pb-3 pt-1 text-[13px] font-semibold", value === o ? "text-[#315BEA]" : "text-[#7A8399]")}>
          {o}{value === o && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-[#315BEA]" />}
        </button>
      ))}
    </div>
  )
}

/* ---------- status chip ---------- */
const chip: Record<string, string> = {
  green: "bg-[#E9F8EF] text-[#15803D]", red: "bg-[#FDECEC] text-[#DC2626]", amber: "bg-[#FFF6E5] text-[#B45309]", blue: "bg-[#EEF2FF] text-[#315BEA]", grey: "bg-[#F1F3F8] text-[#5B6478]", purple: "bg-[#F3EEFF] text-[#7C3AED]",
}
const tone: Record<string, string> = {
  "On Time": "green", Delivered: "green", Paid: "green", "Paid Early": "green", Valid: "green", Active: "green", Available: "green", Branded: "purple", Adjusted: "green", Passed: "green", Completed: "green", "Being paid": "blue",
  "At Risk": "amber", "Expiring Soon": "amber", "Choose how to be paid": "amber", "Upload your invoice": "amber", "Wrap booked": "amber", Invited: "amber", "ID Check": "amber", Disputed: "amber", Checking: "blue", "Waiting for EXTRIA": "blue", Scheduled: "blue",
  Problem: "red", "On Hold": "red", Expired: "red", Declined: "red", Missed: "red", Deactivated: "grey", Maintenance: "grey", "Not available today": "grey", "Off today": "grey", "Delivery running": "grey",
  "Finding a carrier": "amber", "Carrier found": "blue", "On the way": "blue", Cancelled: "grey", "Waiting for you": "amber", "After delivery": "grey", "To pay": "blue", "Due soon": "amber", Overdue: "red", "Question for you": "amber", "Being checked": "blue", "Delivery created": "green", Duplicate: "grey", Answered: "blue", Open: "blue", Closed: "grey", Missing: "grey", Ready: "green", Signed: "green", Live: "blue", "Account owner": "purple", Booker: "blue", "Finance (invoices only)": "grey", Pickup: "blue", "Drop-off": "purple", Both: "grey", Verified: "green",
  Assigned: "blue", "Picked Up": "blue", "On the Road": "blue", "New offer": "amber", Applied: "blue", Approved: "green", "Photos sent": "blue", Owner: "purple", Dispatcher: "blue",
}
export const Chip = ({ value, className }: { value: string; className?: string }) => (
  <span className={cn("inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold", chip[tone[value] || "grey"], className)}>{value}</span>
)

/* ---------- form ---------- */
export const inputCls = "h-12 w-full rounded-2xl border border-[#E8EBF3] bg-[#F7F8FB] px-4 text-[14px] text-[#0B1020] outline-none placeholder:text-[#A5ACBD] focus:border-[#315BEA] focus:bg-white"
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-[#0B1020]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[12px] text-[#7A8399]">{hint}</span>}
    </label>
  )
}

/* ---------- bottom sheet (stays inside the phone) ---------- */
export function Sheet({ title, sub, onClose, children, footer }: { title: string; sub?: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-end bg-[#0B1020]/45" onClick={onClose}>
      <div className="max-h-[88%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-6 pt-3" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#E3E7F0]" />
        <div className="mb-4 flex items-start gap-3">
          <div className="flex-1"><h3 className="text-[18px] font-bold text-[#0B1020]">{title}</h3>{sub && <p className="mt-1 text-[13px] leading-relaxed text-[#7A8399]">{sub}</p>}</div>
          <button aria-label="Close" onClick={onClose} className="grid size-8 place-items-center rounded-full bg-[#F1F3F8] text-[#5B6478]"><X size={16} /></button>
        </div>
        {children}
        {footer && <div className="mt-5 flex gap-3">{footer}</div>}
      </div>
    </div>
  )
}

/* ---------- step dots for 3-step flows ---------- */
export function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <div className="mb-5">
      <div className="flex gap-1.5">{steps.map((s, i) => <span key={s} className={cn("h-1.5 flex-1 rounded-full", i + 1 < at ? "bg-[#16A34A]" : i + 1 === at ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} />)}</div>
      <p className="mt-2 text-[12px] font-semibold text-[#7A8399]">Step {at} of {steps.length} · <span className="text-[#0B1020]">{steps[at - 1]}</span></p>
    </div>
  )
}

/* ---------- simple bits ---------- */
export const Avatar = ({ name, size = 44, className }: { name: string; size?: number; className?: string }) => (
  <span style={{ width: size, height: size, fontSize: size * 0.36 }} className={cn("grid shrink-0 place-items-center rounded-full bg-[#EEF2FF] font-bold text-[#315BEA]", className)}>
    {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
  </span>
)
export const Kv = ({ items }: { items: [string, ReactNode][] }) => (
  <div className="divide-y divide-[#F1F3F8]">{items.map(([k, v]) => <div key={k} className="flex items-start justify-between gap-4 py-2.5 text-[13px]"><span className="shrink-0 text-[#7A8399]">{k}</span><span className="text-right font-semibold text-[#0B1020]">{v}</span></div>)}</div>
)
export const Progress = ({ value, color = BLUE }: { value: number; color?: string }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EEF0F6]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} /></div>
)
export const Note = ({ children, tone: t = "blue", icon }: { children: ReactNode; tone?: "blue" | "amber" | "red" | "green"; icon?: ReactNode }) => (
  <div className={cn("flex gap-3 rounded-2xl p-3.5 text-[13px] leading-relaxed", { blue: "bg-[#EEF2FF] text-[#1E3A8A]", amber: "bg-[#FFF6E5] text-[#7C4A03]", red: "bg-[#FDECEC] text-[#991B1B]", green: "bg-[#E9F8EF] text-[#14532D]" }[t])}>{icon && <span className="mt-0.5 shrink-0">{icon}</span>}<span>{children}</span></div>
)
export const Empty = ({ text }: { text: string }) => <p className="py-10 text-center text-[13px] text-[#7A8399]">{text}</p>
