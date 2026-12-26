function TopLevelTabs({ items }) {
  return (
    <div className="inline-flex rounded-full border border-white/60 bg-white/42 p-1 shadow-[0_10px_24px_rgba(113,144,194,0.1)] backdrop-blur-xl">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={item.onClick}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
            item.active
              ? 'bg-white/80 text-sky-700 shadow-[0_8px_18px_rgba(116,150,207,0.14)]'
              : 'text-slate-600 hover:bg-white/55 hover:text-slate-950'
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export default TopLevelTabs;
