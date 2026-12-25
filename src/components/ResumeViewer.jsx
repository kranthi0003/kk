import React, { useEffect } from 'react'
import resumePdf from '../../assets/Kranthi_Resume.pdf'

export default function ResumeViewer({ open, onClose }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70" />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Resume preview"
        className="kk-sheet kk-resume animate-fade-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 py-3 pl-5 pr-3 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg className="w-5 h-5 flex-shrink-0 max-[420px]:hidden" style={{ color: 'var(--color-brand)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="font-medium truncate">Kranthi_Resume.pdf</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={resumePdf}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline !min-h-[40px] !px-4"
            >
              Open
            </a>
            <a
              href={resumePdf}
              download
              className="btn-primary !min-h-[40px] !px-4"
            >
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="kk-icon-btn"
              aria-label="Close resume"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* PDF embed */}
        <div className="flex-1">
          <iframe
            src={resumePdf}
            className="w-full h-full"
            title="Resume"
          />
        </div>
      </div>
    </div>
  )
}
