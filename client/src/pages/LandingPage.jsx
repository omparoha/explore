import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  MapPin,
  Hotel,
  Utensils,
  CloudSun,
  Calculator,
  MessageSquare,
  ArrowRight,
  Compass,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import DestinationCard from '../components/DestinationCard';
import {
  POPULAR_DESTINATIONS,
  TRAVEL_EXPERIENCES,
  DEMO_TESTIMONIALS,
} from '../utils/constants';

export default function LandingPage({ onOpenChat }) {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    navigate(`/destinations/${encodeURIComponent(trimmed)}`);
  };

  const quickChips = ['Manali', 'Goa', 'Jaipur', 'Paris', 'Dubai', 'Kyoto'];

  const features = [
    {
      icon: Sparkles,
      title: 'Gemini AI Day-Wise Itineraries',
      desc: 'Generate structured morning-to-evening schedules tailored to your group size, dates, budget, and travel style.',
    },
    {
      icon: Hotel,
      title: 'Transparent Hotel Discovery',
      desc: 'Modular hotel search powered by live providers with clear labelling separating discovery listings from bookable inventory.',
    },
    {
      icon: Utensils,
      title: 'Regional Food & Restaurant Explorer',
      desc: 'Verified local restaurant spots paired with AI culinary guides explaining regional dishes, ingredients, and street food.',
    },
    {
      icon: CloudSun,
      title: 'Real-Time Weather & Forecasts',
      desc: 'Live Open-Meteo temperature, conditions, and trip-date forecasts with practical weather-smart packing tips.',
    },
    {
      icon: MapPin,
      title: 'Interactive Exploration Maps',
      desc: 'Explore hotels, restaurants, and tourist attractions on an interactive map with instant directions.',
    },
    {
      icon: Calculator,
      title: 'Interactive Budget Calculator',
      desc: 'Adjust stay, food, transit, and activity estimates in real time and compare per-person costs.',
    },
  ];

  const steps = [
    {
      step: '01',
      title: 'Pick a Destination',
      desc: 'Search any city or region to inspect live weather, attractions, regional cuisine, and neighborhood hotels.',
    },
    {
      step: '02',
      title: 'Customize with AI',
      desc: 'Enter your starting city, travel dates, budget, and interests — Gemini crafts a validated JSON itinerary.',
    },
    {
      step: '03',
      title: 'Refine, Budget & Save',
      desc: 'Tune category budgets, chat with the AI travel assistant, explore map pins, and save trips to your account.',
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1920&q=80"
            alt="Scenic mountain road trip landscape"
            className="h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/60 to-slate-950" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-4 py-1.5 text-xs font-semibold text-teal-300 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5" />
              EXPLORE · Your AI-Powered Personal Travel Companion
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.1]">
              Plan smarter journeys with{' '}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-300 to-amber-200 bg-clip-text text-transparent">
                real-world data &amp; AI
              </span>
            </h1>

            <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed">
              Discover attractions, regional street food, verified local spots, live weather forecasts,
              and personalized Gemini AI itineraries — all in one modern travel workspace.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleSearch}
              className="mt-9 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-xl shadow-2xl"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Where do you want to go? (e.g., Manali, Goa, Jaipur, Paris...)"
                  className="w-full rounded-xl bg-white/95 py-3.5 pl-11 pr-4 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg hover:bg-teal-400 transition-colors cursor-pointer"
              >
                Explore Destination
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-400">Popular searches:</span>
              {quickChips.map((city) => (
                <Link
                  key={city}
                  to={`/destinations/${encodeURIComponent(city)}`}
                  className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-medium text-slate-200 hover:bg-white/15 transition-colors"
                >
                  {city}
                </Link>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/planner"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow hover:bg-slate-100 transition-colors"
              >
                <Sparkles className="h-4 w-4 text-teal-600" />
                Build AI Itinerary
              </Link>
              {onOpenChat && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4 text-teal-300" />
                  Ask AI Travel Assistant
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section id="destinations" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Curated Destinations
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              Popular places to explore
            </h2>
            <p className="mt-2 text-slate-600 max-w-xl">
              Jump directly into live destination guides with attractions, hotels, local food, weather, and interactive maps.
            </p>
          </div>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
          >
            Create custom itinerary
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_DESTINATIONS.map((dest) => (
            <DestinationCard key={dest.name} destination={dest} />
          ))}
        </div>
      </section>

      {/* How Explore Works */}
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              How Explore Works
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
              From inspiration to a complete plan in minutes
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-7 transition-shadow hover:shadow-md"
              >
                <span className="font-display text-4xl font-extrabold text-teal-600/25">
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Platform Capabilities
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900">
            Everything a modern traveler needs
          </h2>
          <p className="mt-3 text-slate-600">
            Built with transparent data sourcing — real weather, real geography, and structured Gemini AI planning.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition-all hover:border-teal-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Popular Travel Experiences */}
      <section className="bg-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                Curated Experiences
              </span>
              <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
                Popular travel experiences
              </h2>
            </div>
            <Link
              to="/planner"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-300 hover:text-teal-200"
            >
              Add experiences to your trip
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TRAVEL_EXPERIENCES.map((exp) => (
              <Link
                key={exp.title}
                to={`/destinations/${encodeURIComponent(exp.location.split(',')[0])}`}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-800/70 transition-all hover:-translate-y-1 hover:border-teal-400/40"
              >
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={exp.image}
                    alt={exp.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-teal-300 backdrop-blur-sm">
                    {exp.category}
                  </span>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-white group-hover:text-teal-300 transition-colors">
                    {exp.title}
                  </h3>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>{exp.location}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {exp.duration}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Demo Testimonials */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Illustrative Demo Testimonials
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900">
            How travelers use Explore
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            The examples below are clearly labeled demonstration personas illustrating typical workflows.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {DEMO_TESTIMONIALS.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <span className="inline-block rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                  Demo Sample
                </span>
                <p className="mt-4 text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
              </div>
              <div className="mt-6 border-t border-slate-100 pt-4">
                <p className="text-sm font-bold text-slate-900">{item.name}</p>
                <p className="text-xs text-slate-500">{item.role}</p>
                <p className="mt-1 text-xs font-semibold text-teal-700">{item.trip}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-teal-700 via-teal-600 to-emerald-600 px-6 py-12 text-center text-white shadow-xl sm:px-12">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            Ready to craft your next journey?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-teal-50">
            Create a free account to save destinations, adjust trip budgets, and store AI-generated itineraries.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-teal-800 shadow hover:bg-teal-50 transition-colors"
            >
              Create Free Account
            </Link>
            <Link
              to="/planner"
              className="rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Try AI Planner
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
