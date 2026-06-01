import './TabBar.css';

const TABS = [
  {
    id: 'md-to-pdf',
    label: 'README → PDF',
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5L14 4.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5h-2z" />
      </svg>
    ),
  },
  {
    id: 'pdf-to-md',
    label: 'PDF → README',
    icon: (
      <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
        <path d="M9.293 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V4.707A1 1 0 0 0 13.707 4L10 .293A1 1 0 0 0 9.293 0zM9.5 3.5v-2l3 3h-2a1 1 0 0 1-1-1zM4.5 9a.5.5 0 0 1 0-1h7a.5.5 0 0 1 0 1h-7zM4 10.5a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 0 1h-7a.5.5 0 0 1-.5-.5zm.5 2.5a.5.5 0 0 1 0-1h4a.5.5 0 0 1 0 1h-4z" />
      </svg>
    ),
  },
];

export default function TabBar({ active, onChange }) {
  return (
    <div className="tabs-bar">
      {TABS.map(({ id, label, icon }) => (
        <button
          key={id}
          data-id={id}
          className={`tab${active === id ? ' tab--active' : ''}`}
          onClick={() => onChange(id)}
        >
          {icon}
          {label}
        </button>
      ))}
    </div>
  );
}
