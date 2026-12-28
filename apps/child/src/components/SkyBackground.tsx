/** The fixed sky behind every screen: gradient, soft clouds and twinkling sparkles (decorative only). */
export function SkyBackground() {
  return (
    <div className="sky" aria-hidden="true">
      <span className="cloud cloud-a" />
      <span className="cloud cloud-b" />
      <span className="cloud cloud-c" />
      <span className="cloud cloud-d" />
      <span className="spark spark-1" />
      <span className="spark spark-2 is-gold is-big" />
      <span className="spark spark-3" />
      <span className="spark spark-4 is-gold" />
      <span className="spark spark-5 is-big" />
      <span className="spark spark-6 is-gold" />
    </div>
  );
}
