import { ServiceList } from '@/features/services/service-list';

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-14 sm:px-9">
      <h1 className="text-4xl font-extrabold tracking-tight">BrightSmile</h1>
      <ServiceList heading="h2" />
    </div>
  );
}
