import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Save, Trash2, MapPin, Loader2, Settings } from 'lucide-react';
import { userApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { INTEREST_OPTIONS, TRAVEL_STYLES } from '../utils/constants';
import { EmptyState } from '../components/Skeletons';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [prefs, setPrefs] = useState({
    travelStyle: user?.travelPreferences?.travelStyle || 'Adventure & Nature',
    interests: user?.travelPreferences?.interests || [],
    dietaryPreference: user?.travelPreferences?.dietaryPreference || 'any',
    accommodationPreference: user?.travelPreferences?.accommodationPreference || 'mid-range',
    currency: user?.travelPreferences?.currency || 'INR',
    homeCity: user?.travelPreferences?.homeCity || '',
  });
  const [saving, setSaving] = useState(false);

  const [savedDestinations, setSavedDestinations] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  useEffect(() => {
    userApi
      .getSavedDestinations()
      .then((res) => setSavedDestinations(res.data.destinations || []))
      .catch(() => {})
      .finally(() => setLoadingSaved(false));
  }, []);

  const toggleInterest = (interest) => {
    setPrefs((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest],
      };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userApi.updateProfile({
        name: name.trim(),
        travelPreferences: prefs,
      });
      updateUserState(res.data.user);
      addToast('Profile and travel preferences updated!', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSaved = async (id) => {
    try {
      await userApi.removeSavedDestination(id);
      setSavedDestinations((prev) => prev.filter((item) => item._id !== id));
      addToast('Destination removed.', 'info');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not remove destination', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-slate-900">Traveler Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Customize your default travel preferences to personalize AI itineraries and assistant replies.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Account & Preferences Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white">
              {user?.name?.[0]?.toUpperCase() || <User className="h-5 w-5" />}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">{user?.name}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Home / Departure City</label>
              <input
                type="text"
                value={prefs.homeCity}
                onChange={(e) => setPrefs({ ...prefs, homeCity: e.target.value })}
                placeholder="e.g. Mumbai, London"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Preferred Travel Style</label>
              <select
                value={prefs.travelStyle}
                onChange={(e) => setPrefs({ ...prefs, travelStyle: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {TRAVEL_STYLES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Default Currency</label>
              <select
                value={prefs.currency}
                onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED</option>
                <option value="JPY">JPY (¥)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Dietary Preference</label>
              <select
                value={prefs.dietaryPreference}
                onChange={(e) => setPrefs({ ...prefs, dietaryPreference: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="any">Any / No Restriction</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
                <option value="non-vegetarian">Non-Vegetarian</option>
                <option value="halal">Halal</option>
                <option value="gluten-free">Gluten-Free</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Stay Tier</label>
              <select
                value={prefs.accommodationPreference}
                onChange={(e) => setPrefs({ ...prefs, accommodationPreference: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                <option value="budget">Budget / Hostels</option>
                <option value="mid-range">Mid-Range Hotels</option>
                <option value="boutique">Boutique Stays</option>
                <option value="luxury">Luxury Resorts</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
              Travel Interests
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((item) => {
                const selected = prefs.interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Profile &amp; Preferences
          </button>
        </form>

        {/* Saved Destinations */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
              <Settings className="h-5 w-5 text-teal-600" />
              Saved Destinations
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {savedDestinations.length}
            </span>
          </div>

          {loadingSaved ? (
            <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />
          ) : savedDestinations.length === 0 ? (
            <EmptyState
              title="No saved destinations"
              message="Bookmark places from the Dashboard or Destination Guide to see them here."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {savedDestinations.map((dest) => (
                <li key={dest._id} className="flex items-center justify-between gap-3 py-3">
                  <Link
                    to={`/destinations/${encodeURIComponent(dest.destination)}`}
                    className="flex items-center gap-3 group min-w-0"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 group-hover:text-teal-700 truncate">
                        {dest.destination}
                      </p>
                      {dest.country && <p className="text-xs text-slate-500">{dest.country}</p>}
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleRemoveSaved(dest._id)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                    title="Remove destination"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
