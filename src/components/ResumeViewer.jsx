import React, { useState, useEffect } from 'react'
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
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Resume preview"
        className="relative w-full max-w-4xl h-[85vh] bg-card rounded-2xl border border-border shadow-2xl overflow-hidden animate-fade-in-up flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-border/60 bg-card flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <svg className="w-5 h-5 text-accent flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="font-heading font-medium text-sm truncate">Kranthi_Resume.pdf</span>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <a
              href={resumePdf}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline !min-h-[2.1rem] !px-3 !text-xs"
            >
              Open
            </a>
            <a
              href={resumePdf}
              download
              className="btn-primary !min-h-[2.1rem] !px-3.5 !text-xs"
            >
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Close resume"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* PDF embed */}
        <div className="flex-1 bg-muted/30">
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
