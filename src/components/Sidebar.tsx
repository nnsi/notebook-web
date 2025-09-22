import React from 'react'
import { Heading } from '../types'

interface SidebarProps {
  isOpen: boolean
  headings: Heading[]
  onHeadingClick: (lineNumber: number) => void
  onClose: () => void
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, headings, onHeadingClick, onClose }) => {
  const getHeadingClass = (level: number) => {
    const baseClass = "py-3 px-2 cursor-pointer rounded transition-colors mb-1 text-gray-800 hover:bg-gray-100 active:bg-gray-200"
    const levelClasses = [
      "text-lg font-bold pl-2",
      "text-base pl-6",
      "text-[0.95rem] pl-10",
      "text-sm pl-14",
      "text-[0.85rem] pl-[4.5rem]",
      "text-xs pl-[5.5rem]"
    ]
    return `${baseClass} ${levelClasses[level - 1] || levelClasses[5]}`
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed top-0 left-0 right-0 bottom-0 bg-black/50 z-[200] animate-in fade-in duration-200"
          onClick={onClose}
        />
      )}
      <aside
        className="fixed top-0 left-0 w-[240px] sm:w-[280px] h-screen bg-white shadow-[2px_0_8px_rgba(0,0,0,0.1)] z-[201] transition-[transform] duration-300 ease-out flex flex-col"
        style={{
          transform: isOpen ? 'translateX(0)' : 'translateX(-100%)'
        }}
      >
        <div className="flex items-center justify-between p-4 bg-blue-600 text-white shadow-sm">
          <h2 className="text-xl m-0">見出し</h2>
          <button
            className="bg-transparent border-0 text-white text-2xl cursor-pointer p-0 w-[30px] h-[30px] flex items-center justify-center rounded transition-colors hover:bg-white/20"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {headings.length === 0 ? (
            <p className="text-gray-400 text-center mt-8">見出しがありません</p>
          ) : (
            <ul className="list-none">
              {headings.map((heading, index) => (
                <li
                  key={index}
                  className={getHeadingClass(heading.level)}
                  onClick={() => onHeadingClick(heading.line)}
                >
                  {heading.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  )
}

export default Sidebar