import { Calendar, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/useAuth";
import { api } from "../lib/api";
import type { EventItem } from "../types";
import { formatDate, formatMoney, formatTime } from "../utils";

interface EventCardProps {
  event: EventItem;
  onBooked(): void;
}

const categoryStyles: Record<string, string> = {
  concert: "bg-violet-100 text-violet-700",
  conference: "bg-blue-100 text-blue-700",
  sports: "bg-emerald-100 text-emerald-700",
  theatre: "bg-rose-100 text-rose-700",
  other: "bg-amber-100 text-amber-700",
};
const currentTime = Date.now();

export function EventCard({ event, onBooked }: EventCardProps) {
  const { session } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const unavailable =
    event.seatsAvailable === 0 || new Date(event.startsAt).getTime() <= currentTime;

  async function book() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      await api.book(session.token, event.id, tickets);
      setOpen(false);
      onBooked();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Booking failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <article className="group overflow-hidden rounded-[1.75rem] border border-black/5 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-soft">
        <div className="relative h-44 overflow-hidden bg-ink">
          <div className="absolute inset-0 opacity-80 [background:radial-gradient(circle_at_20%_20%,#ff6b4a,transparent_38%),radial-gradient(circle_at_85%_70%,#7c3aed,transparent_40%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(125deg,transparent_45%,rgba(255,255,255,.12)_46%,transparent_47%)]" />
          <span className={`absolute left-5 top-5 rounded-full px-3 py-1 text-xs font-bold capitalize ${categoryStyles[event.category] ?? categoryStyles.other}`}>
            {event.category}
          </span>
          <span className="absolute bottom-5 right-5 rounded-xl bg-white/95 px-3 py-2 text-sm font-extrabold shadow">
            {formatMoney(event.ticketPrice)}
          </span>
        </div>
        <div className="p-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-coral">{event.code}</p>
          <h2 className="font-display text-xl font-extrabold leading-tight">{event.name}</h2>
          <div className="mt-5 space-y-2 text-sm text-slate-600">
            <p className="flex items-center gap-2"><Calendar size={16} /> {formatDate(event.startsAt)} · {formatTime(event.startsAt)}</p>
            <p className="flex items-center gap-2"><MapPin size={16} /> {event.venue}</p>
          </div>
          <div className="mt-6 flex items-center justify-between gap-4">
            <p className="text-xs font-semibold text-slate-500">
              {event.seatsAvailable > 0 ? `${event.seatsAvailable} seats left` : "Sold out"}
            </p>
            <button
              type="button"
              disabled={unavailable}
              onClick={() => setOpen(true)}
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white transition hover:bg-coral disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
            >
              {unavailable ? "Unavailable" : "Book tickets"}
            </button>
          </div>
        </div>
      </article>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/65 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-[2rem] bg-white p-7 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-coral">Complete booking</p>
                <h2 className="mt-2 font-display text-2xl font-extrabold">{event.name}</h2>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="text-2xl text-slate-400">×</button>
            </div>
            <div className="mt-6 rounded-2xl bg-cream p-4">
              <p className="text-sm text-slate-500">Tickets</p>
              <div className="mt-3 flex items-center justify-between">
                <button type="button" aria-label="Decrease tickets" onClick={() => setTickets((count) => Math.max(1, count - 1))} className="grid h-10 w-10 place-items-center rounded-full border"><Minus size={16} /></button>
                <span className="font-display text-3xl font-extrabold">{tickets}</span>
                <button type="button" aria-label="Increase tickets" onClick={() => setTickets((count) => Math.min(event.seatsAvailable, count + 1))} className="grid h-10 w-10 place-items-center rounded-full border"><Plus size={16} /></button>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-sm text-slate-500">Total</span>
              <strong className="font-display text-2xl">{formatMoney(event.ticketPrice * tickets)}</strong>
            </div>
            {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button type="button" disabled={busy} onClick={book} className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-coral px-5 py-3 font-bold text-white hover:bg-[#e95739] disabled:opacity-60">
              <Ticket size={18} /> {busy ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
