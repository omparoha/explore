import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  MessageSquare,
  History,
  Briefcase,
  ArrowRight,
  MapPin,
  Clock,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { destinationApi, tripApi, userApi } from '../api/services';
import { useDebounce } from '../hooks/useDebounce';
import DestinationCard from '../components/DestinationCard';
import { CardGridSkeleton, EmptyState, ListSkeleton } from '../components/Skeletons';
import { POPULAR_DESTINATIONS, TRAVEL_EXPERIENCES } from '../utils/constants';
import { formatCurrency, formatDateRange } from '../utils/formatters';

export default function DashboardPage({ onOpenChat }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 350);
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);

  const [popular, setPopular] = useState(POPULAR_DESTINATIONS);
  const [savedDestinations, setSavedDestinations] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('explore_recent_searches') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      try {
        const [popRes, tripsRes, savedRes] = await Promise.allSettled([
          destinationApi.getPopular(),
          tripApi.list(),
          userApi.getSavedDestinations(),
        ]);
        if (!active) return;

        if (popRes.status === 'fulfilled' && Array.isArray(popRes.value?.data?.destinations)) {
          setPopular(popRes.value.data.destinations);
        }
        if (tripsRes.status === 'fulfilled' && Array.isArray(tripsRes.value?.data?.trips)) {
          setTrips(tripsRes.value.data.trips);
        }
        if (savedRes.status === 'fulfilled' && Array.isArray(savedRes.value?.data?.destinations)) {
          setSavedDestinations(savedRes.value.data.destinations);
        }
      } finally {
        if (active) setLoadingTrips(false);
      }
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    async function searchPlaces() {
      setSearching(true);
      try {
        const res = await destinationApi.search(debouncedQuery.trim());
        if (active) {
          setSuggestions(res?.data?.results || []);
        }
      } catch {
        if (active) setSuggestions([]);
      } finally {
        if (active) setSearching(false);
      }
    }
    searchPlaces();
    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  const recordAndNavigate = (destName) => {
    const clean = destName.trim();
    if (!clean) return;
    const updated = [clean, ...recentSearches.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(updated);
    localStorage.setItem('explore_recent_searches', JSON.stringify(updated));
    navigate(`/destinations/${encodeURIComponent(clean)}`);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    recordAndNavigate(query);
  };

  const handleToggleSave = async (dest) => {
    const existing = savedDestinations.find(
      (item) => item.destination.toLowerCase() === dest.name.toLowerCase()
    );
    try {
      if (existing) {
        await userApi.removeSavedDestination(existing._id);
        setSavedDestinations((prev) => prev.filter((item) => item._id !== existing._id));
        addToast(`Removed ${dest.name} from saved destinations`, 'info');
      } else {
        const res = await userApi.saveDestination({
          destination: dest.name,
          country: dest.country || '',
          image: dest.image || '',
          notes: dest.summary || '',
        });
        if (res?.data?.savedDestination) {
          setSavedDestinations((prev) => [res.data.savedDestination, ...prev]);
        }
        addToast(`Saved ${dest.name} to your collection!`, 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update saved destinations', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
      {/* Welcome Banner + Search */}
      <section className="relative overflow-visible rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-6 sm:p-10 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
              Welcome back
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold">
              Where to next, {user?.name?.split(' ')[0] || 'Traveler'}?
            </h1>
            <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-2xl">
              Search any city for live weather, local food, attractions, hotels, and maps — or launch the AI Trip Planner.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/planner"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-teal-400 transition-colors"
            >
              <Sparkles className="h-4 w-4" />
              New AI Trip
            </Link>
            {onOpenChat && (
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <MessageSquare className="h-4 w-4 text-teal-300" />
                Ask AI Assistant
              </button>
            )}
          </div>
        </div>

        {/* Debounced Search Box */}
        <div className="relative mt-7 max-w-2xl">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search destination (e.g., Manali, Goa, Jaipur, Tokyo...)"
                className="w-full rounded-xl bg-white py-3.5 pl-11 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-coral-500 px-5 py-3.5 text-sm font-bold text-white hover:bg-coral-600 transition-colors cursor-pointer"
            >
              Explore
            </button>
          </form>

          {(searching || suggestions.length > 0) && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-xl">
              {searching ? (
                <div className="p-4 text-sm text-slate-500">Searching destinations...</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {suggestions.map((item, idx) => (
                    <li key={`${item.name}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => recordAndNavigate(item.name)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-teal-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <MapPin className="h-4 w-4 text-teal-600 shrink-0" />
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                            <p className="text-xs text-slate-500 truncate max-w-md">{item.displayName}</p>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Recently Searched */}
        {recentSearches.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <History className="h-3.5 w-3.5" />
              Recent:
            </span>
            {recentSearches.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => recordAndNavigate(city)}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-medium text-slate-100 hover:bg-white/20 transition-colors cursor-pointer"
              >
                {city}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Saved Trips Snapshot */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Your Saved Trips</h2>
            <p className="text-sm text-slate-500">Reopen, edit, or adjust budgets on your AI itineraries.</p>
          </div>
          <Link
            to="/trips"
            className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            View all trips
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingTrips ? (
          <ListSkeleton count={2} />
        ) : trips.length === 0 ? (
          <EmptyState
            title="No saved trips yet"
            message="Use the Gemini AI Trip Planner to generate a day-by-day itinerary and save it to your account."
            action={
              <Link
                to="/planner"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Plan Your First Trip
              </Link>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {trips.slice(0, 3).map((trip) => (
              <Link
                key={trip._id}
                to={`/trips?tripId=${trip._id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      {trip.destination}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      From {trip.startingLocation || 'Flexible'} · {trip.duration} days · {trip.travellers} travellers
                    </p>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <Briefcase className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {formatDateRange(trip.travelDates?.startDate, trip.travelDates?.endDate)}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(trip.budget?.amount || trip.estimatedExpenses?.total || 0, trip.budget?.currency || 'INR')}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Popular Destinations */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Popular Destinations</h2>
            <p className="text-sm text-slate-500">Bookmark destinations or open full real-time city guides.</p>
          </div>
        </div>
        {popular.length === 0 ? (
          <CardGridSkeleton count={3} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((dest) => (
              <DestinationCard
                key={dest.name}
                destination={dest}
                onSave={handleToggleSave}
                isSaved={savedDestinations.some(
                  (s) => s.destination.toLowerCase() === dest.name.toLowerCase()
                )}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recommended Travel Experiences */}
      <section>
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">Recommended Experiences</h2>
          <p className="text-sm text-slate-500">Explore signature activities and culinary walks by destination.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRAVEL_EXPERIENCES.map((exp) => (
            <button
              key={exp.title}
              type="button"
              onClick={() => recordAndNavigate(exp.location.split(',')[0])}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
            >
              <div className="relative h-40 overflow-hidden">
                <img
                  src={exp.image}
                  alt={exp.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800">
                  {exp.category}
                </span>
              </div>
              <div className="p-4">
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                  {exp.title}
                </h3>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{exp.location}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {exp.duration}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
