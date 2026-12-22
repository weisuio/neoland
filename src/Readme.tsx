import Markdown, { defaultUrlTransform } from 'react-markdown'
import gfm from 'remark-gfm'
import raw from 'rehype-raw'
import sanitize from 'rehype-sanitize'
import slug from 'rehype-slug'

type Props = { repo: string; doc: { base: string; text: string } }

export default function Readme({repo,doc}: Props) {
  const blob = doc.base.replace('raw.githubusercontent.com/'+repo,'github.com/'+repo+'/blob')
  return <Markdown remarkPlugins={[gfm]} rehypePlugins={[raw,sanitize,[slug,{prefix:'doc-'}]]}
    components={{
      img: ({src,alt}) => <img src={src || undefined} alt={alt ?? ''} loading="lazy" referrerPolicy="no-referrer" />,
      a: ({href, children}) => href?.startsWith('#')
      ? <a href={href}>{children}</a>
      : <a href={href} target="_blank" rel="noreferrer">{children}</a>}}
    urlTransform={(url,key) => {
      const safe = defaultUrlTransform(url)
      if (!safe) return ''
      if (safe.startsWith('#')) return '#doc-'+safe.slice(1)
      try { return new URL(safe,key==='src' ? doc.base : blob).href } catch { return '' }
    }}>{doc.text}</Markdown>
}
