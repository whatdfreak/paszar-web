export default function LoginLoading() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white border border-slate-200 p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 skeleton-shimmer" />
          <div className="space-y-1.5">
            <div className="h-4 w-28 skeleton-shimmer" />
            <div className="h-3 w-40 skeleton-shimmer" />
          </div>
        </div>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <div className="h-3 w-20 skeleton-shimmer" />
            <div className="h-10 w-full skeleton-shimmer" />
          </div>
          <div className="space-y-2">
            <div className="h-3 w-24 skeleton-shimmer" />
            <div className="h-10 w-full skeleton-shimmer" />
          </div>
          <div className="h-10 w-full skeleton-shimmer mt-2" />
        </div>
      </div>
    </div>
  );
}
