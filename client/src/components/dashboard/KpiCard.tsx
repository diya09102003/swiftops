export default function KpiCard({ label, value }: { label: string; value: string | number }) {
  return <div className="card"><b className="block text-3xl">{value}</b>{label}</div>;
}
