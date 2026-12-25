import React from 'react'
import { publishedPosts, featuredPost, categoryLabel, formatDate } from '../lib/blog'
import { DotWave, RowArrow } from './Dots'

// Spikes that need to be bigger each time, over a baseline that sinks.
const SPIKES = [2, 2, 1, 2, 2, 5, 7, 4, 2, 1, 0, 1, 1, 1, 2, 1, 4, 7, 8, 5, 2, 0, 0, 1, 0, 1, 0, 1, 3, 6, 9, 9, 6, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 2, 5, 8, 10, 10, 7, 3, 0, 0, 0, 0, 0, 0, 0, 0]

// Homepage "From the blog" section. Features the flagship post, then lists a
// few more recent titles — all pulled live from the blog data so it stays in
// sync as posts are added (no hardcoded titles). Routes into #/blog/<slug>.
export default function DopamineTeaser() {
  const featured = featuredPost()
  const all = publishedPosts()
  const more = all.filter(p => p.slug !== featured.slug).slice(0, 5)
  const total = all.length

  const go = (slug) => { window.location.hash = `#/blog/${slug}` }
  const goBlog = () => { window.location.hash = '#/blog' }

  return (
    <section className="kk-section">
      <div className="kk-wrap">
        <div className="kk-bar reveal">
          <p className="kk-label">From the blog</p>
          <button type="button" onClick={goBlog} className="kk-link">All {total} posts →</button>
        </div>

        <div className="kk-blog">
          <button type="button" onClick={() => go(featured.slug)} className="kk-sheet kk-post reveal">
            <DotWave heights={SPIKES} />
            <span className="kk-label">Featured{featured.subtitle ? ` \u00b7 ${featured.subtitle}` : ''}</span>
            <h3 className="kk-h2">{featured.title}</h3>
            {featured.excerpt && <p>{featured.excerpt}</p>}
            <span className="kk-link">Read the story</span>
          </button>

          {/* More titles — a compact, live list */}
          <div className="kk-sheet kk-rows reveal">
            {more.map(p => (
              <button key={p.slug} type="button" onClick={() => go(p.slug)} className="kk-row">
                <span className="min-w-0 flex-1">
                  <span className="kk-row-title">{p.title}</span>
                  <span className="kk-row-sub">
                    {categoryLabel(p.category)} {'\u00b7'} {formatDate(p.date)} {'\u00b7'} {p.readingMins} min
                  </span>
                </span>
                <RowArrow />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
