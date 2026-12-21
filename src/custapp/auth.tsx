import { useEffect, useRef, useState, type ReactNode } from "react"
import { useNavigate } from "react-router"
import { ArrowLeft, ArrowRight, Box, Camera, Check, CheckCircle2, Eye, EyeOff, FileText, Mail, MapPin, Wallet } from "lucide-react"
import Logo from "@/components/common/Logo"
import { Btn, Field, HomeIndicator, Note, StatusBar, inputCls } from "@/mobile/kit"
import { customerStore } from "@/phase2/external/customerStore"
import cn from "@/utils/cn"

const CODE = "482193"

export function Splash() {
  const go = useNavigate()
  useEffect(() => { const t = window.setTimeout(() => go("/welcome", { replace: true }), 1600); return () => window.clearTimeout(t) }, [go])
  return (
    <div onClick={() => go("/welcome")} className="flex h-full flex-col bg-[#315BEA] text-white">
      <StatusBar dark />
      <div className="flex flex-1 flex-col items-center justify-center">
        <span className="grid size-20 place-items-center rounded-[26px] bg-white/15 ring-1 ring-white/25"><Box size={38} /></span>
        <div className="mt-5"><Logo /></div>
        <span className="mt-4 text-[13px] font-medium text-white/70">Customer App</span>
      </div>
      <HomeIndicator dark />
    </div>
  )
}

const SLIDES = [
  { icon: Box, title: ["Book a delivery ", "in minutes"], text: "Say what to move and where. The AI finds the goods type and checks your papers." },
  { icon: MapPin, title: ["Follow it ", "live"], text: "See the van on the map, the arrival time and every update in the Transport Room." },
  { icon: Wallet, title: ["Pay ", "when it suits you"], text: "On delivery, in 30 or 60 days, or on a date you choose." },
]
export function Onboarding() {
  const go = useNavigate()
  const [i, setI] = useState(0)
  const s = SLIDES[i]
  return (
    <div className="flex h-full flex-col bg-white">
      <StatusBar />
      <div className="flex h-12 items-center justify-end px-6"><button onClick={() => go("/login")} className="text-[14px] font-semibold text-[#315BEA]">Skip</button></div>
      <div className="mx-5 grid h-[330px] place-items-center rounded-[32px] bg-gradient-to-b from-[#EEF2FF] to-white">
        <span className="relative grid size-40 place-items-center rounded-full bg-white shadow-[0_20px_40px_-20px_rgba(49,91,234,0.5)]"><span className="absolute inset-4 rounded-full bg-[#EEF2FF]" /><s.icon size={64} className="relative text-[#315BEA]" /></span>
      </div>
      <div className="flex-1 px-8 pt-10 text-center">
        <h1 className="text-[28px] font-extrabold leading-tight text-[#0B1020]">{s.title[0]}<span className="text-[#315BEA]">{s.title[1]}</span></h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#7A8399]">{s.text}</p>
      </div>
      <div className="flex items-center justify-between px-6 pb-4">
        {i > 0 ? <button aria-label="Previous" onClick={() => setI(i - 1)} className="grid size-14 place-items-center rounded-full border border-[#E3E7F0]"><ArrowLeft size={20} /></button> : <span className="size-14" />}
        <div className="flex gap-1.5">{SLIDES.map((_, k) => <span key={k} className={cn("h-2 rounded-full", k === i ? "w-6 bg-[#315BEA]" : "w-2 bg-[#D5DCEF]")} />)}</div>
        <button aria-label="Next" onClick={() => (i < 2 ? setI(i + 1) : go("/login"))} className="grid size-14 place-items-center rounded-full bg-[#315BEA] text-white shadow-lg"><ArrowRight size={20} /></button>
      </div>
      <HomeIndicator />
    </div>
  )
}

export function CodeBoxes({ onDone, to }: { onDone: () => void; to: string }) {
  const [v, setV] = useState("")
  const [err, setErr] = useState("")
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => { ref.current?.focus() }, [])
  return (
    <div>
      <p className="mb-4 text-[13px] text-[#7A8399]">We sent a 6-digit code to {to}. Sample code: <b className="text-[#0B1020]">{CODE}</b></p>
      <label className="relative block">
        <input ref={ref} aria-label="Security code" inputMode="numeric" maxLength={6} value={v}
          onChange={(e) => { const x = e.target.value.replace(/\D/g, "").slice(0, 6); setV(x); setErr(""); if (x.length === 6) { if (x === CODE) onDone(); else setErr("That code is not right. Please try again.") } }}
          className="absolute inset-0 opacity-0" />
        <div className="flex justify-between gap-2">{Array.from({ length: 6 }, (_, k) => <span key={k} className={cn("grid h-14 flex-1 place-items-center rounded-2xl border text-[22px] font-bold", v.length === k ? "border-[#315BEA] bg-white" : "border-[#E8EBF3] bg-[#F7F8FB]", err && "border-[#EF4444]")}>{v[k] || ""}</span>)}</div>
      </label>
      {err && <p className="mt-3 text-[13px] font-semibold text-[#DC2626]">{err}</p>}
      <button onClick={() => { setV(""); setErr("") }} className="mt-4 text-[13px] font-semibold text-[#315BEA]">Send the code again</button>
    </div>
  )
}

function AuthPage({ title, sub, children, back, bottom }: { title: string; sub: string; children: ReactNode; back?: () => void; bottom?: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-white">
      <StatusBar />
      <div className="h-12 px-5">{back && <button aria-label="Go back" onClick={back} className="grid size-10 place-items-center rounded-full border border-[#E8EBF3]"><ArrowLeft size={18} /></button>}</div>
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="mb-7 mt-2 text-center"><h1 className="text-[26px] font-extrabold text-[#0B1020]">{title}</h1><p className="mx-auto mt-2 max-w-[290px] text-[14px] leading-relaxed text-[#7A8399]">{sub}</p></div>
        {children}
      </div>
      {bottom && <div className="px-6 pb-2">{bottom}</div>}
      <HomeIndicator />
    </div>
  )
}

export function SignIn() {
  const go = useNavigate()
  const [email, setEmail] = useState("l.mendez@iberiapharma.es")
  const [pw, setPw] = useState("")
  const [show, setShow] = useState(false)
  const [err, setErr] = useState("")
  const [code, setCode] = useState(false)
  if (code) return <AuthPage title="Check your phone" sub="For your safety we send a code each time you sign in." back={() => setCode(false)}><CodeBoxes to="the phone ending in 421" onDone={() => { customerStore.set((x) => ({ ...x, me: email.trim().toLowerCase().startsWith("j.puig") ? "Booker" : "Owner" })); go("/home", { replace: true }) }} /></AuthPage>
  return (
    <AuthPage title="Welcome back" sub="Sign in to your EXTRIA customer account." back={() => go("/welcome")}
      bottom={<><Btn className="w-full" onClick={() => (!email.includes("@") ? setErr("Please enter your email.") : pw.length < 1 ? setErr("Please enter your password.") : setCode(true))}>Sign In</Btn><p className="mt-4 text-center text-[13px] text-[#7A8399]">First time here? <button onClick={() => go("/signup")} className="font-semibold text-[#315BEA]">Open your invitation</button></p></>}>
      <div className="flex flex-col gap-4">
        <Field label="Email"><input className={inputCls} type="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr("") }} /></Field>
        <Field label="Password">
          <span className="relative block"><input className={inputCls + " pr-12"} type={show ? "text" : "password"} value={pw} onChange={(e) => { setPw(e.target.value); setErr("") }} placeholder="Your password" />
            <button aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-3 text-[#7A8399]">{show ? <EyeOff size={20} /> : <Eye size={20} />}</button></span>
        </Field>
        {err && <p className="-mt-2 text-[13px] font-semibold text-[#DC2626]">{err}</p>}
        <button onClick={() => go("/forgot")} className="self-end text-[13px] font-semibold text-[#315BEA]">Forgot password?</button>
        <p className="text-center text-[11px] text-[#A5ACBD]">Account owner: l.mendez@iberiapharma.es · Booker: j.puig@iberiapharma.es</p>
      </div>
    </AuthPage>
  )
}

export function Forgot() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [pw, setPw] = useState("")
  if (step === 2) return <AuthPage title="Password changed" sub="You can sign in with your new password." bottom={<Btn className="w-full" onClick={() => go("/login")}>Back to Sign In</Btn>}><div className="grid place-items-center pt-6"><span className="grid size-24 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={44} /></span></div></AuthPage>
  if (step === 1) return <AuthPage title="New password" sub="At least 8 characters." back={() => setStep(0)} bottom={<Btn className="w-full" disabled={pw.length < 8} onClick={() => setStep(2)}>Save New Password</Btn>}><Field label="New password"><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field></AuthPage>
  return <AuthPage title="Reset password" sub="We send a code to your email to check it’s you." back={() => go("/login")}><CodeBoxes to="l.mendez@iberiapharma.es" onDone={() => setStep(1)} /></AuthPage>
}

/** From the invitation email: password, company, papers, ID and selfie, billing, then EXTRIA checks. */
const SETUP = ["Password", "Company details", "Company papers", "ID and selfie", "Billing"]
export function SignUp() {
  const go = useNavigate()
  const [step, setStep] = useState(0)
  const [pw, setPw] = useState("")
  const [code, setCode] = useState(false)
  const [papers, setPapers] = useState<string[]>([])
  const [idp, setIdp] = useState<string[]>([])
  const [terms, setTerms] = useState("30 days")
  useEffect(() => { if (step === 6) { const t = window.setTimeout(() => setStep(7), 2000); return () => window.clearTimeout(t) } }, [step])
  const head = step >= 1 && step <= 5 && (
    <div className="mb-6"><div className="flex gap-1.5">{SETUP.map((_, k) => <span key={k} className={cn("h-1.5 flex-1 rounded-full", k + 1 < step ? "bg-[#16A34A]" : k + 1 === step ? "bg-[#315BEA]" : "bg-[#E8EBF3]")} />)}</div><p className="mt-2 text-[12px] font-semibold text-[#7A8399]">Step {step} of 5 · <span className="text-[#0B1020]">{SETUP[step - 1]}</span></p></div>
  )
  const tile = (label: string, list: string[], set: (x: string[]) => void, icon: ReactNode) => {
    const done = list.includes(label)
    return (
      <button key={label} onClick={() => set(done ? list : [...list, label])} className={cn("flex flex-col items-center justify-center gap-2 rounded-[20px] border-2 border-dashed p-5", done ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#E3E7F0]")}>
        <span className={cn("grid size-12 place-items-center rounded-2xl", done ? "bg-[#D1FAE5] text-[#16A34A]" : "bg-[#EEF2FF] text-[#315BEA]")}>{done ? <Check size={22} /> : icon}</span>
        <span className="text-center text-[13px] font-semibold text-[#0B1020]">{label}</span><span className="text-[11px] text-[#7A8399]">{done ? "Done" : "Tap to add"}</span>
      </button>
    )
  }
  if (step === 0) return (
    <AuthPage title="You’re invited" sub="Albert Flores from EXTRIA invited Iberia Pharma Labs S.L. to book deliveries in the app." back={() => go("/login")} bottom={<Btn className="w-full" onClick={() => setStep(1)}>Start</Btn>}>
      <div className="rounded-[24px] bg-[#F3F6FF] p-5">
        {([[FileText, "Company papers", "Registration and tax ID"], [Camera, "Your ID card", "And a selfie"], [Mail, "Billing email", "Where invoices go"], [Wallet, "Payment terms", "On delivery, 30 or 60 days"]] as const).map(([Icon, t, d]) => <div key={t} className="flex items-center gap-3 py-2.5"><span className="grid size-11 place-items-center rounded-2xl bg-white text-[#315BEA]"><Icon size={20} /></span><div><p className="text-[14px] font-semibold text-[#0B1020]">{t}</p><p className="text-[12px] text-[#7A8399]">{d}</p></div></div>)}
      </div>
      <p className="mt-4 text-center text-[12px] text-[#7A8399]">Your details from the call are already filled in.</p>
    </AuthPage>
  )
  if (step === 1) return (
    <AuthPage title="Create a password" sub="Then confirm the code we send to your email." back={() => setStep(0)} bottom={<Btn className="w-full" disabled={pw.length < 8 || !code} onClick={() => setStep(2)}>Continue</Btn>}>
      {head}
      <div className="flex flex-col gap-4">
        <Field label="Email"><input className={inputCls} defaultValue="l.mendez@iberiapharma.es" disabled /></Field>
        <Field label="Password" hint="At least 8 characters"><input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
        {code ? <Note tone="green">Email checked.</Note> : <CodeBoxes to="l.mendez@iberiapharma.es" onDone={() => setCode(true)} />}
      </div>
    </AuthPage>
  )
  if (step === 2) return (
    <AuthPage title="Company details" sub="Filled in from your call with EXTRIA. Please check them." back={() => setStep(1)} bottom={<Btn className="w-full" onClick={() => setStep(3)}>Looks Right</Btn>}>
      {head}
      <div className="flex flex-col gap-4">
        <Field label="Company"><input className={inputCls} defaultValue="Iberia Pharma Labs S.L." /></Field>
        <Field label="Tax number (CIF)"><input className={inputCls} defaultValue="ESB65432109" /></Field>
        <Field label="Address"><input className={inputCls} defaultValue="Carrer de la Indústria 88, 08025 Barcelona" /></Field>
        <Field label="Your name"><input className={inputCls} defaultValue="Laura Méndez" /></Field>
      </div>
    </AuthPage>
  )
  if (step === 3) return (
    <AuthPage title="Company papers" sub="We check your company is real and allowed to trade." back={() => setStep(2)} bottom={<Btn className="w-full" disabled={papers.length < 2} onClick={() => setStep(4)}>Continue</Btn>}>
      {head}<div className="grid grid-cols-2 gap-3">{tile("Company registration", papers, setPapers, <FileText size={22} />)}{tile("Tax ID (CIF) certificate", papers, setPapers, <FileText size={22} />)}</div>
    </AuthPage>
  )
  if (step === 4) return (
    <AuthPage title="ID and selfie" sub="Your ID card or passport, then a selfie. We check they match." back={() => setStep(3)} bottom={<Btn className="w-full" disabled={idp.length < 2} onClick={() => setStep(5)}>Continue</Btn>}>
      {head}<div className="grid grid-cols-2 gap-3">{tile("ID card", idp, setIdp, <Camera size={22} />)}{tile("Selfie", idp, setIdp, <Camera size={22} />)}</div>
    </AuthPage>
  )
  if (step === 5) return (
    <AuthPage title="Billing" sub="Where invoices go and how you usually pay. You can still choose for each delivery." back={() => setStep(4)} bottom={<Btn className="w-full" onClick={() => setStep(6)}>Finish</Btn>}>
      {head}
      <Field label="Billing email"><input className={inputCls} defaultValue="facturas@iberiapharma.es" /></Field>
      <p className="mb-2 mt-5 text-[13px] font-semibold text-[#0B1020]">Usual payment terms</p>
      <div className="flex flex-col gap-2">{["On delivery", "30 days", "60 days"].map((t) => <button key={t} onClick={() => setTerms(t)} className={cn("flex items-center gap-3 rounded-2xl border-2 p-4 text-left", terms === t ? "border-[#315BEA] bg-[#F3F6FF]" : "border-[#E8EBF3]")}><span className={cn("grid size-5 place-items-center rounded-full border-2", terms === t ? "border-[#315BEA]" : "border-[#D5DCEF]")}>{terms === t && <span className="size-2.5 rounded-full bg-[#315BEA]" />}</span><span className="text-[14px] font-semibold text-[#0B1020]">{t === "On delivery" ? "Pay on delivery" : `Pay in ${t}`}</span></button>)}</div>
      <p className="mt-3 text-[12px] text-[#7A8399]">When you book, you can also pick your own payment date.</p>
    </AuthPage>
  )
  if (step === 6) return <AuthPage title="Checking your details" sub="Company, tax number, ID and sanctions lists."><div className="grid place-items-center pt-10"><span className="size-16 animate-spin rounded-full border-4 border-[#315BEA] border-t-transparent" /></div></AuthPage>
  return (
    <AuthPage title="You’re verified" sub="You can book your first delivery now." bottom={<div className="flex flex-col gap-3"><Btn className="w-full" onClick={() => go("/book", { replace: true })}>Book a Delivery</Btn><Btn kind="outline" className="w-full" onClick={() => go("/home", { replace: true })}>Go to Home</Btn></div>}>
      <div className="grid place-items-center pt-4"><span className="grid size-24 place-items-center rounded-full bg-[#E9F8EF] text-[#16A34A]"><CheckCircle2 size={48} /></span></div>
    </AuthPage>
  )
}
