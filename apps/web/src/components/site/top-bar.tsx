export function TopBar() {
  return (
    <aside
      aria-label="Clinic news"
      className="flex items-center justify-center gap-2 bg-primary px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-primary-foreground"
    >
      <span>Now welcoming new patients</span>
      <span className="hidden sm:inline">
        <Dot />
        Evening appointments on Thursdays
      </span>
      <span className="hidden md:inline">
        <Dot />
        Open Saturday mornings
      </span>
    </aside>
  );
}

function Dot() {
  return (
    <span aria-hidden="true" className="mr-2 opacity-50">
      &bull;
    </span>
  );
}
