import { useSyncExternalStore } from "react"

/*
 * Customer portal sample data, shared by every customer page so actions carry across screens.
 * Signed in as Laura Méndez, account owner at Iberia Pharma Labs (or Jordi Puig, booker).
 * Same records as the Super Admin (customer c1). Replace with the customer API.
 */

export type Msg = { who: string; text: string; time: string; kind?: "ai" | "break" | "back" | "alert" }
export type Hist = { when: string; text: string }
export type Site = { id: string; name: string; address: string; entrance: string; checkin: string; hours: string; parking: string; safety: string; contact: string; checked: string; kind: "Pickup" | "Drop-off" | "Both" }
export type Terms = "On delivery" | "30 days" | "60 days" | "My date"
export type DStatus = "Draft" | "Finding a carrier" | "Carrier found" | "Picked Up" | "On the way" | "Delivered" | "Cancelled"
export type DocCheck = { name: string; status: "Passed" | "Problem" | "Checking" | "Missing"; note?: string }
export type Delivery = {
  id: string; ref: string; from: string; to: string; pickupSite: string; dropSite: string; pickup: string; deliverBy: string; eta: string
  goods: string; pallets: number; weight: string; category: string; needs: string
  price: number; terms: Terms; due: string; method: "Bank transfer" | "Card"
  status: DStatus; progress: number; risk?: string; problem?: string
  carrier?: string; driver?: string; van?: string
  docs: DocCheck[]; room: Msg[]; unread?: number
  pod?: { signedBy: string; time: string; photos: number }
  rating?: { stars: number; text: string }
  bookedBy: string; fromEmail?: string; history: Hist[]
}
export type InvStatus = "After delivery" | "To pay" | "Due soon" | "Overdue" | "Paid" | "Disputed"
export type Invoice = { id: string; no: string; deliveryId?: string; ref: string; amount: number; issued: string; terms: Terms; due: string; status: InvStatus; paidOn?: string; method?: string; dispute?: string; answer?: string; history: Hist[] }
export type EmailReq = { id: string; subject: string; received: string; body: string; attachments: string[]; status: "Being checked" | "Question for you" | "Delivery created" | "Duplicate"; fields: [string, string, "high" | "medium" | "low"][]; question?: string; answer?: string; deliveryId?: string; history: Hist[] }
export type Call = { id: string; dir: "Outgoing" | "Incoming" | "Missed"; who: string; topic: string; ref: string; length: string; when: string; summary: string; lines: [string, string][]; actions: string[]; byAI?: boolean }
export type Ticket = { id: string; no: string; topic: string; ref: string; status: "Open" | "Answered" | "Closed"; opened: string; msgs: Msg[] }
export type User = { name: string; email: string; phone: string; role: "Account owner" | "Booker" | "Finance (invoices only)"; status: "Active" | "Invited" | "Deactivated"; last: string; since: string }
export type Notif = { id: string; text: string; when: string; link: string; read: boolean }
export type Doc = { name: string; status: "Passed" | "Checking" | "Valid" | "Expiring Soon"; expiry: string }

export const eur = (n: number) => "€" + n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
export const now = () => new Date().toTimeString().slice(0, 5)
export const VAT = 21
/** Date helpers for payment terms. */
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const fmtDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
export const isoDate = (d: Date) => d.toISOString().slice(0, 10)
export const termsLabel = (t: Terms, due: string) => (t === "On delivery" ? "Pay on delivery" : t === "My date" ? `Your date · ${due}` : `Pay in ${t} · ${due}`)

const sites: Site[] = [
  { id: "s1", name: "Barcelona warehouse", address: "Carrer de la Indústria 88, 08025 Barcelona", entrance: "Gate 4 on Carrer de Pallars 12 (side street)", checkin: "Show the delivery number and the driver’s ID at the security booth", hours: "Mon–Fri 07:00–15:00", parking: "Truck bay 2. No stopping on the main street", safety: "Hi-vis vest required", contact: "Security booth · +34 932 118 401", checked: "3 days ago by a driver", kind: "Pickup" },
  { id: "s2", name: "Lyon Distribution Centre", address: "12 Rue de l’Industrie, 69007 Lyon", entrance: "Front gate on Rue de l’Industrie (back entrance closed for works until January)", checkin: "Ring the bell at dock 3", hours: "Mon–Sat 06:00–14:00", parking: "Wait in the lay-by, not on the road", safety: "Safety shoes required", contact: "Dock 3 · call 30 min before", checked: "Yesterday by a driver", kind: "Drop-off" },
  { id: "s3", name: "Madrid Hospital Supply Hub", address: "Calle de Méndez Álvaro 72, 28045 Madrid", entrance: "Loading dock B", checkin: "Reception at dock B", hours: "Mon–Fri 08:00–18:00", parking: "Inside the yard", safety: "No special rules", contact: "Dock B · +34 914 220 118", checked: "2 weeks ago by a driver", kind: "Drop-off" },
  { id: "s4", name: "Milan Pharma Partner", address: "Via Toffetti 104, 20139 Milan", entrance: "Main gate", checkin: "Office next to the gate", hours: "Mon–Fri 07:30–16:30", parking: "Inside the yard", safety: "Hi-vis vest required", contact: "Logistics office · +39 02 5521 8800", checked: "1 month ago by a driver", kind: "Drop-off" },
]

const pharmaDocs = (st: DocCheck["status"] = "Passed"): DocCheck[] => [
  { name: "GDP certificate", status: st }, { name: "Temperature log template", status: "Passed" }, { name: "Commercial invoice", status: "Passed" }, { name: "Safety data sheet", status: "Passed" },
]
const today = new Date()
const due30 = fmtDate(addDays(today, 30))

const seedDeliveries: Delivery[] = [
  { id: "d1", ref: "EX-24081", from: "Barcelona, ES", to: "Lyon, FR", pickupSite: "s1", dropSite: "s2", pickup: "Today 08:00", deliverBy: "Today 16:30", eta: "Today 16:05",
    goods: "Vaccines in insulated boxes", pallets: 12, weight: "1,850 kg", category: "Pharma (2–8 °C)", needs: "Refrigerated van", price: 1420, terms: "30 days", due: due30, method: "Bank transfer",
    status: "On the way", progress: 0.62, risk: "Heavy traffic near Perpignan · about 25 min late", carrier: "Iberia Express Cargo", driver: "Carlos", van: "7310 HJP", unread: 2, bookedBy: "Laura Méndez",
    docs: pharmaDocs(), room: [
      { who: "Carlos (driver)", text: "🚻 Carlos is on a washroom stop at Área de La Jonquera. Back on the road at 10:52. Arrival 15:45.", time: "10:42", kind: "break" },
      { who: "Carlos (driver)", text: "🚚 Carlos is back on the road. Arrival 15:45.", time: "10:51", kind: "back" },
      { who: "AI Helper", text: "Heavy traffic near Perpignan. New arrival time 16:05. The temperature is fine at 4 °C.", time: "12:18", kind: "ai" },
      { who: "Laura Méndez (you)", text: "Please call the Lyon warehouse 30 minutes before arrival.", time: "12:24" },
      { who: "Lucía Navarro (Iberia Express Cargo)", text: "Noted, Carlos will call ahead.", time: "12:26" },
    ],
    history: [{ when: "Mon 15:10", text: "Booked by Laura Méndez · pay in 30 days" }, { when: "Mon 15:11", text: "AI checked 4 documents · all passed" }, { when: "Mon 17:02", text: "Carrier found: Iberia Express Cargo" }, { when: "Today 08:04", text: "Picked up · CMR signed" }, { when: "Today 12:18", text: "Running about 25 minutes late (traffic)" }] },
  { id: "d2", ref: "EX-24086", from: "Barcelona, ES", to: "Milan, IT", pickupSite: "s1", dropSite: "s4", pickup: "Tomorrow 07:00", deliverBy: "Fri 16:00", eta: "Fri 16:00",
    goods: "Insulin pens in cool boxes", pallets: 6, weight: "940 kg", category: "Pharma (2–8 °C)", needs: "Refrigerated van", price: 1560, terms: "My date", due: fmtDate(addDays(today, 45)), method: "Bank transfer",
    status: "Finding a carrier", progress: 0, bookedBy: "Jordi Puig", docs: pharmaDocs(), room: [{ who: "AI Helper", text: "Booking received. EXTRIA is finding the best carrier for this delivery.", time: "Yesterday 16:40", kind: "ai" }],
    history: [{ when: "Yesterday 16:38", text: `Booked by Jordi Puig · pay on your date (${fmtDate(addDays(today, 45))})` }, { when: "Yesterday 16:39", text: "AI checked 4 documents · all passed" }] },
  { id: "d3", ref: "EX-24088", from: "Barcelona, ES", to: "Madrid, ES", pickupSite: "s1", dropSite: "s3", pickup: "Fri 08:00", deliverBy: "Fri 15:00", eta: "Fri 14:20",
    goods: "Medical devices", pallets: 4, weight: "620 kg", category: "Medical devices", needs: "Light Commercial", price: 640, terms: "On delivery", due: "On delivery", method: "Card",
    status: "Carrier found", progress: 0.02, carrier: "Iberia Express Cargo", driver: "Andrei", van: "4821 KLM", bookedBy: "Laura Méndez", fromEmail: "e2",
    docs: [{ name: "Commercial invoice", status: "Passed" }, { name: "CE declaration", status: "Passed" }],
    room: [{ who: "AI Helper", text: "Iberia Express Cargo will do this delivery. Pickup Friday 08:00.", time: "Yesterday 11:05", kind: "ai" }],
    history: [{ when: "Tue 09:20", text: "Created by EXTRIA from your email" }, { when: "Yesterday 11:04", text: "Carrier found: Iberia Express Cargo" }] },
  { id: "d4", ref: "EX-24093", from: "Barcelona, ES", to: "Lyon, FR", pickupSite: "s1", dropSite: "s2", pickup: "Mon 08:00", deliverBy: "Mon 17:00", eta: "",
    goods: "Blood test kits", pallets: 5, weight: "700 kg", category: "Pharma (2–8 °C)", needs: "Refrigerated van", price: 1180, terms: "30 days", due: "", method: "Bank transfer",
    status: "Draft", progress: 0, bookedBy: "Jordi Puig",
    docs: [{ name: "GDP certificate", status: "Problem", note: "Expired on 30 Nov 2026. Please upload the new certificate." }, { name: "Temperature log template", status: "Passed" }, { name: "Commercial invoice", status: "Passed" }, { name: "Safety data sheet", status: "Missing" }],
    room: [], history: [{ when: "Today 09:10", text: "Started by Jordi Puig · waiting for documents" }] },
  { id: "d5", ref: "EX-24078", from: "Barcelona, ES", to: "Madrid, ES", pickupSite: "s1", dropSite: "s3", pickup: "Fri 12 Dec 08:00", deliverBy: "Fri 12 Dec 15:00", eta: "Fri 12 Dec 14:10",
    goods: "Medical devices", pallets: 4, weight: "620 kg", category: "Medical devices", needs: "Light Commercial", price: 640, terms: "30 days", due: fmtDate(addDays(today, 25)), method: "Bank transfer",
    status: "Delivered", progress: 1, carrier: "Iberia Express Cargo", driver: "Andrei", van: "4821 KLM", bookedBy: "Laura Méndez",
    pod: { signedBy: "M. Torres", time: "Fri 12 Dec 14:10", photos: 2 }, rating: { stars: 4, text: "On time, but nobody called before arrival." },
    docs: [{ name: "Commercial invoice", status: "Passed" }, { name: "CE declaration", status: "Passed" }],
    room: [{ who: "AI Helper", text: "Delivered at 14:10. Signed by M. Torres.", time: "Fri 14:11", kind: "ai" }],
    history: [{ when: "Wed 10 Dec", text: "Booked by Laura Méndez" }, { when: "Fri 12 Dec 08:05", text: "Picked up" }, { when: "Fri 12 Dec 14:10", text: "Delivered · signed by M. Torres" }, { when: "Fri 12 Dec 16:00", text: "You rated the carrier 4 stars" }] },
  { id: "d6", ref: "EX-23941", from: "Barcelona, ES", to: "Valencia, ES", pickupSite: "s1", dropSite: "s3", pickup: "Wed 3 Dec 07:30", deliverBy: "Wed 3 Dec 14:00", eta: "Wed 3 Dec 12:40",
    goods: "Medical supplies", pallets: 3, weight: "480 kg", category: "Medical devices", needs: "Light Commercial", price: 1060, terms: "On delivery", due: "On delivery", method: "Card",
    status: "Delivered", progress: 1, carrier: "TransEuropa Logistics", driver: "Giulia", van: "8844 LKD", bookedBy: "Laura Méndez",
    pod: { signedBy: "R. Sanz", time: "Wed 3 Dec 12:40", photos: 2 },
    docs: [{ name: "Commercial invoice", status: "Passed" }, { name: "CE declaration", status: "Passed" }],
    room: [{ who: "AI Helper", text: "Delivered at 12:40. Signed by R. Sanz.", time: "3 Dec 12:41", kind: "ai" }],
    history: [{ when: "Mon 1 Dec", text: "Booked by Laura Méndez · pay on delivery" }, { when: "Wed 3 Dec 12:40", text: "Delivered · signed by R. Sanz" }, { when: "Wed 3 Dec 12:41", text: "Paid by card · €1,282.60" }] },
]

const withVat = (n: number) => Math.round(n * (100 + VAT)) / 100

const seed = {
  me: "Owner" as "Owner" | "Booker",
  company: { name: "Iberia Pharma Labs S.L.", taxId: "ESB65432109", address: "Carrer de la Indústria 88, 08025 Barcelona", phone: "+34 932 118 400", industry: "Pharmaceuticals", manager: "Albert Flores (EXTRIA)", since: "14 Oct 2026" },
  billing: { email: "facturas@iberiapharma.es", terms: "30 days" as Terms, method: "Bank transfer" as "Bank transfer" | "Card", card: "Visa ending 4417" },
  deliveries: seedDeliveries,
  sites,
  invoices: [
    { id: "i1", no: "INV-2026-1198", deliveryId: "d1", ref: "EX-24081", amount: withVat(1420), issued: "After delivery", terms: "30 days", due: due30, status: "After delivery", history: [{ when: "Mon 15:10", text: "Pay in 30 days chosen at booking" }] },
    { id: "i2", no: "INV-2026-1184", deliveryId: "d5", ref: "EX-24078", amount: withVat(640), issued: "12 Dec 2026", terms: "30 days", due: fmtDate(addDays(today, 25)), status: "To pay", history: [{ when: "12 Dec 2026", text: "Invoice sent to facturas@iberiapharma.es" }] },
    { id: "i3", no: "INV-2026-1150", ref: "EX-23890", amount: withVat(810), issued: "10 Nov 2026", terms: "30 days", due: "10 Dec 2026", status: "Overdue", history: [{ when: "10 Nov 2026", text: "Invoice sent" }, { when: "11 Dec 2026", text: "Reminder sent: payment is late" }] },
    { id: "i4", no: "INV-2026-1120", deliveryId: "d6", ref: "EX-23941", amount: withVat(1060), issued: "3 Dec 2026", terms: "On delivery", due: "3 Dec 2026", status: "Paid", paidOn: "3 Dec 2026", method: "Card · Visa ending 4417", history: [{ when: "3 Dec 2026", text: "Paid by card on delivery" }] },
    { id: "i5", no: "INV-2026-1098", ref: "EX-23812", amount: withVat(1240), issued: "20 Oct 2026", terms: "My date", due: "5 Dec 2026", status: "Paid", paidOn: "4 Dec 2026", method: "Bank transfer", history: [{ when: "20 Oct 2026", text: "Invoice sent · your date 5 Dec 2026" }, { when: "4 Dec 2026", text: "Payment received by bank transfer" }] },
  ] as Invoice[],
  emails: [
    { id: "e1", subject: "Transport: 4 pallets Barcelona → Lyon on Friday", received: "Today 08:12", status: "Question for you",
      body: "Hi team, please collect 4 pallets of medical devices from our Barcelona warehouse on Friday at 8:00 and deliver to our Lyon partner before 18:00. Invoice and packing list attached. Usual payment terms. Thanks, Laura",
      attachments: ["Commercial invoice.pdf", "Packing list.xlsx"], question: "What size are the pallets? (for example 120 × 80 cm)",
      fields: [["Pickup", "Barcelona warehouse", "high"], ["Drop-off", "Lyon Distribution Centre", "medium"], ["Goods", "Medical devices · 4 pallets", "high"], ["Weight", "620 kg (from the packing list)", "high"], ["Pickup time", "Friday 08:00", "high"], ["Deliver by", "Friday 18:00", "high"], ["You pay", "In 30 days (your usual terms)", "high"], ["Pallet size", "Not found", "low"]],
      history: [{ when: "Today 08:12", text: "Email received" }, { when: "Today 08:13", text: "AI read the email and made a delivery draft" }, { when: "Today 08:40", text: "EXTRIA asked you about the pallet size" }] },
    { id: "e2", subject: "Medical devices to Madrid on Friday", received: "Tue 09:02", status: "Delivery created", deliveryId: "d3",
      body: "Hello, 4 pallets of medical devices to our Madrid hub, pickup Friday 8:00. We pay on delivery by card. Laura",
      attachments: ["Commercial invoice.pdf"],
      fields: [["Pickup", "Barcelona warehouse", "high"], ["Drop-off", "Madrid Hospital Supply Hub", "high"], ["Goods", "Medical devices · 4 pallets", "high"], ["Pickup time", "Friday 08:00", "high"], ["You pay", "On delivery, by card", "high"]],
      history: [{ when: "Tue 09:02", text: "Email received" }, { when: "Tue 09:20", text: "EXTRIA created delivery EX-24088" }] },
    { id: "e3", subject: "RE: Madrid on Friday", received: "Tue 09:30", status: "Duplicate", deliveryId: "d3",
      body: "Sending again in case the first email didn’t arrive. Laura", attachments: [],
      fields: [["Same as", "EX-24088", "high"]], history: [{ when: "Tue 09:30", text: "Email received" }, { when: "Tue 09:35", text: "Marked as the same request as EX-24088. Nothing was booked twice." }] },
  ] as EmailReq[],
  calls: [
    { id: "c1", dir: "Outgoing", who: "EXTRIA AI assistant", topic: "Where is my delivery?", ref: "EX-24081", length: "1:48", when: "Today 09:32", byAI: true, summary: "You asked for the arrival time. The AI gave 15:40 and promised an update if it changes.", lines: [["System", "This call is recorded."], ["You", "Hello, where is EX-24081 now?"], ["EXTRIA AI", "It is near Girona. Arrival is expected at 15:40. I’ll send an update if that changes."]], actions: [] },
    { id: "c2", dir: "Incoming", who: "Elena Ruiz · EXTRIA Operations", topic: "Temperature log for EX-24081", ref: "EX-24081", length: "3:12", when: "Today 10:05", summary: "Elena confirmed the temperature log is uploaded and readings stay at 4 °C. She will share the full log after delivery.", lines: [["System", "This call is recorded."], ["Elena", "Hello Laura, Elena from EXTRIA. The temperature log for EX-24081 is fine at 4 °C."], ["You", "Thank you. Please send the full log after delivery."]], actions: ["Elena sends the full temperature log after delivery"] },
    { id: "c3", dir: "Missed", who: "EXTRIA Finance", topic: "Invoice INV-2026-1150", ref: "INV-2026-1150", length: "0:00", when: "Yesterday 16:20", summary: "EXTRIA Finance called about the late invoice INV-2026-1150. Nobody answered.", lines: [], actions: ["Call EXTRIA back or pay the invoice"] },
  ] as Call[],
  tickets: [
    { id: "t1", no: "SUP-3301", topic: "Temperature log copy for EX-24078", ref: "EX-24078", status: "Answered", opened: "Mon 11:20", msgs: [
      { who: "Laura Méndez (you)", text: "Can you send me the temperature log for EX-24078?", time: "Mon 11:20" },
      { who: "AI Helper", text: "The temperature log is in the delivery’s Documents tab. I have also emailed it to you.", time: "Mon 11:21", kind: "ai" },
    ] },
    { id: "t2", no: "SUP-3288", topic: "Change billing email", ref: "", status: "Closed", opened: "2 Dec", msgs: [
      { who: "Laura Méndez (you)", text: "Please send invoices to facturas@iberiapharma.es.", time: "2 Dec 10:00" },
      { who: "Sofia Marin (EXTRIA Support)", text: "Done. New invoices go to facturas@iberiapharma.es.", time: "2 Dec 10:42" },
    ] },
  ] as Ticket[],
  users: [
    { name: "Laura Méndez", email: "l.mendez@iberiapharma.es", phone: "+34 600 118 421", role: "Account owner", status: "Active", last: "Today, 09:12", since: "14 Oct 2026" },
    { name: "Jordi Puig", email: "j.puig@iberiapharma.es", phone: "+34 600 772 019", role: "Booker", status: "Active", last: "Yesterday", since: "20 Oct 2026" },
    { name: "Ana Ferrer", email: "a.ferrer@iberiapharma.es", phone: "+34 600 340 556", role: "Finance (invoices only)", status: "Invited", last: "—", since: "Invited 12 Dec" },
  ] as User[],
  docs: [
    { name: "Company registration", status: "Passed", expiry: "Checked 14 Oct 2026" },
    { name: "Tax ID (CIF) certificate", status: "Passed", expiry: "Checked 14 Oct 2026" },
    { name: "Owner ID and selfie (Laura Méndez)", status: "Passed", expiry: "ID expires 2031" },
    { name: "GDP licence (pharma)", status: "Expiring Soon", expiry: "Expires 31 Jan 2027" },
  ] as Doc[],
  notifs: [
    { id: "n1", text: "EX-24081 is running about 25 minutes late (traffic). New arrival 16:05.", when: "12:18", link: "/portal/customer/deliveries/d1", read: false },
    { id: "n2", text: "EXTRIA asked a question about your email “4 pallets Barcelona → Lyon”.", when: "08:40", link: "/portal/customer/emails/e1", read: false },
    { id: "n3", text: "EX-24093 is waiting for you: the GDP certificate has expired.", when: "09:12", link: "/portal/customer/deliveries/d4", read: false },
    { id: "n4", text: "Invoice INV-2026-1150 is overdue.", when: "Yesterday", link: "/portal/customer/invoices/i3", read: true },
  ] as Notif[],
}

export type CustomerState = typeof seed
let state: CustomerState = seed
const subs = new Set<() => void>()
export const customerStore = {
  get: () => state,
  set: (fn: (s: CustomerState) => CustomerState) => { state = fn(state); subs.forEach((f) => f()) },
}
export const useCustomer = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => state)

const stamp = () => `Today ${now()}`
export const updateDelivery = (id: string, patch: Partial<Delivery>, text?: string) =>
  customerStore.set((s) => ({ ...s, deliveries: s.deliveries.map((d) => (d.id === id ? { ...d, ...patch, history: text ? [...d.history, { when: stamp(), text }] : d.history } : d)) }))
export const updateInvoice = (id: string, patch: Partial<Invoice>, text?: string) =>
  customerStore.set((s) => ({ ...s, invoices: s.invoices.map((d) => (d.id === id ? { ...d, ...patch, history: text ? [...d.history, { when: stamp(), text }] : d.history } : d)) }))
export const updateEmail = (id: string, patch: Partial<EmailReq>, text?: string) =>
  customerStore.set((s) => ({ ...s, emails: s.emails.map((d) => (d.id === id ? { ...d, ...patch, history: text ? [...d.history, { when: stamp(), text }] : d.history } : d)) }))
export const notify = (text: string, link: string) =>
  customerStore.set((s) => ({ ...s, notifs: [{ id: "n" + Date.now() + Math.random(), text, when: now(), link, read: false }, ...s.notifs] }))
export const withVatOf = withVat

/** The AI reads the goods description and picks a category and the papers it needs. */
export function aiCategory(text: string): { category: string; needs: string; docs: string[]; sure: number } {
  const t = text.toLowerCase()
  if (/(vaccin|insulin|pharma|medicine|drug|blood|test kit)/.test(t)) return { category: "Pharma (2–8 °C)", needs: "Refrigerated van", docs: ["GDP certificate", "Temperature log template", "Commercial invoice", "Safety data sheet"], sure: 96 }
  if (/(medical|device|syringe|mask|glove|supplies)/.test(t)) return { category: "Medical devices", needs: "Light Commercial", docs: ["Commercial invoice", "CE declaration"], sure: 93 }
  if (/(battery|batteries|laptop|phone|electronic)/.test(t)) return { category: "Electronics · Lithium batteries", needs: "Light Commercial", docs: ["Lithium battery declaration (UN3481)", "Commercial invoice", "Packing list"], sure: 91 }
  if (/(fruit|food|citrus|vegetable|meat|fish|dairy|chilled)/.test(t)) return { category: "Food (chilled, 4–8 °C)", needs: "Refrigerated van", docs: ["Health certificate", "Commercial invoice"], sure: 90 }
  if (/(chemical|paint|acid|gas|flammable|dangerous)/.test(t)) return { category: "Dangerous goods (ADR)", needs: "ADR van", docs: ["ADR declaration", "Safety data sheet", "Commercial invoice"], sure: 88 }
  return { category: "General goods", needs: "Light Commercial", docs: ["Commercial invoice", "Packing list"], sure: 84 }
}
export const CATEGORIES = ["Pharma (2–8 °C)", "Medical devices", "Electronics · Lithium batteries", "Food (chilled, 4–8 °C)", "Dangerous goods (ADR)", "General goods"]
export const docsFor = (category: string) => aiCategory(({ "Pharma (2–8 °C)": "vaccine", "Medical devices": "medical", "Electronics · Lithium batteries": "battery", "Food (chilled, 4–8 °C)": "food", "Dangerous goods (ADR)": "chemical" } as Record<string, string>)[category] || "x")
/** Price from EXTRIA (sample rule): base per pallet, more for chilled or dangerous goods. */
export const priceOf = (pallets: number, category: string, km: number) => Math.round((180 + km * 0.62 + pallets * 38) * (category.includes("°C") ? 1.18 : category.includes("ADR") ? 1.25 : 1) / 10) * 10
export const kmBetween = (a: string, b: string) => {
  const k = [a, b].sort().join("|")
  const table: Record<string, number> = { "Barcelona|Lyon": 640, "Barcelona|Madrid": 620, "Barcelona|Milan": 980, "Barcelona|Valencia": 350 }
  return table[k] || 700
}
