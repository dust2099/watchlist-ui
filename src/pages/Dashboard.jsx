import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import SeriesCard from '../components/SeriesCard';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [seriesList, setSeriesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Dark Mode State
  const [darkMode, setDarkMode] = useState(false);

  // Form states for adding a new series
  const [title, setTitle] = useState('');
  const [totalEpisodes, setTotalEpisodes] = useState('');
  const [addError, setAddError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    // Toggle dark class on root html element
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const fetchSeries = async () => {
    try {
      const response = await api.get('/series');
      setSeriesList(response.data);
    } catch (err) {
      setError('Failed to load watchlist.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeries();
  }, []);

  const handleAddSeries = async (e) => {
    e.preventDefault();
    setAddError('');

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('total_episodes', String(totalEpisodes));
      if (imageFile) formData.append('image', imageFile);

      const response = await api.post('/series', formData);

      setSeriesList([response.data, ...seriesList]);
      setTitle('');
      setTotalEpisodes('');
      setImageFile(null);
      setImagePreview(null);
    } catch (err) {
      setAddError(err.response?.data?.error || 'Failed to add series.');
    }
  };

  const handleUpdateProgress = async (id, updatedData) => {
    const response = await api.put(`/series/${id}`, updatedData);
    setSeriesList((prev) =>
      prev.map((item) => (item.id === id ? response.data : item))
    );
  };

  const handleDeleteSeries = async (id) => {
    if (!window.confirm('Are you sure you want to remove this show?')) return;

    try {
      await api.delete(`/series/${id}`);
      setSeriesList((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      alert('Failed to delete series');
    }
  };

  const filteredSeries = seriesList.filter((series) => {
    const matchesSearch = series.title.toLowerCase().includes(searchTerm.toLowerCase());
    const isCompleted = series.current_episode === series.total_episodes;

    if (!matchesSearch) return false;
    if (filterStatus === 'completed') return isCompleted;
    if (filterStatus === 'in_progress') return !isCompleted;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-200 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-4 border-b border-gray-200 dark:border-gray-800">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">My Watchlist</h1>
            <span className="text-sm text-gray-500 dark:text-gray-400">Logged in as: {user?.email}</span>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 transition"
            >
              {darkMode ? '☀️ Light' : '🌙 Dark'}
            </button>
            <button
              onClick={logout}
              className="px-4 py-1.5 text-sm font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white transition"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Add new series form */}
        <section className="bg-white dark:bg-gray-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 mb-6">
          <h3 className="text-lg font-semibold mb-3">Add New Series</h3>
          {addError && <p className="text-red-500 text-sm mb-3">{addError}</p>}
          
          <form onSubmit={handleAddSeries} className="flex flex-col sm:flex-row gap-3 items-center">
            <input
              type="text"
              placeholder="Series Title (e.g., Breaking Bad)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="number"
              min="1"
              placeholder="Total Episodes"
              value={totalEpisodes}
              onChange={(e) => setTotalEpisodes(e.target.value)}
              required
              className="w-28 sm:w-36 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 flex-shrink-0"
            />
            <div className="flex items-center gap-2 flex-shrink-0">
              <label className="inline-flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md text-sm text-gray-700 dark:text-gray-200 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h10a4 4 0 004-4V7a4 4 0 00-4-4H7a4 4 0 00-4 4v8z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11l2 2 4-4" />
                </svg>
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setImageFile(file);
                    setImagePreview(file ? URL.createObjectURL(file) : null);
                  }}
                  className="hidden"
                />
              </label>
              {imagePreview && (
                <img src={imagePreview} alt="preview" className="w-12 h-12 object-cover rounded-md border border-gray-200 dark:border-gray-700" />
              )}
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
            >
              Add Show
            </button>
          </form>
        </section>

        {/* Search & Filter Bar */}
        <section className="mb-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <input
            type="text"
            placeholder="Search shows..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
            {['all', 'in_progress', 'completed'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1.5 text-sm rounded-lg border transition whitespace-nowrap capitalize ${
                  filterStatus === status
                    ? 'bg-blue-600 border-blue-600 text-white font-medium'
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {status.replace('_', ' ')}
              </button>
            ))}
          </div>
        </section>

        {/* Series List */}
        <section>
          <h2 className="text-xl font-semibold mb-4">
            Your Shows ({filteredSeries.length} of {seriesList.length})
          </h2>
          {loading && <p className="text-gray-500">Loading your watchlist...</p>}
          {error && <p className="text-red-500">{error}</p>}

          {!loading && filteredSeries.length === 0 && (
            <p className="text-gray-500 dark:text-gray-400 italic">
              {seriesList.length === 0
                ? 'Your watchlist is empty. Add a show above to start tracking!'
                : 'No shows match your filter criteria.'}
            </p>
          )}

          <div className="space-y-4">
            {filteredSeries.map((series) => (
              <SeriesCard
                key={series.id}
                series={series}
                onUpdate={handleUpdateProgress}
                onDelete={handleDeleteSeries}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}