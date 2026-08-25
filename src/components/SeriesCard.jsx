import { useState, useEffect } from 'react';
import placeholder from '../assets/placeholder.png';

// Helper: Converts "HH:MM:SS" or "MM:SS" string to total seconds
function timeToSeconds(timeStr) {
  if (!timeStr) return 0;
  const parts = timeStr.split(':').map(Number);
  if (parts.some(isNaN)) return 0;

  if (parts.length === 3) {
    const [h, m, s] = parts;
    return h * 3600 + m * 60 + s;
  } else if (parts.length === 2) {
    const [m, s] = parts;
    return m * 60 + s;
  }
  return 0;
}

// Helper: Converts total seconds to formatted "HH:MM:SS" or "MM:SS"
function secondsToTime(totalSec, forceHours = false) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  const pad = (num) => String(num).padStart(2, '0');

  if (h > 0 || forceHours) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

// Default estimated episode length in seconds (3 hours = 10800 seconds)
const DEFAULT_EPISODE_DURATION = 10800;

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api').replace(/\/api\/?$/, '');

export default function SeriesCard({ series, onUpdate, onDelete }) {
  const [episode, setEpisode] = useState(series.current_episode);
  const [timestamp, setTimestamp] = useState(series.timestamp || '00:00');
  const [seconds, setSeconds] = useState(timeToSeconds(series.timestamp));
  const [maxDuration, setMaxDuration] = useState(
    Math.max(DEFAULT_EPISODE_DURATION, timeToSeconds(series.timestamp))
  );

  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');

  // Sync internal slider seconds state when timestamp prop or input text changes
  useEffect(() => {
    const sec = timeToSeconds(timestamp);
    setSeconds(sec);
    if (sec > maxDuration) {
      setMaxDuration(sec);
    }
  }, [timestamp]);

  // Handle Dragging the Range Slider
  const handleSliderChange = (e) => {
    const newSec = Number(e.target.value);
    setSeconds(newSec);
    setTimestamp(secondsToTime(newSec, maxDuration >= 3600));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError('');

    if (Number(episode) > series.total_episodes) {
      return setError(`Episode cannot exceed total (${series.total_episodes})`);
    }

    try {
      await onUpdate(series.id, {
        current_episode: Number(episode),
        timestamp,
      });
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update progress');
    }
  };

  const progressPercent = Math.min(
    100,
    Math.round((series.current_episode / series.total_episodes) * 100)
  );
  const isCompleted = series.current_episode === series.total_episodes;

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-5 shadow-sm hover:shadow-md transition duration-200">
      {/* Card Header */}
      <div className="flex justify-between items-center gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          {series.image_path ? (
            <img
              src={`${API_ORIGIN}${series.image_path}`}
              alt={`${series.title} cover`}
              className="w-12 h-12 object-cover rounded-md mr-3"
              loading="lazy"
              onError={(e) => { e.target.onerror = null; e.target.src = placeholder; }}
            />
          ) : null}
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
            {series.title}
          </h3>
          {isCompleted && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
              ✓ Completed
            </span>
          )}
        </div>
        <button
          onClick={() => onDelete(series.id)}
          className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 transition cursor-pointer"
        >
          Delete
        </button>
      </div>

      {/* Episode Progress Bar */}
      <div className="mt-4 mb-3">
        <div className="flex justify-between text-xs font-medium text-gray-500 dark:text-gray-400 mb-1.5">
          <span>
            Episode <strong className="text-gray-800 dark:text-gray-200">{series.current_episode}</strong> of {series.total_episodes}
          </span>
          <span className="font-semibold text-gray-700 dark:text-gray-300">
            {progressPercent}%
          </span>
        </div>
        <div className="h-2.5 w-full bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 rounded-full ${
              isCompleted ? 'bg-emerald-500' : 'bg-blue-600'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Display Timestamp */}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        Timestamp: <span className="font-mono font-medium text-gray-800 dark:text-gray-200">{series.timestamp}</span>
      </p>

      {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}

      {/* Edit Toggle & Inline Form */}
      {!isEditing ? (
        <button
          onClick={() => setIsEditing(true)}
          className="mt-4 text-xs font-medium px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition cursor-pointer"
        >
          Update Progress
        </button>
      ) : (
        <form onSubmit={handleUpdate} className="mt-4 p-4 rounded-lg bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700/80 space-y-4">
          
          {/* Clickable Episode Grid Selector */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Select Episode:
              </label>
              <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                Episode {episode}
              </span>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-36 overflow-y-auto p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg">
              {Array.from({ length: series.total_episodes }, (_, i) => i + 1).map((ep) => {
                const isSelected = Number(episode) === ep;
                return (
                  <button
                    key={ep}
                    type="button"
                    onClick={() => setEpisode(ep)}
                    className={`py-1.5 text-xs font-semibold rounded-md border transition cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm scale-105'
                        : 'bg-gray-50 dark:bg-gray-700/60 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:bg-blue-50 dark:hover:bg-blue-900/40 hover:border-blue-300'
                    }`}
                  >
                    {ep}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timestamp Controls: Text Input + Drag Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Timestamp:
              </label>
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                {secondsToTime(seconds, maxDuration >= 3600)} / {secondsToTime(maxDuration)}
              </span>
            </div>

            {/* Slider track bar */}
            <input
              type="range"
              min="0"
              max={maxDuration}
              value={seconds}
              onChange={handleSliderChange}
              className="w-full accent-blue-600 h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
            />

            {/* Text input with pattern for MM:SS or HH:MM:SS */}
            <input
              type="text"
              placeholder="01:30:00 or 45:30"
              pattern="^(?:(?:([0-9]{1,2}):)?([0-5]?[0-9]):)?([0-5][0-9])$"
              title="Format must be MM:SS or HH:MM:SS"
              value={timestamp}
              onChange={(e) => setTimestamp(e.target.value)}
              required
              className="w-full px-3 py-1.5 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-1.5 text-xs font-medium bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-lg transition cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}