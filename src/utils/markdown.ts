import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

const md: InstanceType<typeof MarkdownIt> = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  highlight: (str: string, lang: string): string => {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre class="hljs"><code>${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`
      } catch (__) {}
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(str)}</code></pre>`
  }
})

// Customize link rendering to add target="_blank" and rel="noopener"
const defaultRender = md.renderer.rules.link_open || function (tokens: any[], idx: number, options: any, env: any, self: any) {
  return self.renderToken(tokens, idx, options)
}

md.renderer.rules.link_open = (tokens: any[], idx: number, options: any, env: any, self: any): string => {
  const token = tokens[idx]
  const hrefIndex = token.attrIndex('href')
  if (hrefIndex >= 0) {
    const href = token.attrs[hrefIndex][1]
    if (href.startsWith('http://') || href.startsWith('https://')) {
      token.attrSet('target', '_blank')
      token.attrSet('rel', 'noopener noreferrer')
    }
  }
  return defaultRender(tokens, idx, options, env, self)
}

export function renderMarkdown(text: string): string {
  return md.render(text)
}

export function renderMarkdownInline(text: string): string {
  const inlineMd = new MarkdownIt({ html: false, linkify: true })
  return inlineMd.renderInline(text)
}