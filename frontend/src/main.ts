import './style.css';
import './index.ts';
import { navigateTo, renderView } from './router';

document.addEventListener('DOMContentLoaded', () => {
  renderView();

  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.matches('[data-link]')) {
      e.preventDefault();
      navigateTo((target as HTMLAnchorElement).getAttribute('href')!);
    }
  });
});
