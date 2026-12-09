import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Trash2,
  Edit3,
  Save,
  X,
  Sparkles,
  ExternalLink,
  Users,
  Sun,
  Moon,
  MapPin,
} from 'lucide-react';
import { tripApi } from '../api/services';
import { useToast } from '../context/ToastContext';
import BudgetCalculator from '../components/BudgetCalculator';
import { EmptyState, ErrorState, ListSkeleton } from '../components/Skeletons';
import { formatCurrency, formatDateRange } from '../utils/formatters';

export default function MyTripsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedIdParam = searchParams.get('tripId');
  const { addToast } = useToast();

  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editExpenses, setEditExpenses] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchTrips = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await tripApi.list();
      const list = res.data.trips || [];
      setTrips(list);
      if (list.length > 0) {
        const match = selectedIdParam ? list.find((t) => t._id === selectedIdParam) : list[0];
        setSelectedTrip(match || list[0]);
      } else {
        setSelectedTrip(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load saved trips.');
    } finally {
      setLoading(false);
    }
  }, [selectedIdParam]);

  useEffect(() => {
    fetchTrips();
  }, [fetchTrips]);

  const startEditing = (trip) => {
    setEditTitle(trip.title || `${trip.destination} (${trip.duration} Days)`);
    setEditNotes(trip.notes || '');
    setEditExpenses(
      trip.estimatedExpenses || {
        accommodation: 0,
        food: 0,
        transportation: 0,
        activities: 0,
        miscellaneous: 0,
        total: 0,
        currency: trip.budget?.currency || 'INR',
      }
    );
    setEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedTrip) return;
    setSaving(true);
    try {
      const res = await tripApi.update(selectedTrip._id, {
        title: editTitle.trim(),
        notes: editNotes,
        estimatedExpenses: editExpenses,
      });
      const updated = res.data.trip;
      setTrips((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      setSelectedTrip(updated);
      setEditing(false);
      addToast('Trip changes saved!', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update trip', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTrip = async (tripId) => {
    try {
      await tripApi.remove(tripId);
      const remaining = trips.filter((t) => t._id !== tripId);
      setTrips(remaining);
      if (selectedTrip?._id === tripId) {
        setSelectedTrip(remaining[0] || null);
        setEditing(false);
      }
      addToast('Trip deleted.', 'info');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete trip', 'error');
    }
  };

  const selectTrip = (trip) => {
    setSelectedTrip(trip);
    setEditing(false);
    setSearchParams({ tripId: trip._id });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">My Trips</h1>
          <p className="mt-1 text-sm text-slate-600">
            Reopen your AI-generated itineraries, edit notes, or tune expense estimates.
          </p>
        </div>
        <Link
          to="/planner"
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition-colors"
        >
          <Sparkles className="h-4 w-4" />
          Plan New Trip
        </Link>
      </div>

      {loading ? (
        <ListSkeleton count={4} />
      ) : error ? (
        <ErrorState title="Could not load trips" message={error} onRetry={fetchTrips} />
      ) : trips.length === 0 ? (
        <EmptyState
          title="You have no saved trips yet"
          message="Generate an itinerary in the AI Trip Planner and save it here to access anytime."
          action={
            <Link
              to="/planner"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Sparkles className="h-4 w-4" />
              Open AI Trip Planner
            </Link>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Trip List Sidebar */}
          <div className="lg:col-span-4 space-y-3">
            {trips.map((trip) => {
              const active = selectedTrip?._id === trip._id;
              return (
                <div
                  key={trip._id}
                  onClick={() => selectTrip(trip)}
                  className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                    active
                      ? 'border-teal-600 bg-teal-50/60 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        {trip.title || `${trip.destination} (${trip.duration} Days)`}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {trip.destination} · {trip.duration} days · {trip.travellers} travellers
                      </p>
                    </div>
                    <Briefcase className={`h-4 w-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {formatDateRange(trip.travelDates?.startDate, trip.travelDates?.endDate)}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(
                        trip.estimatedExpenses?.total || trip.budget?.amount || 0,
                        trip.budget?.currency || 'INR'
                      )}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Trip Detail */}
          {selectedTrip && (
            <div className="lg:col-span-8 space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-[200px]">
                    {editing ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 font-display text-xl font-bold text-slate-900"
                      />
                    ) : (
                      <h2 className="font-display text-2xl font-extrabold text-slate-900">
                        {selectedTrip.title || selectedTrip.destination}
                      </h2>
                    )}
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-teal-600" />
                        {selectedTrip.startingLocation
                          ? `${selectedTrip.startingLocation} → ${selectedTrip.destination}`
                          : selectedTrip.destination}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {selectedTrip.travellers} travellers
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDateRange(selectedTrip.travelDates?.startDate, selectedTrip.travelDates?.endDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/destinations/${encodeURIComponent(selectedTrip.destination)}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Destination Guide
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    {editing ? (
                      <>
                        <button
                          type="button"
                          onClick={handleSaveEdit}
                          disabled={saving}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditing(selectedTrip)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit Trip
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteTrip(selectedTrip._id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                {selectedTrip.itinerary?.overview && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedTrip.itinerary.overview}
                  </p>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Trip Notes</label>
                  {editing ? (
                    <textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Add personal booking confirmations, train numbers, or reminders..."
                      className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 text-sm"
                    />
                  ) : (
                    <p className="mt-1 text-sm text-slate-600">
                      {selectedTrip.notes || 'No personal notes added yet.'}
                    </p>
                  )}
                </div>
              </div>

              <BudgetCalculator
                expenses={editing ? editExpenses : selectedTrip.estimatedExpenses}
                onChange={setEditExpenses}
                readOnly={!editing}
                targetBudget={selectedTrip.budget?.amount || 0}
                travellers={selectedTrip.travellers}
                currency={selectedTrip.budget?.currency || 'INR'}
              />

              {selectedTrip.itinerary?.days?.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-display text-xl font-bold text-slate-900">Saved Itinerary</h3>
                  {selectedTrip.itinerary.days.map((day) => (
                    <div key={day.day} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                      <h4 className="font-bold text-slate-900">
                        Day {day.day}: {day.title}
                      </h4>
                      <div className="grid gap-3 sm:grid-cols-2 text-xs text-slate-600">
                        <div>
                          <span className="inline-flex items-center gap-1 font-bold text-amber-600 uppercase">
                            <Sun className="h-3.5 w-3.5" /> Morning
                          </span>
                          <ul className="mt-1 space-y-0.5">
                            {day.morning?.map((item, i) => <li key={i}>• {item}</li>)}
                          </ul>
                        </div>
                        <div>
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-600 uppercase">
                            <Moon className="h-3.5 w-3.5" /> Evening
                          </span>
                          <ul className="mt-1 space-y-0.5">
                            {day.evening?.map((item, i) => <li key={i}>• {item}</li>)}
                          </ul>
                        </div>
                      </div>
                      {(day.lunch || day.dinner) && (
                        <p className="text-xs text-slate-500 border-t border-slate-100 pt-2">
                          <strong>Meals:</strong> {day.lunch} {day.dinner ? `· ${day.dinner}` : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
