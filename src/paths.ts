export const pageSize = 30

export function categoryPath(tag: string) {
  if (tag === 'Colorscheme') return '/color-schemes/'
  return tag ? '/plugins/' + encodeURIComponent(tag) + '/' : '/'
}

export function pagePath(base: string, page: number) {
  return page === 1 ? base : base + 'page/' + page + '/'
}
