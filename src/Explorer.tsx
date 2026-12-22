import { useState, useMemo, useEffect, useRef } from 'react'
import { Search, ChevronDown } from 'lucide-react'
import { categoryPath, pagePath, pageSize } from './paths'
import MiniSearch from 'minisearch'

type Plugin = {
  slug: string
  id: string
  name: string
  owner: string
  description: string
  tags: string[]
}

const views = ['Plugins', 'Colorschemes']

type Props = { items: Plugin[]; tag: string; page: number; categories: string[] }
export default function Explorer({ items, tag, page, categories }: Props) {
  const colorschemes = tag === 'Colorscheme'
  const noun = colorschemes ? 'colorscheme' : 'plugin'
  const base = categoryPath(tag)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const previous = history.state?.directory
    if (previous) {
      setQuery(previous.query)
      setLimit(previous.limit)
      requestAnimationFrame(() => window.scrollTo(0, previous.y))
    }
    else setQuery(new URLSearchParams(location.search).get('q') ?? '')
    function focusSearch(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement === document.body) {
        e.preventDefault()
        input.current?.focus()
      }
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  const index = useMemo(() => {
    const search = new MiniSearch({fields: ['name','owner','description','tags']})
    search.addAll(items.map(p => ({...p, tags: p.tags.join(' ')})))
    const byId = new Map(items.map(p => [p.id,p]))
    return {search,byId}
  }, [items])
  const visible = useMemo(() => {
    if (!query.trim()) return items
    return index.search.search(query, {prefix:true, combineWith:'AND', boost:{name:5,owner:2}})
      .map(hit => index.byId.get(hit.id)!)
  }, [items, query, index])
  const start = query.trim() ? 0 : (page-1)*pageSize
  const end = start+limit
  function changeCategory(next: string) {
    const url = new URL(categoryPath(next), location.origin)
    if (query.trim()) url.searchParams.set('q',query)
    location.assign(url.href)
  }

  return <>
    <header className="flex items-center justify-between">
      <a href="/"><img src="/neoland.svg" alt="NeoLand" width="128" height="27" /></a>
      <nav className="flex">
        {views.map((label,i) => <a key={label} href={i ? '/color-schemes/' : '/'}
          aria-current={colorschemes === (i === 1) ? 'page' : undefined}>
          {label}
        </a>)}
      </nav>
    </header>
    <main>
      <div className="filters flex gap-3">
        <label className="flex items-center gap-3 flex-1 min-w-0">
          <Search size={18} />
          <input ref={input} type="search" aria-label={`Search ${noun}s`} placeholder={`Search ${noun}s…`} value={query}
            onChange={e => {setQuery(e.target.value);setLimit(pageSize)}} />
          {!query && <kbd>/</kbd>}
        </label>
        {categories.length>1 && <label className="relative flex items-center">
          <select aria-label="Category" value={tag} onChange={e => changeCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 pointer-events-none" />
        </label>}
      </div>
      <small className="count" role="status">
        {visible.length.toLocaleString('en-US')} {noun}{visible.length === 1 ? '' : 's'}
      </small>
      <ul>
        {visible.slice(start,end).map(p => <li key={p.id}>
          <div className="min-w-0">
            <a className="inline-flex items-center gap-2" href={'/plugin/'+p.slug+'/'} onClick={() => {
              history.replaceState({...history.state, directory: {query,limit,y:window.scrollY}}, '')
            }}>
              <span><span className="owner">{p.owner}/</span>{p.name}</span>
            </a>
            <p>{p.description}</p>
          </div>
          <a className="tag" href={categoryPath(p.tags.at(-1)!)}>{p.tags.at(-1)}</a>
        </li>)}
      </ul>
      {!visible.length && <p className="py-12 text-center">No matching {noun}s.</p>}
      <div className="paging">
        {!query.trim() && page>1 && <a rel="prev" href={pagePath(base,page-1)}>Previous page</a>}
        {visible.length>end && (query.trim()
          ? <button className="more" onClick={() => setLimit(limit+pageSize)}>Show more</button>
          : <a className="more" rel="next" href={pagePath(base,page+limit/pageSize)}
              onClick={e => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
                e.preventDefault()
                setLimit(limit+pageSize)
              }}>Show more</a>)}
      </div>
    </main>
  </>
}
