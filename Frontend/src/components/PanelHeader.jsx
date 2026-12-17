// The top bar of a panel on the right (profile, new group, group info): a back arrow and a title
function PanelHeader({ title, onBack }) {
  return (
    <header className="chat-header">
      <button className="icon-button back-button" onClick={onBack} aria-label="Back">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l14 0" /><path d="M5 12l6 6" /><path d="M5 12l6 -6" /></svg>
      </button>
      <h2 className="panel-title">{title}</h2>
    </header>
  )
}

export default PanelHeader
