import { Search, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EventCard } from "../components/EventCard";
import { useAuth } from "../context/useAuth";
import { api } from "../lib/api";
import type { EventItem } from "../types";

export function EventsPage() {
  const { session } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ name: "", venue: "", category: "", minPrice: "", maxPrice: "" });

  const loadEvents = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    setError("");
    try {
      setEvents(await api.events(session.token));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load events.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadEvents(), 0);
    return () => window.clearTimeout(timer);
  }, [loadEvents]);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setLoading(true);
    setError("");
    try {
      setEvents(await api.search(session.token, params));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-ink px-5 py-16 text-white sm:py-24">
        <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-coral/25 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-coral"><Sparkles size={16} /> Live experiences, curated</div>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-extrabold leading-[1.05] sm:text-7xl">Find your next <span className="text-coral">unforgettable</span> moment.</h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">From intimate gigs to big-stage spectacles, the best seats are waiting.</p>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-5 lg:px-8">
        <form onSubmit={search} className="grid gap-3 rounded-[1.75rem] bg-white p-4 shadow-soft md:grid-cols-[1fr_1fr_.8fr_.7fr_.7fr_auto]">
          <input aria-label="Event name" value={filters.name} onChange={(event) => setFilters({ ...filters, name: event.target.value })} placeholder="Event name" className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-coral" />
          <input aria-label="Venue" value={filters.venue} onChange={(event) => setFilters({ ...filters, venue: event.target.value })} placeholder="Venue" className="rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-coral" />
          <select aria-label="Category" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 outline-none">
            <option value="">All types</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="other">Other</option>
          </select>
          <input aria-label="Minimum price" type="number" min="0" value={filters.minPrice} onChange={(event) => setFilters({ ...filters, minPrice: event.target.value })} placeholder="Min ₹" className="rounded-xl border border-slate-200 px-3 py-3 outline-none" />
          <input aria-label="Maximum price" type="number" min="0" value={filters.maxPrice} onChange={(event) => setFilters({ ...filters, maxPrice: event.target.value })} placeholder="Max ₹" className="rounded-xl border border-slate-200 px-3 py-3 outline-none" />
          <button className="flex items-center justify-center gap-2 rounded-xl bg-coral px-5 py-3 font-bold text-white"><Search size={18} /> Search</button>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-coral">What&apos;s on</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold">Upcoming events</h2>
          </div>
          <button type="button" onClick={() => { setFilters({ name: "", venue: "", category: "", minPrice: "", maxPrice: "" }); void loadEvents(); }} className="text-sm font-bold text-slate-500 hover:text-coral">Clear filters</button>
        </div>
        {error && <p role="alert" className="mt-8 rounded-2xl bg-red-50 p-4 text-red-700">{error}</p>}
        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((key) => <div key={key} className="h-96 animate-pulse rounded-[1.75rem] bg-slate-200" />)}</div>
        ) : events.length === 0 ? (
          <div className="mt-8 rounded-[2rem] border border-dashed border-slate-300 p-12 text-center text-slate-500">No upcoming events match these filters.</div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">{events.map((item) => <EventCard key={item.id} event={item} onBooked={loadEvents} />)}</div>
        )}
      </section>
    </div>
  );
}
