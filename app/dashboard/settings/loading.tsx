export default function SettingsLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 w-36 rounded-full bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)]" />
        <div className="h-9 w-64 rounded-xl bg-zinc-200 dark:bg-[var(--dt-well)]" />
        <div className="h-4 w-80 max-w-full rounded-md bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)]" />
      </div>
      <div className="rounded-3xl border border-[var(--lt-border-card)] bg-[var(--lt-surface)] p-6 dark:border-[var(--dt-border-card)] dark:bg-[var(--dt-canvas)] space-y-6">
        <div className="h-10 w-64 rounded-xl bg-zinc-200 dark:bg-[var(--dt-well)]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-12 rounded-xl bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)]" />
          <div className="h-12 rounded-xl bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)]" />
        </div>
        <div className="h-16 rounded-2xl bg-[var(--lt-canvas)] dark:bg-[var(--dt-well)]" />
      </div>
    </div>
  );
}
