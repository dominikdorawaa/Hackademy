import { enableDeferredStyles } from './lib/deferredStyles';
import { enableStaleChunkReload } from './lib/staleChunk';
import { startLanguage } from './i18n';
import { languageOf } from './i18n/urls';
import { visitorRedirect } from './lib/firstPaint';
import './index.css'
import './styles/pixel.css'
import './styles/landing-experience.css'

enableDeferredStyles();
enableStaleChunkReload();

async function main() {
  const { location } = window;
  const redirect = visitorRedirect(window);
  if (redirect) { location.replace(redirect); return; }
  if (languageOf(location.pathname) === 'en') {
    const { messages, serverMessages } = await import('./i18n/en');
    startLanguage('en', messages, serverMessages);
  }
  const { start } = await import('./start');
  start(document.getElementById('root')!);
}

void main();
