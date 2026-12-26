function SearchSuggestions({ suggestions, onSelect }) {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-[700] rounded-[1.4rem] border border-white/70 bg-white/78 p-2 shadow-[0_18px_36px_rgba(127,155,197,0.14)] backdrop-blur-2xl">
      {suggestions.map((vessel) => (
        <button
          key={vessel.id}
          type="button"
          onMouseDown={() => onSelect(vessel)}
          className="flex w-full items-center justify-between rounded-[1rem] px-3 py-2 text-left transition hover:bg-white/72"
        >
          <div>
            <p className="text-sm font-semibold text-slate-950">{vessel.name}</p>
            <p className="text-xs text-slate-500">MMSI {vessel.mmsi}</p>
          </div>
          <span className="text-xs font-medium text-sky-700">{vessel.type}</span>
        </button>
      ))}
    </div>
  );
}

export default SearchSuggestions;
