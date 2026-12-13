import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/useAuth";
import { api } from "../lib/api";
import type { EventItem } from "../types";
import { formatDate, formatMoney, toDateTimeLocal } from "../utils";

interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

const emptyForm: EventFormValues = {
  code: "",
  name: "",
  venue: "",
  category: "concert",
  startsAt: "",
  ticketPrice: 0,
  seatsAvailable: 0,
};

function EventForm({
  initial,
  onSubmit,
  submitLabel,
}: {
  initial: EventFormValues;
  onSubmit(values: EventFormValues): Promise<void>;
  submitLabel: string;
}) {
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await onSubmit(values);
    } finally {
      setBusy(false);
    }
  }

  const update = (field: keyof EventFormValues, value: string | number) =>
    setValues((current) => ({ ...current, [field]: value }));

  return (
    <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
      <label className="text-sm font-semibold">Event code<input required value={values.code} onChange={(event) => update("code", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="text-sm font-semibold">Event name<input required value={values.name} onChange={(event) => update("name", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="text-sm font-semibold">Venue<input required value={values.venue} onChange={(event) => update("venue", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="text-sm font-semibold">Category<select value={values.category} onChange={(event) => update("category", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3"><option value="concert">Concert</option><option value="conference">Conference</option><option value="sports">Sports</option><option value="theatre">Theatre</option><option value="other">Other</option></select></label>
      <label className="text-sm font-semibold">Date and time<input required type="datetime-local" value={values.startsAt} onChange={(event) => update("startsAt", event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="text-sm font-semibold">Ticket price (₹)<input required type="number" min="0" value={values.ticketPrice} onChange={(event) => update("ticketPrice", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <label className="text-sm font-semibold">Seats available<input required type="number" min="0" value={values.seatsAvailable} onChange={(event) => update("seatsAvailable", Number(event.target.value))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3" /></label>
      <div className="flex items-end">
        <button disabled={busy} className="flex items-center gap-2 rounded-full bg-coral px-6 py-3 font-bold text-white disabled:opacity-60"><Plus size={18} /> {busy ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );
}

function formValues(event: EventItem): EventFormValues {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toDateTimeLocal(event.startsAt),
    ticketPrice: event.ticketPrice,
    seatsAvailable: event.seatsAvailable,
  };
}

export function AdminPage() {
  const { session } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [createKey, setCreateKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!session) return;
    try {
      setEvents(await api.manageEvents(session.token));
      setNow(Date.now());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load events.");
    }
  }, [session]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  function payload(values: EventFormValues) {
    const parsed = new Date(values.startsAt);
    if (!values.startsAt || Number.isNaN(parsed.getTime())) {
      throw new Error("Please enter a valid date and time.");
    }
    return {
      ...values,
      startsAt: parsed.toISOString(),
    };
  }

  async function create(values: EventFormValues) {
    if (!session) return;
    setError("");
    setNotice("");
    try {
      await api.createEvent(session.token, payload(values));
      setCreateKey((key) => key + 1);
      setNotice("Event created.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create event.");
    }
  }

  async function update(values: EventFormValues) {
    if (!session || !editing) return;
    setError("");
    setNotice("");
    try {
      await api.updateEvent(session.token, editing.id, payload(values));
      setEditing(null);
      setNotice("Event updated.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update event.");
    }
  }

  async function remove(id: number) {
    if (!session || !window.confirm("Delete this event? Its bookings will also be removed.")) return;
    setError("");
    setNotice("");
    try {
      await api.deleteEvent(session.token, id);
      if (editing?.id === id) setEditing(null);
      setNotice("Event deleted.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to delete event.");
    }
  }

  async function addSeats(id: number) {
    if (!session) return;
    const value = window.prompt("How many seats should be added?");
    const seats = Number(value);
    if (!value || !Number.isInteger(seats) || seats < 1) return;
    setError("");
    setNotice("");
    try {
      await api.addSeats(session.token, id, seats);
      setNotice(`${seats} seats added.`);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to add seats.");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">Admin workspace</p>
      <h1 className="mt-3 font-display text-4xl font-extrabold">Manage events</h1>
      {error && <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-6 rounded-xl bg-emerald-50 p-4 text-emerald-700">{notice}</p>}

      <section className="mt-8 rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
        <h2 className="font-display text-xl font-extrabold">Create a new event</h2>
        <div className="mt-6"><EventForm key={createKey} initial={emptyForm} onSubmit={create} submitLabel="Create event" /></div>
      </section>

      {editing && (
        <section className="mt-8 rounded-[2rem] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between"><h2 className="font-display text-xl font-extrabold">Edit {editing.name}</h2><button type="button" onClick={() => setEditing(null)} className="text-slate-400">×</button></div>
          <div className="mt-6"><EventForm key={editing.id} initial={formValues(editing)} onSubmit={update} submitLabel="Save changes" /></div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-display text-2xl font-extrabold">All events</h2>
        <div className="mt-5 space-y-3">
          {events.map((event) => {
            const isPast = new Date(event.startsAt).getTime() <= now;
            return (
              <article key={event.id} className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-coral">
                    {event.code} · {event.category}
                    {isPast && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">Past</span>}
                  </p>
                  <h3 className="mt-1 font-bold">{event.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{formatDate(event.startsAt)} · {event.venue} · {formatMoney(event.ticketPrice)} · {event.seatsAvailable} seats</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void addSeats(event.id)} className="rounded-full border px-3 py-2 text-xs font-bold hover:border-coral">+ Seats</button>
                  <button type="button" onClick={() => setEditing(event)} aria-label={`Edit ${event.name}`} className="grid h-9 w-9 place-items-center rounded-full border hover:border-coral"><Pencil size={15} /></button>
                  <button type="button" onClick={() => void remove(event.id)} aria-label={`Delete ${event.name}`} className="grid h-9 w-9 place-items-center rounded-full border text-red-500 hover:border-red-300"><Trash2 size={15} /></button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
