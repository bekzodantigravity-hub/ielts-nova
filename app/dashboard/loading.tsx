export default function DashboardLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      {/* Hero Banner Skeleton */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-slate-100/80 p-6 dark:border-white/[0.08] dark:bg-[#232220] sm:p-8">
        <div className="space-y-3 max-w-2xl">
          <div className="h-6 w-64 rounded-full bg-slate-100/80 dark:bg-white/[0.06]" />
          <div className="h-10 w-96 max-w-full rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
          <div className="h-4 w-full rounded bg-slate-100/80 dark:bg-white/[0.06]" />
          <div className="flex gap-3 pt-4">
            <div className="h-11 w-48 rounded-xl bg-slate-100/80 dark:bg-white/[0.06]" />
            <div className="h-11 w-48 rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
          </div>
        </div>
      </div>

      {/* 2-Column Hub Skeleton */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="h-56 rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-white/[0.08] dark:bg-[#1C1C1A]">
          <div className="h-10 w-10 rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
          <div className="mt-4 h-6 w-44 rounded bg-zinc-200 dark:bg-white/[0.06]" />
          <div className="mt-2 h-4 w-72 max-w-full rounded bg-slate-100/80 dark:bg-white/[0.06]" />
        </div>
        <div className="h-56 rounded-3xl border border-slate-200/80 bg-white p-6 dark:border-white/[0.08] dark:bg-[#1C1C1A]">
          <div className="h-10 w-10 rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
          <div className="mt-4 h-6 w-44 rounded bg-zinc-200 dark:bg-white/[0.06]" />
          <div className="mt-2 h-4 w-72 max-w-full rounded bg-slate-100/80 dark:bg-white/[0.06]" />
        </div>
      </div>
    </div>
  );
}
