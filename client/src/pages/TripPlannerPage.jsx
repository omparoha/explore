import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Calendar,
  Users,
  Wallet,
  MapPin,
  Loader2,
  BookmarkCheck,
  Utensils,
  Sun,
  Moon,
  Luggage,
  Lightbulb,
  Info,
} from 'lucide-react';
import { aiApi, tripApi } from '../api/services';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BudgetCalculator from '../components/BudgetCalculator';
import { INTEREST_OPTIONS, TRAVEL_STYLES } from '../utils/constants';

export default function TripPlannerPage({ onOpenChat }) {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    destination: searchParams.get('destination') || 'Manali',
    startingLocation: user?.travelPreferences?.homeCity || 'Delhi',
    startDate: '',
    endDate: '',
    duration: 3,
    travellers: 2,
    budget: 12000,
    currency: user?.travelPreferences?.currency || 'INR',
    travelStyle: user?.travelPreferences?.travelStyle || 'Adventure & Nature',
    interests: user?.travelPreferences?.interests || ['Nature & Scenic Views', 'Local Street Food'],
    foodPreferences: user?.travelPreferences?.dietaryPreference || 'any',
    accommodationPreference: user?.travelPreferences?.accommodationPreference || 'mid-range',
  });

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [generatedPlan, setGeneratedPlan] = useState(null);
  const [expenses, setExpenses] = useState(null);

  const toggleInterest = (interest) => {
    setForm((prev) => {
      const exists = prev.interests.includes(interest);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((i) => i !== interest)
          : [...prev.interests, interest].slice(0, 8),
      };
    });
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setGenerating(true);
    try {
      const res = await aiApi.generateItinerary({
        ...form,
        duration: Number(form.duration),
        travellers: Number(form.travellers),
        budget: Number(form.budget),
      });
      const plan = res.data.itinerary;
      setGeneratedPlan(plan);
      setExpenses(plan.estimatedExpenses);
      addToast('Personalized AI itinerary ready!', 'success');
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Failed to generate itinerary. Ensure GEMINI_API_KEY is configured in server/.env.';
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveTrip = async () => {
    if (!isAuthenticated) {
      addToast('Please sign in to save this trip to your account.', 'info');
      navigate('/login');
      return;
    }
    if (!generatedPlan) return;

    setSaving(true);
    try {
      await tripApi.create({
        title: `${form.destination} (${form.duration} Days)`,
        destination: form.destination,
        startingLocation: form.startingLocation,
        travelDates: {
          startDate: form.startDate || null,
          endDate: form.endDate || null,
        },
        duration: Number(form.duration),
        travellers: Number(form.travellers),
        budget: {
          amount: Number(form.budget),
          currency: form.currency,
        },
        preferences: {
          travelStyle: form.travelStyle,
          interests: form.interests,
          foodPreferences: form.foodPreferences,
          accommodationPreference: form.accommodationPreference,
        },
        itinerary: {
          overview: generatedPlan.overview,
          days: generatedPlan.days,
          travelTips: generatedPlan.travelTips,
          packingSuggestions: generatedPlan.packingSuggestions,
          disclaimer: generatedPlan.disclaimer,
        },
        estimatedExpenses: expenses,
      });
      addToast('Trip saved to My Trips!', 'success');
      navigate('/trips');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not save trip', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Google Gemini Structured Trip Architect
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            AI Trip Planner
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure your destination, dates, budget, and preferences to generate a day-wise plan and adjustable cost estimate.
          </p>
        </div>

        {onOpenChat && (
          <button
            type="button"
            onClick={() => onOpenChat(form.destination)}
            className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-100 transition-colors cursor-pointer"
          >
            Ask AI Assistant about {form.destination || 'this trip'}
          </button>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Destination</label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={form.destination}
                  onChange={(e) => setForm({ ...form, destination: e.target.value })}
                  placeholder="e.g. Manali, Goa, Paris"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Starting City</label>
              <input
                type="text"
                value={form.startingLocation}
                onChange={(e) => setForm({ ...form, startingLocation: e.target.value })}
                placeholder="e.g. Delhi, Mumbai"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Start Date</label>
              <div className="relative mt-1.5">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">End Date</label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Days</label>
              <input
                type="number"
                min={1}
                max={30}
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Travellers</label>
              <div className="relative mt-1.5">
                <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={form.travellers}
                  onChange={(e) => setForm({ ...form, travellers: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Currency</label>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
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

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">Total Target Budget</label>
            <div className="relative mt-1.5">
              <Wallet className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="number"
                min={500}
                required
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm font-semibold focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Travel Style</label>
              <select
                value={form.travelStyle}
                onChange={(e) => setForm({ ...form, travelStyle: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {TRAVEL_STYLES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Stay Preference</label>
              <select
                value={form.accommodationPreference}
                onChange={(e) => setForm({ ...form, accommodationPreference: e.target.value })}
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
            <label className="block text-xs font-bold uppercase text-slate-500">Food Preference</label>
            <select
              value={form.foodPreferences}
              onChange={(e) => setForm({ ...form, foodPreferences: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            >
              <option value="any">Any / Local Specialties</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="non-vegetarian">Non-Vegetarian</option>
              <option value="halal">Halal</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
              Interests (Select up to 8)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((item) => {
                const selected = form.interests.includes(item);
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

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Crafting personalized itinerary...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate AI Itinerary
              </>
            )}
          </button>
        </form>

        {/* Output Panel */}
        <div className="lg:col-span-7 space-y-6">
          {!generatedPlan && !generating && (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <Sparkles className="mx-auto h-10 w-10 text-teal-600" />
              <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
                Your AI Itinerary Will Appear Here
              </h2>
              <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                Fill in your trip details on the left and click Generate AI Itinerary to build a structured day-by-day plan and interactive budget breakdown.
              </p>
            </div>
          )}

          {generating && (
            <div className="rounded-3xl border border-slate-200 bg-white p-8 space-y-4 animate-pulse">
              <div className="h-7 w-64 rounded bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-200" />
              <div className="h-40 rounded-2xl bg-slate-200" />
              <div className="h-40 rounded-2xl bg-slate-200" />
            </div>
          )}

          {generatedPlan && !generating && (
            <>
              {/* Overview & Save Header */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-semibold text-amber-800">
                      <Info className="h-3.5 w-3.5" />
                      AI-Generated Advisory Itinerary
                    </span>
                    <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
                      {form.destination} · {form.duration} Days
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveTrip}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkCheck className="h-4 w-4" />}
                    Save to My Trips
                  </button>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{generatedPlan.overview}</p>
                <p className="text-xs text-slate-400">{generatedPlan.disclaimer}</p>
              </div>

              {/* Interactive Budget Calculator */}
              {expenses && (
                <BudgetCalculator
                  expenses={expenses}
                  onChange={setExpenses}
                  targetBudget={Number(form.budget)}
                  travellers={Number(form.travellers)}
                  currency={form.currency}
                />
              )}

              {/* Day-by-Day Cards */}
              <div className="space-y-4">
                {generatedPlan.days?.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        Day {day.day}: {day.title}
                      </h3>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 text-sm">
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-600">
                          <Sun className="h-3.5 w-3.5" /> Morning
                        </p>
                        <ul className="mt-1.5 space-y-1 text-slate-600">
                          {day.morning?.map((item, idx) => <li key={idx}>• {item}</li>)}
                        </ul>
                      </div>

                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-teal-700">
                          <MapPin className="h-3.5 w-3.5" /> Places to Visit
                        </p>
                        <ul className="mt-1.5 space-y-1 text-slate-600">
                          {day.placesToVisit?.map((item, idx) => <li key={idx}>• {item}</li>)}
                        </ul>
                      </div>

                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">Afternoon</p>
                        <ul className="mt-1.5 space-y-1 text-slate-600">
                          {day.afternoon?.map((item, idx) => <li key={idx}>• {item}</li>)}
                        </ul>
                      </div>

                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-600">
                          <Moon className="h-3.5 w-3.5" /> Evening
                        </p>
                        <ul className="mt-1.5 space-y-1 text-slate-600">
                          {day.evening?.map((item, idx) => <li key={idx}>• {item}</li>)}
                        </ul>
                      </div>
                    </div>

                    <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                          <Utensils className="h-3.5 w-3.5 text-orange-600" /> Lunch:
                        </span>{' '}
                        <span className="text-slate-600">{day.lunch}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-700 inline-flex items-center gap-1">
                          <Utensils className="h-3.5 w-3.5 text-orange-600" /> Dinner:
                        </span>{' '}
                        <span className="text-slate-600">{day.dinner}</span>
                      </div>
                      {day.localFoodExperience && (
                        <div className="sm:col-span-2 text-slate-600">
                          <strong className="text-slate-700">Local food highlight:</strong> {day.localFoodExperience}
                        </div>
                      )}
                      {day.transportTips && (
                        <div className="sm:col-span-2 text-slate-600">
                          <strong className="text-slate-700">Transit note:</strong> {day.transportTips}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tips & Packing */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="flex items-center gap-2 font-bold text-slate-900">
                    <Lightbulb className="h-4 w-4 text-amber-500" />
                    Travel Tips
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {generatedPlan.travelTips?.map((tip, idx) => <li key={idx}>• {tip}</li>)}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h3 className="flex items-center gap-2 font-bold text-slate-900">
                    <Luggage className="h-4 w-4 text-teal-600" />
                    Packing Suggestions
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {generatedPlan.packingSuggestions?.map((item, idx) => <li key={idx}>• {item}</li>)}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
