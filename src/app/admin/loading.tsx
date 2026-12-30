export default function AdminLoading() {
  return (
    <div
      className="flex min-h-[60vh] w-full flex-col items-center justify-center p-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="relative w-12 h-12 mb-4">
        <div className="absolute inset-0 rounded-full border-2 border-brand-gold/25" />
        <div className="absolute inset-0 rounded-full border-2 border-t-brand-gold border-r-transparent border-b-transparent border-l-transparent animate-spin" />
      </div>
      <p className="text-xs uppercase tracking-[0.2em] text-gray-500 font-semibold">
        Loading Dashboard...
      </p>
    </div>
  );
}
