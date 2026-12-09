import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-white">
                EXPLORE
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm text-slate-400 leading-relaxed">
              Your AI-Powered Personal Travel Companion. Discover authentic local cuisine, live weather forecasts, interactive maps, hotels, and structured itineraries tailored to your budget.
            </p>
            <p className="mt-4 text-xs text-slate-500">
              Data attributions: Weather powered by{' '}
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-slate-300"
              >
                Open-Meteo
              </a>{' '}
              (CC BY 4.0) · Maps &amp; POI geography via{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-slate-300"
              >
                OpenStreetMap
              </a>{' '}
              contributors &amp; Wikimedia.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Explore Dashboard</Link></li>
              <li><Link to="/planner" className="hover:text-white transition-colors">AI Trip Planner</Link></li>
              <li><Link to="/trips" className="hover:text-white transition-colors">My Trips</Link></li>
              <li><Link to="/profile" className="hover:text-white transition-colors">Traveler Profile</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">Popular Guides</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/destinations/Manali" className="hover:text-white transition-colors">Manali Guide</Link></li>
              <li><Link to="/destinations/Goa" className="hover:text-white transition-colors">Goa Guide</Link></li>
              <li><Link to="/destinations/Jaipur" className="hover:text-white transition-colors">Jaipur Guide</Link></li>
              <li><Link to="/destinations/Paris" className="hover:text-white transition-colors">Paris Guide</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Explore Travel Companion. Built for transparent, AI-assisted trip planning.</p>
          <p>AI itineraries &amp; estimates are advisory — always verify live pricing &amp; hours before booking.</p>
        </div>
      </div>
    </footer>
  );
}
