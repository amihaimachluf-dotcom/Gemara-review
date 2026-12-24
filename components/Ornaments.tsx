/** Decorative binding-style ornaments: medallion seal + ornate divider. */

export function Medallion({
  label,
  sub,
  size = 112,
}: {
  label: string;
  sub?: string;
  size?: number;
}) {
  return (
    <div
      className="medallion font-display"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div className="text-center leading-tight">
        <div style={{ fontSize: size * 0.26 }} className="font-bold">
          {label}
        </div>
        {sub && (
          <div style={{ fontSize: size * 0.13 }} className="opacity-80">
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

export function Divider() {
  return (
    <div className="divider-ornate" aria-hidden="true">
      <span className="diamond" />
    </div>
  );
}
