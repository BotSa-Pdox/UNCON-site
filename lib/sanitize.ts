import sanitizeHtml from 'sanitize-html'

const isLocalMedia = (src: string) => src.startsWith('/api/media/')

/** Clean editor HTML before it is stored. Only formatting tags and safe links/images survive. */
export function sanitizeContent(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'hr', 'code', 'pre'],
    allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt', 'width', 'height', 'loading'] },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https'] },
    allowProtocolRelative: false,
    transformTags: {
      a: (tag, attribs) => {
        const href = attribs.href || ''
        const external = /^https?:/i.test(href)
        return { tagName: 'a', attribs: { ...attribs, ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}) } }
      },
      img: (tag, attribs) => ({ tagName: 'img', attribs: { ...attribs, loading: 'lazy' } }),
    },
    exclusiveFilter: (frame) => frame.tag === 'img' && !(frame.attribs.src && (isLocalMedia(frame.attribs.src) || /^https:\/\//i.test(frame.attribs.src))),
  })
}

export function htmlToText(html: string) {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
}

export function makeExcerpt(html: string, max = 180) {
  const text = htmlToText(html)
  if (text.length <= max) return text
  return text.slice(0, max).replace(/\s+\S*$/, '') + '…'
}

export function readingMinutes(html: string) {
  return Math.max(1, Math.round(htmlToText(html).split(' ').filter(Boolean).length / 200))
}
