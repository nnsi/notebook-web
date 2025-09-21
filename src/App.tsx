import React, { useState, useEffect, useRef } from 'react'
import Editor, { EditorRef } from './components/Editor'
import Sidebar from './components/Sidebar'
import DocumentList from './components/DocumentList'
import { saveDocument, loadDocument, getAllDocuments, deleteDocument } from './utils/db'
import { Document, Heading } from './types'

function App() {
  const [content, setContent] = useState<string>('')
  const [title, setTitle] = useState<string>('新規ドキュメント')
  const [headings, setHeadings] = useState<Heading[]>([])
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false)
  const [showDocList, setShowDocList] = useState<boolean>(false)
  const [currentDocId, setCurrentDocId] = useState<number | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const editorRef = useRef<EditorRef>(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  useEffect(() => {
    const extractedHeadings = extractHeadings(content)
    setHeadings(extractedHeadings)
  }, [content])

  const extractHeadings = (text: string): Heading[] => {
    const lines = text.split('\n')
    const headingRegex = /^(#{1,6})\s+(.+)$/
    const headings: Heading[] = []

    lines.forEach((line, index) => {
      const match = line.match(headingRegex)
      if (match) {
        headings.push({
          level: match[1].length,
          text: match[2],
          line: index
        })
      }
    })

    return headings
  }

  const loadDocuments = async () => {
    const docs = await getAllDocuments()
    setDocuments(docs)
  }

  const handleSave = async () => {
    const docId = await saveDocument({
      id: currentDocId ?? undefined,
      title,
      content,
      updatedAt: new Date().toISOString()
    })
    setCurrentDocId(docId)
    await loadDocuments()
    alert('保存しました')
  }

  const handleLoadDocument = async (doc: Document) => {
    const loadedDoc = await loadDocument(doc.id!)
    if (loadedDoc) {
      setTitle(loadedDoc.title)
      setContent(loadedDoc.content)
      setCurrentDocId(loadedDoc.id!)
      setShowDocList(false)
    }
  }

  const handleDeleteDocument = async (docId: number) => {
    if (window.confirm('本当に削除しますか？')) {
      await deleteDocument(docId)
      if (docId === currentDocId) {
        setTitle('新規ドキュメント')
        setContent('')
        setCurrentDocId(null)
      }
      await loadDocuments()
    }
  }

  const handleNewDocument = () => {
    setTitle('新規ドキュメント')
    setContent('')
    setCurrentDocId(null)
    setShowDocList(false)
  }

  const scrollToHeading = (lineNumber: number) => {
    if (editorRef.current) {
      editorRef.current.scrollToLine(lineNumber)
    }
    setSidebarOpen(false)
  }

  return (
    <div className="flex flex-col h-screen w-screen relative">
      <header className="flex items-center p-2 bg-blue-600 text-white shadow-md sticky top-0 z-[100] gap-2">
        <button className="bg-white/20 border-0 text-white p-2 text-xl cursor-pointer rounded min-w-[40px] h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95" onClick={() => setSidebarOpen(!sidebarOpen)}>
          ☰
        </button>
        <input
          type="text"
          className="flex-1 bg-white/90 border-0 p-2 text-base rounded text-gray-800 focus:outline-none focus:ring-2 focus:ring-white/50 focus:ring-offset-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="タイトル"
        />
        <button className="bg-white/20 border-0 text-white p-2 text-xl cursor-pointer rounded min-w-[40px] h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95" onClick={handleSave}>
          💾
        </button>
        <button className="bg-white/20 border-0 text-white p-2 text-xl cursor-pointer rounded min-w-[40px] h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95" onClick={() => setShowDocList(!showDocList)}>
          📋
        </button>
      </header>

      <Sidebar
        isOpen={sidebarOpen}
        headings={headings}
        onHeadingClick={scrollToHeading}
        onClose={() => setSidebarOpen(false)}
      />

      {showDocList && (
        <DocumentList
          documents={documents}
          onLoadDocument={handleLoadDocument}
          onDeleteDocument={handleDeleteDocument}
          onNewDocument={handleNewDocument}
          onClose={() => setShowDocList(false)}
        />
      )}

      <main className="flex-1 overflow-hidden bg-white">
        <Editor
          ref={editorRef}
          content={content}
          onChange={setContent}
        />
      </main>
    </div>
  )
}

export default App