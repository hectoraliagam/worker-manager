import { AppLayout } from './layout/AppLayout';

const routes: Record<string, string> = {
  '/': 'home-view',
  '/pageone': 'page-one-view',
  '/pre-prompt': 'pre-prompt-view',
  '/texts': 'texts-view',
  '/pre-shorts': 'pre-shorts-view',
  '/shorts': 'shorts-view',
  '/work': 'work-view',
  '/settings': 'settings-view',
};

export function navigateTo(path: string) {
  window.history.pushState({}, '', path);
  renderView();
}

export function renderView() {
  const path = window.location.pathname;
  const viewTag = routes[path] || 'home-view';
  const layout = document.querySelector<AppLayout>('app-layout');
  if (layout) {
    layout.setContent(`<${viewTag}></${viewTag}>`);
  }
}

window.addEventListener('popstate', renderView);
