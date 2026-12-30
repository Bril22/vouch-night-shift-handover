const CARDS = ['first', 'second', 'third'];
const TABS = [...CARDS, 'fourth'];

export function HandoverSkeleton() {
  return (
    <div>
      <p role="status" className="muted">
        Reading the night logs. This can take up to a minute.
      </p>
      <div aria-hidden="true">
        <div className="tabs">
          {TABS.map((tab) => (
            <div key={tab} className="skeleton skeleton-tab" />
          ))}
        </div>
        {CARDS.map((card) => (
          <div key={card} className="card">
            <div className="skeleton skeleton-line skeleton-short" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line skeleton-medium" />
          </div>
        ))}
      </div>
    </div>
  );
}
