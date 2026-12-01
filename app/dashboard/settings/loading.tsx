export default function SettingsLoading() {
  return (
    <div className="space-y-7 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 w-36 rounded-full bg-[#EFE8D8] dark:bg-[#091322]" />
        <div className="h-9 w-64 rounded-xl bg-zinc-200 dark:bg-[#091322]" />
        <div className="h-4 w-80 max-w-full rounded-md bg-[#EFE8D8] dark:bg-[#091322]" />
      </div>
      <div className="rounded-3xl border border-[#DCD2BC] bg-[#F8F4EA] p-6 dark:border-[#243B5A] dark:bg-[#0D1B2E] space-y-6">
        <div className="h-10 w-64 rounded-xl bg-zinc-200 dark:bg-[#091322]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="h-12 rounded-xl bg-[#EFE8D8] dark:bg-[#091322]" />
          <div className="h-12 rounded-xl bg-[#EFE8D8] dark:bg-[#091322]" />
        </div>
        <div className="h-16 rounded-2xl bg-[#EFE8D8] dark:bg-[#091322]" />
      </div>
    </div>
  );
}
