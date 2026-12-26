import { LoaderCircle, Radio, Search } from 'lucide-react';

function TopBar({
  locationInput,
  onLocationInputChange,
  onLocationInputKeyDown,
  radiusKm,
  radiusOptions,
  onRadiusChange,
  onSearch,
  typeFilter,
  vesselTypes,
  onTypeFilterChange,
  riskFilter,
  riskFilters,
  onRiskFilterChange,
  liveMode,
  onLiveModeChange,
  infoLabel,
  errorMessage,
  isSearching,
  syncAgeSeconds,
}) {
  return (
    <div className="sticky top-[6.4rem] z-30 rounded-[1.8rem] border border-white/60 bg-white/52 p-4 shadow-[0_24px_80px_rgba(127,155,197,0.18)] backdrop-blur-2xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-white/70 pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-slate-600">
            Digital Twin Controls
          </p>
          <p className="mt-2 text-sm font-medium text-slate-950">{infoLabel}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/60 bg-white/75 px-3 py-1.5 text-xs font-medium text-slate-950">
          <Radio size={13} className={liveMode ? 'animate-pulse text-sky-600' : 'text-slate-500'} />
          Last synced {syncAgeSeconds}s ago
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <div className="flex items-center gap-3 rounded-[1.25rem] border border-white/65 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]">
            <Search size={18} className="text-slate-950" />
            <input
              value={locationInput}
              onChange={(event) => onLocationInputChange(event.target.value)}
              onKeyDown={onLocationInputKeyDown}
              placeholder="Coordinates or port name"
              className="w-full border-none bg-transparent text-sm font-semibold text-slate-950 outline-none placeholder:text-slate-500"
            />
          </div>
          <div className="mt-2 min-h-[2.25rem] px-1">
            {errorMessage ? (
              <p className="text-xs font-medium text-rose-300">{errorMessage}</p>
            ) : (
              <p className="text-xs font-medium text-slate-600">Search → Fetch → Filter → AI → Render</p>
            )}
          </div>
        </div>

        <label className="xl:col-span-2 rounded-[1.25rem] border border-white/65 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]">
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-600">Radius</p>
          <select
            value={String(radiusKm)}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            className="mt-3 w-full border-none bg-transparent text-sm font-semibold text-slate-950 outline-none"
          >
            {radiusOptions.map((radius) => (
              <option key={radius} value={radius} className="bg-white text-slate-950">
                {radius} km
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={onSearch}
          disabled={isSearching}
          className="xl:col-span-2 inline-flex min-h-[74px] items-center justify-center gap-2 rounded-[1.25rem] border border-sky-300/65 bg-white/75 px-4 py-3 text-sm font-semibold text-slate-950 shadow-[0_14px_32px_rgba(127,155,197,0.12)] transition hover:bg-white/90 disabled:cursor-wait disabled:opacity-80"
        >
          {isSearching ? <LoaderCircle size={16} className="animate-spin" /> : <Search size={16} />}
          {isSearching ? 'Searching' : 'Search'}
        </button>

        <label className="xl:col-span-2 rounded-[1.25rem] border border-white/65 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]">
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-600">Vessel Type</p>
          <select
            value={typeFilter}
            onChange={(event) => onTypeFilterChange(event.target.value)}
            className="mt-3 w-full border-none bg-transparent text-sm font-semibold text-slate-950 outline-none"
          >
            {vesselTypes.map((item) => (
              <option key={item.value} value={item.value} className="bg-white text-slate-950">
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="xl:col-span-1 rounded-[1.25rem] border border-white/65 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]">
          <p className="text-[11px] uppercase tracking-[0.24em] text-slate-600">Risk</p>
          <select
            value={riskFilter}
            onChange={(event) => onRiskFilterChange(event.target.value)}
            className="mt-3 w-full border-none bg-transparent text-sm font-semibold text-slate-950 outline-none"
          >
            {riskFilters.map((item) => (
              <option key={item.value} value={item.value} className="bg-white text-slate-950">
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <div className="xl:col-span-1 rounded-[1.25rem] border border-white/65 bg-white/70 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.84)]">
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <p className="text-[11px] uppercase tracking-[0.24em] text-slate-600">Live</p>
            <button
              type="button"
              onClick={onLiveModeChange}
              className={`relative h-8 w-16 rounded-full transition ${
                liveMode ? 'bg-sky-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${
                  liveMode ? 'left-9' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TopBar;
