export default function EmptyState({ icon = '🔍', title, hint, children }) {
  return (
    <div className="text-center py-12 px-6">
      <div className="text-4xl mb-3">{icon}</div>
      <p className="font-semibold text-slate-800">{title}</p>
      {hint && <p className="text-sm text-slate-500 mt-1">{hint}</p>}
      <div className="mt-4">{children}</div>
    </div>
  )
}