import { prerenderToNodeStream } from 'react-dom/static';
import { createMemoryRouter } from 'react-router-dom';
import { Application, routes } from './application';
import { language } from './i18n';
import { localizedPath, routerBase } from './i18n/urls';

export { alternates, pageHead, PUBLIC_PAGES } from './lib/seo';

/** Renders what a signed-out visitor sees before Clerk loads. */
export async function renderPage(path: string, publishableKey: string) {
  const router = createMemoryRouter(routes, { basename: routerBase(language), initialEntries: [localizedPath(path, language)] });
  const { prelude } = await prerenderToNodeStream(<Application router={router} publishableKey={publishableKey} />);
  const decoder = new TextDecoder();
  let html = '';
  for await (const chunk of prelude as unknown as AsyncIterable<Uint8Array | string>) html += typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
  return html;
}
