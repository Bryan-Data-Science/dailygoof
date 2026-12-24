import { modes } from '../platform/modes';
import type { APIRoute } from 'astro';
import { availableGames } from '../platform/games';
export const GET: APIRoute = ({ site }) => {
  const routes = [
    '/',
    '/about/',
    '/privacy/',
    ...modes.map((m) => '/' + m.id + '/'),
    ...availableGames.map((game) => game.route),
  ];
  const entries = site
    ? routes.map((route) => '<url><loc>' + new URL(route, site) + '</loc></url>').join('')
    : '';
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      entries +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
