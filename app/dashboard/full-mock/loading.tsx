export default function FullMockLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <div className="h-4 w-44 rounded-full bg-slate-100/80 dark:bg-white/[0.06]" />
        <div className="h-9 w-80 rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
        <div className="h-4 w-96 max-w-full rounded-md bg-slate-100/80 dark:bg-white/[0.06]" />
      </div>

      {/* Main Hero Banner Skeleton */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-100/80 p-6 dark:border-white/[0.08] dark:bg-[#151F32] sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-6 w-32 rounded-full bg-slate-100/80 dark:bg-white/[0.06]" />
              <div className="h-6 w-36 rounded-full bg-zinc-200 dark:bg-white/[0.06]" />
            </div>
            <div className="h-9 w-96 max-w-full rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
            <div className="h-4 w-80 max-w-full rounded bg-slate-100/80 dark:bg-white/[0.06]" />
            <div className="flex flex-wrap gap-2 pt-2">
              <div className="h-7 w-32 rounded-xl bg-zinc-200/80 dark:bg-white/[0.06]" />
              <div className="h-7 w-32 rounded-xl bg-zinc-200/80 dark:bg-white/[0.06]" />
              <div className="h-7 w-32 rounded-xl bg-zinc-200/80 dark:bg-white/[0.06]" />
            </div>
          </div>
          <div className="h-14 w-52 rounded-2xl bg-slate-100/80 dark:bg-white/[0.06]" />
        </div>
      </div>

      {/* 2 Module Cards Grid Skeleton */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-white/[0.08] dark:bg-[#111827]"
          >
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
              <div className="h-5 w-20 rounded-full bg-slate-100/80 dark:bg-white/[0.06]" />
            </div>
            <div className="mt-4 h-6 w-48 rounded bg-zinc-200 dark:bg-white/[0.06]" />
            <div className="mt-2 h-4 w-full rounded bg-slate-100/80 dark:bg-white/[0.06]" />
            <div className="mt-6 h-10 w-full rounded-xl bg-slate-100/80 dark:bg-white/[0.06]" />
          </div>
        ))}
      </div>
    </div>
  );
}
