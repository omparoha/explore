import { Link } from 'react-router-dom';
import { Calendar, ArrowRight, Bookmark } from 'lucide-react';

export default function DestinationCard({ destination, onSave, isSaved }) {
  const { name, country, region, tag, bestTime, summary, image } = destination;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative h-52 overflow-hidden bg-slate-200">
        <img
          src={image}
          alt={`${name}, ${country}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
        {tag && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-slate-800 backdrop-blur-sm">
            {tag}
          </span>
        )}
        {onSave && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onSave(destination);
            }}
            className={`absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
              isSaved
                ? 'bg-teal-600 text-white'
                : 'bg-slate-900/50 text-white hover:bg-slate-900/80'
            }`}
            title={isSaved ? 'Saved destination' : 'Save destination'}
          >
            <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
        <div className="absolute bottom-3.5 left-4 right-4 text-white">
          <h3 className="text-xl font-bold tracking-tight">{name}</h3>
          <p className="text-xs font-medium text-white/85">
            {region ? `${region}, ` : ''}{country}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          {bestTime && (
            <div className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-700">
              <Calendar className="h-3.5 w-3.5" />
              Best time: {bestTime}
            </div>
          )}
          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{summary}</p>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <Link
            to={`/destinations/${encodeURIComponent(name)}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 transition-colors"
          >
            Explore Guide
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            to={`/planner?destination=${encodeURIComponent(name)}`}
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
          >
            Plan with AI
          </Link>
        </div>
      </div>
    </article>
  );
}
