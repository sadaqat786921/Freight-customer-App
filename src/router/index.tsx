import { createBrowserRouter, createHashRouter, Navigate } from "react-router"
import { Frame, OwnerOnly } from "@/custapp/shell"
import { Forgot, Onboarding, SignIn, SignUp, Splash } from "@/custapp/auth"
import { Deliveries, DeliveryPage, DeliveryTrack, HomeScreen, Notifications, Room, Rooms, Tracking } from "@/custapp/main"
import { Book } from "@/custapp/book"
import { Account, Alerts, CallDetail, Calls, EmailPage, Emails, InvoicePage, Invoices, Member, More, SitePage, Sites, Support, Team, Ticket } from "@/custapp/more"

const createRouter = import.meta.env.VITE_HASH_ROUTER ? createHashRouter : createBrowserRouter

/* EXTRIA Customer App (375 × 812): same customer data and flows as the Customer Portal website. */
export const router = createRouter([
  {
    element: <Frame />,
    children: [
      { path: "/", element: <Splash /> },
      { path: "/welcome", element: <Onboarding /> },
      { path: "/login", element: <SignIn /> },
      { path: "/forgot", element: <Forgot /> },
      { path: "/signup", element: <SignUp /> },
      { path: "/home", element: <HomeScreen /> },
      { path: "/notifications", element: <Notifications /> },
      { path: "/book", element: <Book /> },
      { path: "/deliveries", element: <Deliveries /> },
      { path: "/deliveries/:id", element: <DeliveryPage /> },
      { path: "/deliveries/:id/track", element: <DeliveryTrack /> },
      { path: "/tracking", element: <Tracking /> },
      { path: "/rooms", element: <Rooms /> },
      { path: "/rooms/:id", element: <Room /> },
      { path: "/more", element: <More /> },
      { path: "/alerts", element: <Alerts /> },
      { path: "/calls", element: <Calls /> },
      { path: "/calls/:id", element: <CallDetail /> },
      { path: "/emails", element: <Emails /> },
      { path: "/emails/:id", element: <EmailPage /> },
      { path: "/invoices", element: <OwnerOnly><Invoices /></OwnerOnly> },
      { path: "/invoices/:id", element: <OwnerOnly><InvoicePage /></OwnerOnly> },
      { path: "/sites", element: <Sites /> },
      { path: "/sites/:id", element: <SitePage /> },
      { path: "/team", element: <Team /> },
      { path: "/team/:id", element: <Member /> },
      { path: "/account", element: <Account /> },
      { path: "/support", element: <Support /> },
      { path: "/support/:id", element: <Ticket /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
])
