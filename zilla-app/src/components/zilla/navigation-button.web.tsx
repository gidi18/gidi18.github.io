import type { ExploreModel } from './use-explore-state';

export default function NavigationButton({ model: m }: { model: ExploreModel }) {
  const home = !m.panel && !m.auth;
  return <div className="navigation-anchor"><button type="button" className="navigation-button" aria-label={home ? 'Open menu' : 'Go back'} onClick={(event) => { event.stopPropagation(); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); if (home) m.setPanel('menu'); else m.goBack(); }}><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{home ? <path d="M4 6h16M4 12h16M4 18h16" /> : <path d="M20 12H4m7-7-7 7 7 7" />}</svg></button></div>;
}
