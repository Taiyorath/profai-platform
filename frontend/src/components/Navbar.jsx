import { useState } from "react"

export default function Navbar({ onBackClick, showBack = false }) {
  return (
    <nav className="fixed top-0 w-full z-50 backdrop-blur-sm bg-slate-950/80 border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <span className="text-2xl font-bold tracking-tight">EduPlatform</span>
        </div>
        {showBack && (
          <button
            onClick={onBackClick}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors border border-slate-700 rounded hover:border-slate-500"
          >
            ← Back to Platform
          </button>
        )}
      </div>
    </nav>
  )
}
