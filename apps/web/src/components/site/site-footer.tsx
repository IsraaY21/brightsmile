import { Logo } from './logo';

const hours = [
  { days: 'Monday to Wednesday', time: '8:00 to 17:00' },
  { days: 'Thursday', time: '8:00 to 20:00' },
  { days: 'Friday', time: '8:00 to 17:00' },
  { days: 'Saturday', time: '9:00 to 13:00' },
  { days: 'Sunday', time: 'Closed' },
];

export function SiteFooter() {
  return (
    <footer id="contact" className="bg-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-14 sm:px-9">
        <div className="grid grid-cols-1 gap-9 md:grid-cols-3">
          <div className="flex flex-col gap-4">
            <Logo onInk />
            <p className="max-w-xs text-sm text-ink-muted">
              Modern, gentle dentistry in the heart of the city. Your smile is
              our favourite kind of before-and-after.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            <FooterHeading>Hours</FooterHeading>
            <dl className="flex flex-col gap-1.5 text-sm">
              {hours.map((row) => (
                <div key={row.days} className="flex justify-between gap-4">
                  <dt className="text-ink-muted">{row.days}</dt>
                  <dd>{row.time}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-4">
            <FooterHeading>Find us</FooterHeading>
            <address className="flex flex-col gap-1.5 text-sm not-italic">
              <span>12 Harbour Street</span>
              <span className="text-ink-muted">hello@brightsmile.example</span>
            </address>
          </div>
        </div>
        <p className="border-t border-white/10 pt-6 text-[13px] text-ink-muted">
          &copy; 2026 BrightSmile. A portfolio project. The clinic, its doctors
          and its patients are fictional.
        </p>
      </div>
    </footer>
  );
}

function FooterHeading({ children }: { children: string }) {
  return (
    <h2 className="text-[13px] font-extrabold tracking-[1.5px] text-ink-accent uppercase">
      {children}
    </h2>
  );
}
