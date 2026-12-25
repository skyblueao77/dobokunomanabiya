import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.tsx';
export { buildRouteSeoData, SEO_COUNTS } from './utils/seoDataBuilder.ts';
export { interpolateSeoCounts } from './utils/seoCountTokens.ts';

export function renderRouteToHtml(pathname: string): string {
  return renderToString(
    <StrictMode>
      <App initialLocation={{ pathname, search: '', hash: '' }} />
    </StrictMode>
  );
}
