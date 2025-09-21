import React, { useState, useEffect, useRef } from 'react'
import Editor, { EditorRef } from './components/Editor'
import Sidebar from './components/Sidebar'
import DocumentList from './components/DocumentList'
import SnapshotList from './components/SnapshotList'
import { saveDocument, loadDocument, getAllDocuments, deleteDocument, saveSnapshot, getSnapshots, deleteSnapshot } from './utils/db'
import { Document, Heading, Snapshot } from './types'
import useDebounce from './hooks/useDebounce'

function App() {
  const [content, setContent] = useState<string>('')
  const [title, setTitle] = useState<string>('新規ドキュメント')
  const [headings, setHeadings] = useState<Heading[]>([])
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false)
  const [showDocList, setShowDocList] = useState<boolean>(false)
  const [currentDocId, setCurrentDocId] = useState<number | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [showSnapshots, setShowSnapshots] = useState<boolean>(false)
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const editorRef = useRef<EditorRef>(null)

  const debouncedContent = useDebounce(content, 1000)
  const debouncedTitle = useDebounce(title, 1000)

  useEffect(() => {
    loadDocuments()
  }, [])

  useEffect(() => {
    if (debouncedContent !== '' || debouncedTitle !== '新規ドキュメント') {
      handleAutoSave()
    }
  }, [debouncedContent, debouncedTitle])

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

  const loadSnapshots = async () => {
    if (currentDocId) {
      const snaps = await getSnapshots(currentDocId)
      setSnapshots(snaps)
    }
  }

  const handleAutoSave = async () => {
    if (content === '' && title === '新規ドキュメント') {
      return
    }

    setIsSaving(true)
    try {
      const docId = await saveDocument({
        id: currentDocId ?? undefined,
        title,
        content,
        updatedAt: new Date().toISOString()
      })
      setCurrentDocId(docId)
      setLastSaved(new Date())
      await loadDocuments()
    } catch (error) {
      console.error('保存エラー:', error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleLoadDocument = async (doc: Document) => {
    const loadedDoc = await loadDocument(doc.id!)
    if (loadedDoc) {
      setTitle(loadedDoc.title)
      setContent(loadedDoc.content)
      setCurrentDocId(loadedDoc.id!)
      setShowDocList(false)
      const snaps = await getSnapshots(loadedDoc.id!)
      setSnapshots(snaps)
    }
  }

  const handleSaveSnapshot = async () => {
    if (!currentDocId) {
      alert('ドキュメントを保存してからスナップショットを作成してください')
      return
    }

    const description = window.prompt('スナップショットの説明（オプション）')

    await saveSnapshot({
      documentId: currentDocId,
      title,
      content,
      createdAt: new Date().toISOString(),
      description: description || undefined
    })

    await loadSnapshots()
    alert('スナップショットを保存しました')
  }

  const handleRestoreSnapshot = async (snapshot: Snapshot) => {
    if (!currentDocId) return

    // 最新のスナップショットを取得
    const latestSnapshots = await getSnapshots(currentDocId)
    const latestSnapshot = latestSnapshots[0]

    // 現在の状態が最新のスナップショットと異なる、または
    // スナップショットが存在しない場合は自動的にスナップショットを作成
    const currentStateChanged = !latestSnapshot ||
                                latestSnapshot.title !== title ||
                                latestSnapshot.content !== content

    if (currentStateChanged) {
      // 復元前の状態を自動的にスナップショットとして保存
      await saveSnapshot({
        documentId: currentDocId,
        title,
        content,
        createdAt: new Date().toISOString(),
        description: '復元前の自動保存'
      })

      // スナップショットリストを更新
      await loadSnapshots()
    }

    // 選択したスナップショットを復元
    setTitle(snapshot.title)
    setContent(snapshot.content)
    setShowSnapshots(false)
  }

  const handleDeleteSnapshot = async (snapshotId: number) => {
    if (window.confirm('本当にスナップショットを削除しますか？')) {
      await deleteSnapshot(snapshotId)
      await loadSnapshots()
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
        <div className="flex items-center gap-2">
          {isSaving && (
            <span className="text-white/80 text-sm">自動保存中...</span>
          )}
          {!isSaving && lastSaved && (
            <span className="text-white/60 text-sm">
              {new Date(lastSaved).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}に自動保存
            </span>
          )}
        </div>
        <button className="bg-white/20 border-0 text-white p-2 text-xl cursor-pointer rounded min-w-[40px] h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95" onClick={handleSaveSnapshot} title="スナップショットを保存">
          📷
        </button>
        <button className="bg-white/20 border-0 text-white p-2 text-xl cursor-pointer rounded min-w-[40px] h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95" onClick={() => { setShowSnapshots(!showSnapshots); if (!showSnapshots) loadSnapshots(); }} title="スナップショット一覧">
          🕰️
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

      {showSnapshots && (
        <SnapshotList
          snapshots={snapshots}
          onRestore={handleRestoreSnapshot}
          onDelete={handleDeleteSnapshot}
          onClose={() => setShowSnapshots(false)}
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