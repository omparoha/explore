import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  CloudSun,
  Wind,
  Droplets,
  Sparkles,
  MessageSquare,
  Bookmark,
  Compass,
  Hotel,
  Utensils,
  Map as MapIcon,
  ExternalLink,
  Clock,
  Star,
  Filter,
  Info,
  Loader2,
} from 'lucide-react';
import {
  aiApi,
  attractionApi,
  destinationApi,
  hotelApi,
  restaurantApi,
  userApi,
  weatherApi,
} from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import InteractiveMap from '../components/InteractiveMap';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/Skeletons';
import { formatCurrency } from '../utils/formatters';

const ATTRACTION_FILTERS = [
  { id: 'all', label: 'All Places' },
  { id: 'historical', label: 'Historical' },
  { id: 'nature', label: 'Nature' },
  { id: 'museums', label: 'Museums' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'hidden_gems', label: 'Hidden Gems' },
];

const FOOD_FILTERS = [
  { id: 'all', label: 'All Dining' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'street_food', label: 'Street Food' },
];

export default function DestinationDetailsPage({ onOpenChat }) {
  const { name } = useParams();
  const destinationName = decodeURIComponent(name || '');
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState('');

  const [activeTab, setActiveTab] = useState('attractions');

  const [attractionCat, setAttractionCat] = useState('all');
  const [attractions, setAttractions] = useState({ items: [], attribution: '' });
  const [loadingAttractions, setLoadingAttractions] = useState(false);

  const [hotelFilters, setHotelFilters] = useState({
    category: 'all',
    minRating: '',
    maxPrice: '',
    facility: '',
    checkIn: '',
    checkOut: '',
  });
  const [hotels, setHotels] = useState({ items: [], notice: '', attribution: '', isDemo: false, inventoryMode: '' });
  const [loadingHotels, setLoadingHotels] = useState(false);

  const [foodFilter, setFoodFilter] = useState('all');
  const [restaurants, setRestaurants] = useState({ items: [], attribution: '' });
  const [loadingRestaurants, setLoadingRestaurants] = useState(false);

  const [aiFoodGuide, setAiFoodGuide] = useState(null);
  const [loadingFoodGuide, setLoadingFoodGuide] = useState(false);
  const [foodGuideError, setFoodGuideError] = useState('');

  const [savedRecord, setSavedRecord] = useState(null);

  const loadBaseData = useCallback(async () => {
    setLoadingOverview(true);
    setOverviewError('');
    try {
      const ovRes = await destinationApi.getOverview(destinationName);
      const ov = ovRes.data.overview;
      setOverview(ov);

      const lat = ov.coordinates?.lat;
      const lng = ov.coordinates?.lng;

      if (lat && lng) {
        weatherApi
          .getForecast({ destination: ov.name, lat, lng })
          .then((wRes) => setWeather(wRes.data.weather))
          .catch(() => {});
      }
    } catch (err) {
      setOverviewError(err.response?.data?.message || `Unable to load details for "${destinationName}".`);
    } finally {
      setLoadingOverview(false);
    }
  }, [destinationName]);

  useEffect(() => {
    setWeather(null);
    setAiFoodGuide(null);
    setFoodGuideError('');
    loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedRecord(null);
      return;
    }
    userApi
      .getSavedDestinations()
      .then((res) => {
        const match = (res?.data?.destinations || []).find(
          (d) => d.destination.toLowerCase() === destinationName.toLowerCase()
        );
        setSavedRecord(match || null);
      })
      .catch(() => {});
  }, [isAuthenticated, destinationName]);

  const loadAttractions = useCallback(async () => {
    if (!overview?.coordinates) return;
    setLoadingAttractions(true);
    try {
      const res = await attractionApi.discover({
        destination: overview.name,
        lat: overview.coordinates.lat,
        lng: overview.coordinates.lng,
        category: attractionCat,
      });
      setAttractions(res.data);
    } catch {
      setAttractions({ items: [], attribution: '' });
    } finally {
      setLoadingAttractions(false);
    }
  }, [overview, attractionCat]);

  const loadHotels = useCallback(async () => {
    if (!overview?.coordinates) return;
    setLoadingHotels(true);
    try {
      const res = await hotelApi.search({
        destination: overview.name,
        lat: overview.coordinates.lat,
        lng: overview.coordinates.lng,
        ...hotelFilters,
      });
      setHotels(res.data);
    } catch {
      setHotels({ items: [], notice: 'Unable to load hotel listings.', attribution: '', isDemo: false });
    } finally {
      setLoadingHotels(false);
    }
  }, [overview, hotelFilters]);

  const loadRestaurants = useCallback(async () => {
    if (!overview?.coordinates) return;
    setLoadingRestaurants(true);
    try {
      const res = await restaurantApi.discover({
        destination: overview.name,
        lat: overview.coordinates.lat,
        lng: overview.coordinates.lng,
        filter: foodFilter,
      });
      setRestaurants(res.data);
    } catch {
      setRestaurants({ items: [], attribution: '' });
    } finally {
      setLoadingRestaurants(false);
    }
  }, [overview, foodFilter]);

  useEffect(() => {
    if (overview?.coordinates) {
      loadAttractions();
    }
  }, [overview, loadAttractions]);

  useEffect(() => {
    if (overview?.coordinates) {
      loadHotels();
    }
  }, [overview, loadHotels]);

  useEffect(() => {
    if (overview?.coordinates) {
      loadRestaurants();
    }
  }, [overview, loadRestaurants]);

  const handleLoadAiFoodGuide = async () => {
    setLoadingFoodGuide(true);
    setFoodGuideError('');
    try {
      const res = await aiApi.getFoodGuide(overview?.name || destinationName);
      setAiFoodGuide(res.data.foodGuide);
    } catch (err) {
      setFoodGuideError(
        err.response?.data?.message || 'Unable to generate AI culinary guide. Ensure GEMINI_API_KEY is configured.'
      );
    } finally {
      setLoadingFoodGuide(false);
    }
  };

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      addToast('Sign in to save destinations to your profile.', 'info');
      return;
    }
    try {
      if (savedRecord) {
        await userApi.removeSavedDestination(savedRecord._id);
        setSavedRecord(null);
        addToast('Removed from saved destinations.', 'info');
      } else {
        const res = await userApi.saveDestination({
          destination: overview?.name || destinationName,
          country: overview?.country || '',
          image: overview?.images?.[0]?.url || '',
          notes: overview?.summary?.slice(0, 220) || '',
        });
        setSavedRecord(res.data.savedDestination);
        addToast(`Saved ${overview?.name || destinationName}!`, 'success');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not save destination', 'error');
    }
  };

  if (loadingOverview) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="h-72 rounded-3xl bg-slate-200 animate-pulse" />
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  if (overviewError || !overview) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState title="Destination not found" message={overviewError} onRetry={loadBaseData} />
      </div>
    );
  }

  const heroImg =
    overview.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80';

  return (
    <div className="bg-slate-50 pb-16">
      {/* Hero Banner */}
      <section className="relative bg-slate-950 text-white">
        <div className="absolute inset-0">
          <img src={heroImg} alt={overview.name} className="h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300 backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5" />
                {overview.tag} {overview.country ? `· ${overview.country}` : ''}
              </span>
              <h1 className="mt-3 font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
                {overview.name}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                {overview.summary}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-teal-300" />
                  Best time: {overview.bestTimeToVisit}
                </span>
                {overview.coordinates && (
                  <span>
                    Coordinates: {overview.coordinates.lat.toFixed(3)}, {overview.coordinates.lng.toFixed(3)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleToggleSave}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  savedRecord
                    ? 'bg-teal-500 text-slate-950'
                    : 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Bookmark className="h-4 w-4" fill={savedRecord ? 'currentColor' : 'none'} />
                {savedRecord ? 'Saved' : 'Save'}
              </button>

              {onOpenChat && (
                <button
                  type="button"
                  onClick={() => onOpenChat(overview.name)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 text-teal-300" />
                  Ask AI
                </button>
              )}

              <Link
                to={`/planner?destination=${encodeURIComponent(overview.name)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-400 transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Plan AI Itinerary
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-8">
        {/* Live Weather Widget */}
        {weather && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                  <CloudSun className="h-4 w-4" />
                  Live Weather &amp; 7-Day Forecast
                </div>
                {weather.available && weather.current ? (
                  <div className="mt-2 flex flex-wrap items-center gap-6">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-4xl font-extrabold text-slate-900">
                        {Math.round(weather.current.temperature)}°C
                      </span>
                      <span className="text-sm font-semibold text-slate-600">
                        {weather.current.condition}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Droplets className="h-4 w-4 text-sky-600" />
                        Humidity: {weather.current.humidity}%
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wind className="h-4 w-4 text-teal-600" />
                        Wind: {weather.current.windSpeed} km/h
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-500">Live weather data is currently unavailable.</p>
                )}

                {weather.suggestions?.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-slate-600">
                    {weather.suggestions.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                )}
              </div>

              {weather.daily?.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                  {weather.daily.slice(0, 7).map((day) => (
                    <div
                      key={day.date}
                      className="rounded-xl border border-slate-200/80 bg-slate-50 p-2.5 text-center"
                    >
                      <p className="text-[11px] font-semibold text-slate-500">
                        {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </p>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
                      </p>
                      <p className="mt-0.5 text-[10px] text-slate-500 truncate" title={day.condition}>
                        {day.condition}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="mt-4 text-[11px] text-slate-400">
              Weather data via{' '}
              <a href={weather.attribution?.url} target="_blank" rel="noreferrer" className="underline">
                {weather.attribution?.provider}
              </a>{' '}
              ({weather.attribution?.license})
            </p>
          </section>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'attractions', label: 'Attractions & Gems', icon: Compass, count: attractions.items?.length },
            { id: 'hotels', label: 'Hotels & Stays', icon: Hotel, count: hotels.items?.length },
            { id: 'food', label: 'Food & Restaurants', icon: Utensils, count: restaurants.items?.length },
            { id: 'map', label: 'Interactive Map', icon: MapIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {typeof tab.count === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Attractions */}
        {activeTab === 'attractions' && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {ATTRACTION_FILTERS.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAttractionCat(cat.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      attractionCat === cat.id
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
              {attractions.attribution && (
                <span className="text-xs text-slate-500">{attractions.attribution}</span>
              )}
            </div>

            {loadingAttractions ? (
              <CardGridSkeleton count={6} />
            ) : attractions.items?.length === 0 ? (
              <EmptyState
                title="No attractions found for this filter"
                message="Try switching back to All Places or exploring another category."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {attractions.items.map((place) => (
                  <div
                    key={place.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-md bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
                          {place.category}
                        </span>
                        {place.rating && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {place.rating}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-slate-900">{place.name}</h3>
                      <p className="mt-1 text-xs text-slate-500">{place.address}</p>
                      <p className="mt-2.5 text-sm text-slate-600 line-clamp-2">{place.description}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <div className="flex items-center gap-3">
                        {place.distanceKm !== null && <span>{place.distanceKm} km from center</span>}
                        {place.openingHours && (
                          <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
                            <Clock className="h-3.5 w-3.5" />
                            {place.openingHours}
                          </span>
                        )}
                      </div>
                      {place.website && (
                        <a
                          href={place.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                        >
                          Website
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 2: Hotels */}
        {activeTab === 'hotels' && (
          <section className="space-y-5">
            {/* Provenance / Inventory Notice */}
            {hotels.notice && (
              <div
                className={`flex items-start gap-3 rounded-2xl border p-4 text-xs sm:text-sm ${
                  hotels.isDemo
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-sky-200 bg-sky-50 text-sky-900'
                }`}
              >
                <Info className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{hotels.notice}</p>
                  {hotels.attribution && (
                    <p className="mt-0.5 text-xs opacity-80">{hotels.attribution}</p>
                  )}
                </div>
              </div>
            )}

            {/* Hotel Filters */}
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500">Category</label>
                <select
                  value={hotelFilters.category}
                  onChange={(e) => setHotelFilters((p) => ({ ...p, category: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="all">All Stays</option>
                  <option value="hotel">Hotels</option>
                  <option value="resort">Resorts</option>
                  <option value="hostel">Hostels</option>
                  <option value="guest">Guest Houses</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500">Min Rating</label>
                <select
                  value={hotelFilters.minRating}
                  onChange={(e) => setHotelFilters((p) => ({ ...p, minRating: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">Any Rating</option>
                  <option value="3">3+ Stars</option>
                  <option value="4">4+ Stars</option>
                  <option value="4.5">4.5+ Stars</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500">Facility</label>
                <input
                  type="text"
                  value={hotelFilters.facility}
                  onChange={(e) => setHotelFilters((p) => ({ ...p, facility: e.target.value }))}
                  placeholder="e.g. WiFi, Pool"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500">Check-in (Live rates)</label>
                <input
                  type="date"
                  value={hotelFilters.checkIn}
                  onChange={(e) => setHotelFilters((p) => ({ ...p, checkIn: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500">Check-out</label>
                <input
                  type="date"
                  value={hotelFilters.checkOut}
                  onChange={(e) => setHotelFilters((p) => ({ ...p, checkOut: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {loadingHotels ? (
              <CardGridSkeleton count={6} />
            ) : hotels.items?.length === 0 ? (
              <EmptyState
                title="No matching properties found"
                message="Try clearing your facility or category filters to view more accommodations."
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {hotels.items.map((hotel) => (
                  <div
                    key={hotel.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {hotel.image && (
                      <img src={hotel.image} alt={hotel.name} loading="lazy" className="h-44 w-full object-cover" />
                    )}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-bold capitalize text-indigo-700">
                            {hotel.category}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              hotel.inventoryMode === 'live_rates'
                                ? 'bg-emerald-100 text-emerald-800'
                                : hotel.inventoryMode === 'demo_sample'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {hotel.inventoryMode === 'live_rates'
                              ? 'Live Rate'
                              : hotel.inventoryMode === 'demo_sample'
                              ? 'Demo Sample'
                              : 'Discovery'}
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-bold text-slate-900">{hotel.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">{hotel.address}</p>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                          {hotel.rating && (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {hotel.rating}
                              {hotel.reviewCount ? ` (${hotel.reviewCount})` : ''}
                            </span>
                          )}
                          {hotel.distanceKm !== null && (
                            <span className="text-slate-500">{hotel.distanceKm} km from center</span>
                          )}
                        </div>

                        {hotel.facilities?.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {hotel.facilities.slice(0, 5).map((f) => (
                              <span
                                key={f}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <div>
                          {hotel.pricePerNight !== null ? (
                            <p className="text-sm font-bold text-slate-900">
                              {formatCurrency(hotel.pricePerNight, hotel.currency || 'USD')}
                              <span className="text-xs font-normal text-slate-500"> / night</span>
                            </p>
                          ) : (
                            <p className="text-xs font-medium text-slate-500">
                              Price not supplied by discovery source
                            </p>
                          )}
                        </div>

                        {hotel.bookingUrl && (
                          <a
                            href={hotel.bookingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                          >
                            Visit Site
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Tab 3: Regional Food & Restaurants */}
        {activeTab === 'food' && (
          <section className="space-y-8">
            {/* AI Culinary Guide */}
            <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-amber-50/50 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI-Generated Culinary Guide (Not Live Restaurant Inventory)
                  </span>
                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
                    Famous Regional Dishes &amp; Food Culture in {overview.name}
                  </h2>
                </div>

                {!aiFoodGuide && (
                  <button
                    type="button"
                    onClick={handleLoadAiFoodGuide}
                    disabled={loadingFoodGuide}
                    className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {loadingFoodGuide ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating Guide...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Explain Local Dishes with Gemini AI
                      </>
                    )}
                  </button>
                )}
              </div>

              {foodGuideError && (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {foodGuideError}
                </p>
              )}

              {aiFoodGuide && (
                <div className="mt-5 space-y-5">
                  <p className="text-sm text-slate-700 leading-relaxed">{aiFoodGuide.summary}</p>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {aiFoodGuide.famousDishes?.map((dish) => (
                      <div key={dish.name} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-bold text-slate-900">{dish.name}</h3>
                          <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
                            {dish.dietaryType}
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">{dish.description}</p>
                        <p className="mt-2 text-xs text-slate-500">
                          <strong className="text-slate-700">Key ingredients:</strong>{' '}
                          {dish.ingredients?.join(', ')}
                        </p>
                        <p className="mt-1.5 text-xs text-teal-800">{dish.culturalSignificance}</p>
                        {dish.approximateCost && (
                          <p className="mt-2 text-[11px] font-medium text-slate-500">
                            Approx. cost: {dish.approximateCost}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">{aiFoodGuide.disclaimer}</p>
                </div>
              )}
            </div>

            {/* Live Restaurant Discovery */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    Local Restaurants, Cafes &amp; Street Food
                  </h2>
                  {restaurants.attribution && (
                    <p className="text-xs text-slate-500">{restaurants.attribution}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-slate-400" />
                  {FOOD_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFoodFilter(f.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        foodFilter === f.id
                          ? 'bg-orange-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingRestaurants ? (
                <CardGridSkeleton count={6} />
              ) : restaurants.items?.length === 0 ? (
                <EmptyState
                  title="No restaurants found for this filter"
                  message="Try switching back to All Dining."
                />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {restaurants.items.map((rest) => (
                    <div
                      key={rest.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                            {rest.type}
                          </span>
                          {rest.rating && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {rest.rating}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-base font-bold text-slate-900">{rest.name}</h3>
                        <p className="mt-1 text-xs font-medium text-teal-700">{rest.cuisine}</p>
                        <p className="mt-1 text-xs text-slate-500">{rest.address}</p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span>
                          {rest.distanceKm !== null ? `${rest.distanceKm} km from center` : rest.source}
                        </span>
                        {rest.website && (
                          <a
                            href={rest.website}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                          >
                            Website
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 4: Interactive Map */}
        {activeTab === 'map' && (
          <InteractiveMap
            center={overview.coordinates}
            destinationName={overview.name}
            attractions={attractions.items || []}
            hotels={hotels.items || []}
            restaurants={restaurants.items || []}
            height="540px"
          />
        )}
      </div>
    </div>
  );
}
