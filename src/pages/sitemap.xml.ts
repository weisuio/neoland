import { catalog, pages } from '../directory'

export function GET({site}: {site: URL}) {
  const urls = [...pages.map(p => p.path), ...catalog.map(p => '/plugin/'+p.slug+'/')]
  const entries = urls.map(path => '<url><loc>'+new URL(path,site).href+'</loc></url>')
  return new Response(['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, '</urlset>'].join('\n'), {headers:{'Content-Type':'application/xml'}})
}
