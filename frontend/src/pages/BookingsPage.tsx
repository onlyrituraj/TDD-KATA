import { Calendar, CheckCircle2, MapPin, Ticket, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { api } from "../lib/api";
import type { Booking } from "../types";
import { formatDate, formatMoney, formatTime } from "../utils";

const currentTime = Date.now();

export function BookingsPage() {
  const { session } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      setBookings(await api.bookings(session.token));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function cancel(id: number) {
    if (!session) return;
    setError("");
    try {
      await api.cancel(session.token, id);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Cancellation failed.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">Your tickets</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold">My bookings</h1>
      <p className="mt-3 text-slate-500">Everything you&apos;ve booked, all in one place.</p>
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {loading ? (
        <div className="mt-8 h-52 animate-pulse rounded-[2rem] bg-slate-200" />
      ) : bookings.length === 0 ? (
        <div className="mt-10 rounded-[2rem] border border-dashed border-slate-300 p-12 text-center">
          <Ticket className="mx-auto text-slate-300" size={40} />
          <p className="mt-4 font-bold">No bookings yet</p>
          <p className="mt-2 text-sm text-slate-500">Your next great event is just a few clicks away.</p>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {bookings.map((booking) => {
            const cancellable = booking.status === "confirmed" && new Date(booking.startsAt).getTime() > currentTime;
            return (
              <article key={booking.id} className="grid gap-5 rounded-[1.75rem] border border-black/5 bg-white p-6 shadow-sm sm:grid-cols-[1fr_auto]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${booking.status === "confirmed" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                      {booking.status === "confirmed" ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                      {booking.status}
                    </span>
                    <span className="text-xs font-bold text-coral">{booking.eventCode}</span>
                  </div>
                  <h2 className="mt-3 font-display text-xl font-extrabold">{booking.eventName}</h2>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                    <span className="flex items-center gap-1"><Calendar size={15} /> {formatDate(booking.startsAt)} · {formatTime(booking.startsAt)}</span>
                    <span className="flex items-center gap-1"><MapPin size={15} /> {booking.venue}</span>
                    <span className="flex items-center gap-1"><Ticket size={15} /> {booking.tickets} ticket{booking.tickets === 1 ? "" : "s"}</span>
                  </div>
                </div>
                <div className="flex items-end justify-between gap-5 sm:flex-col sm:items-end">
                  <strong className="font-display text-xl">{formatMoney(booking.totalPrice)}</strong>
                  {cancellable && <button type="button" onClick={() => void cancel(booking.id)} className="rounded-full border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Cancel booking</button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
