import React, { forwardRef, useImperativeHandle, useRef } from 'react'

interface EditorProps {
  content: string
  onChange: (content: string) => void
}

export interface EditorRef {
  scrollToLine: (lineNumber: number) => void
  getCursorPosition: () => number
  setCursorPosition: (position: number) => void
}

const Editor = forwardRef<EditorRef, EditorProps>(({ content, onChange }, ref) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useImperativeHandle(ref, () => ({
    scrollToLine: (lineNumber: number) => {
      if (textareaRef.current) {
        const lines = content.split('\n')
        let position = 0
        for (let i = 0; i < lineNumber && i < lines.length; i++) {
          position += lines[i].length + 1
        }
        textareaRef.current.setSelectionRange(position, position)
        textareaRef.current.focus()

        const lineHeight = 24
        const scrollPosition = lineNumber * lineHeight
        textareaRef.current.scrollTop = scrollPosition
      }
    },
    getCursorPosition: () => {
      if (textareaRef.current) {
        return textareaRef.current.selectionStart
      }
      return 0
    },
    setCursorPosition: (position: number) => {
      if (textareaRef.current) {
        textareaRef.current.setSelectionRange(position, position)
        textareaRef.current.focus()
      }
    }
  }))

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault()
      const start = e.currentTarget.selectionStart
      const end = e.currentTarget.selectionEnd
      const newContent = content.substring(0, start) + '  ' + content.substring(end)
      onChange(newContent)

      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 2
        }
      }, 0)
    }
  }

  return (
    <div className="h-full w-full">
      <textarea
        ref={textareaRef}
        className="w-full h-full border-0 p-4 text-base leading-relaxed font-mono resize-none bg-white text-gray-800 focus:outline-none placeholder:text-gray-400 [font-size:16px] [-webkit-text-size-adjust:100%]"
        value={content}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="ここにMarkdownを入力..."
        spellCheck={false}
      />
    </div>
  )
})

Editor.displayName = 'Editor'

export default Editor