import SectionHeading from './SectionHeading.jsx';

const LINKS = [
  { view: 'report', icon: '▥', title: 'Analytics & reports', detail: 'See how your money is moving', color: 'blue' },
  { view: 'salary', icon: '↙', title: 'Monthly income', detail: 'Keep your monthly salary up to date', color: 'mint' },
  { view: 'categories', icon: '◫', title: 'Categories & budgets', detail: 'Make a plan that feels right for you', color: 'blue' },
  { view: 'data', icon: '⇧', title: 'Your data', detail: 'Import, export, or keep a backup', color: 'lilac' },
];

export default function MoreView({ onNavigate }) {
  return (
    <>
      <SectionHeading title="More for you" eyebrow="TUNE YOUR SPACE" />
      <section className="glass-card menu-card">
        <span className="eyebrow">A FEW USEFUL THINGS</span>
        {LINKS.map((link) => (
          <button className="menu-link" key={link.view} onClick={() => onNavigate(link.view)}>
            <span className={`menu-icon menu-${link.color}`} aria-hidden="true">{link.icon}</span>
            <span className="menu-copy"><b>{link.title}</b><small>{link.detail}</small></span>
            <span className="menu-arrow" aria-hidden="true">↗</span>
          </button>
        ))}
      </section>
      <section className="quote-card glass-card">
        <span className="quote-mark" aria-hidden="true">“</span>
        <p>Small steps make a big difference.</p>
        <small>One mindful moment at a time.</small>
        <span className="quote-star" aria-hidden="true">✳</span>
      </section>
    </>
  );
}
