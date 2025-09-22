import React, { useState, useEffect, useRef, useCallback } from 'react'
import Editor, { EditorRef } from './components/Editor'
import Sidebar from './components/Sidebar'
import DocumentList from './components/DocumentList'
import SnapshotList from './components/SnapshotList'
import { saveDocument, loadDocument, getAllDocuments, deleteDocument, saveSnapshot, getSnapshots, deleteSnapshot } from './utils/db'
import { Document, Heading, Snapshot } from './types'
import useDebounce from './hooks/useDebounce'
import { UndoRedoManager } from './utils/undoRedo'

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
  const [canUndo, setCanUndo] = useState<boolean>(false)
  const [canRedo, setCanRedo] = useState<boolean>(false)
  const [copied, setCopied] = useState<boolean>(false)
  const [isInitialLoad, setIsInitialLoad] = useState<boolean>(true)
  const editorRef = useRef<EditorRef>(null)
  const undoRedoManager = useRef<UndoRedoManager>(new UndoRedoManager('', '新規ドキュメント'))

  const debouncedContent = useDebounce(content, 1000)
  const debouncedTitle = useDebounce(title, 1000)

  const handleUndo = useCallback(() => {
    const result = undoRedoManager.current.undo()
    if (result) {
      if (result.type === 'content') {
        setContent(result.value)
        if (result.cursorPosition !== undefined && editorRef.current) {
          setTimeout(() => {
            editorRef.current?.setCursorPosition(result.cursorPosition!)
          }, 0)
        }
      } else {
        setTitle(result.value)
      }
    }
    setCanUndo(undoRedoManager.current.canUndo())
    setCanRedo(undoRedoManager.current.canRedo())
  }, [])

  const handleRedo = useCallback(() => {
    const result = undoRedoManager.current.redo()
    if (result) {
      if (result.type === 'content') {
        setContent(result.value)
        if (result.cursorPosition !== undefined && editorRef.current) {
          setTimeout(() => {
            editorRef.current?.setCursorPosition(result.cursorPosition!)
          }, 0)
        }
      } else {
        setTitle(result.value)
      }
    }
    setCanUndo(undoRedoManager.current.canUndo())
    setCanRedo(undoRedoManager.current.canRedo())
  }, [])

  const handleContentChange = useCallback((newContent: string) => {
    const cursorPosition = editorRef.current?.getCursorPosition() || 0
    undoRedoManager.current.pushChange('content', newContent, cursorPosition)
    setContent(newContent)
    setTimeout(() => {
      setCanUndo(undoRedoManager.current.canUndo())
      setCanRedo(undoRedoManager.current.canRedo())
    }, 600)
  }, [])

  const handleTitleChange = useCallback((newTitle: string) => {
    undoRedoManager.current.pushChange('title', newTitle)
    setTitle(newTitle)
    setTimeout(() => {
      setCanUndo(undoRedoManager.current.canUndo())
      setCanRedo(undoRedoManager.current.canRedo())
    }, 600)
  }, [])

  useEffect(() => {
    loadDocuments().then(async () => {
      // 保存されているドキュメントIDを取得
      const savedDocId = localStorage.getItem('lastDocumentId')
      if (savedDocId) {
        const docId = parseInt(savedDocId, 10)
        const doc = await loadDocument(docId)
        if (doc) {
          setTitle(doc.title)
          setContent(doc.content)
          setCurrentDocId(doc.id!)
          const snaps = await getSnapshots(doc.id!)
          setSnapshots(snaps)
          undoRedoManager.current.clear()
          undoRedoManager.current.updateLastValue(doc.content, doc.title)
          setCanUndo(false)
          setCanRedo(false)
        }
      }
      setIsInitialLoad(false)
    })
  }, [])

  useEffect(() => {
    // 初回読み込み時はlocalStorageを更新しない
    if (isInitialLoad) return

    // 現在のドキュメントIDをlocalStorageに保存
    if (currentDocId !== null) {
      localStorage.setItem('lastDocumentId', currentDocId.toString())
    } else {
      localStorage.removeItem('lastDocumentId')
    }
  }, [currentDocId, isInitialLoad])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        handleUndo()
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault()
        handleRedo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleUndo, handleRedo])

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
      undoRedoManager.current.clear()
      undoRedoManager.current.updateLastValue(loadedDoc.content, loadedDoc.title)
      setCanUndo(false)
      setCanRedo(false)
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
    undoRedoManager.current.clear()
    undoRedoManager.current.updateLastValue('', '新規ドキュメント')
    setCanUndo(false)
    setCanRedo(false)
  }

  const handleCopyAll = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('コピーに失敗しました:', err)
      alert('コピーに失敗しました')
    }
  }

  const scrollToHeading = (lineNumber: number) => {
    if (editorRef.current) {
      editorRef.current.scrollToLine(lineNumber)
    }
    setSidebarOpen(false)
  }

  return (
    <div className="flex flex-col h-screen w-screen relative">
      <header className="flex flex-col bg-blue-600 text-white shadow-md sticky top-0 z-[100]">
        {/* 上段: ツールボタン */}
        <div className="flex items-center p-2 gap-1 sm:gap-2 border-b border-white/20">
          <button className="bg-white/20 border-0 text-white p-1.5 sm:p-2 text-lg sm:text-xl cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95 flex-shrink-0" onClick={() => setSidebarOpen(!sidebarOpen)}>
            ☰
          </button>
          <button
            className={`bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-lg cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors ${canUndo ? 'hover:bg-white/30 active:bg-white/40 active:scale-95' : 'opacity-50 cursor-not-allowed'} flex-shrink-0`}
            onClick={handleUndo}
            disabled={!canUndo}
            title="戻る (Ctrl+Z)"
          >
            ↶
          </button>
          <button
            className={`bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-lg cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors ${canRedo ? 'hover:bg-white/30 active:bg-white/40 active:scale-95' : 'opacity-50 cursor-not-allowed'} flex-shrink-0`}
            onClick={handleRedo}
            disabled={!canRedo}
            title="進む (Ctrl+Y)"
          >
            ↷
          </button>
          <button
            className={`bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-xl cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors ${copied ? 'bg-green-500/50' : 'hover:bg-white/30'} active:bg-white/40 active:scale-95 flex-shrink-0`}
            onClick={handleCopyAll}
            title={copied ? 'コピーしました！' : '全文をコピー'}
          >
            {copied ? '✓' : '📄'}
          </button>
          <button className="bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-xl cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95 flex-shrink-0" onClick={handleSaveSnapshot} title="スナップショットを保存">
            📷
          </button>
          <button className="bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-xl cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95 flex-shrink-0" onClick={() => { setShowSnapshots(!showSnapshots); if (!showSnapshots) loadSnapshots(); }} title="スナップショット一覧">
            🕰️
          </button>
          <button className="bg-white/20 border-0 text-white p-1.5 sm:p-2 text-base sm:text-xl cursor-pointer rounded min-w-[36px] h-[36px] sm:min-w-[40px] sm:h-[40px] flex items-center justify-center transition-colors hover:bg-white/30 active:bg-white/40 active:scale-95 flex-shrink-0" onClick={() => setShowDocList(!showDocList)}>
            📋
          </button>
          <div className="hidden sm:flex items-center gap-1 ml-auto">
            {isSaving && (
              <span className="text-white/80 text-xs sm:text-sm">自動保存中...</span>
            )}
            {!isSaving && lastSaved && (
              <span className="text-white/60 text-xs sm:text-sm">
                {new Date(lastSaved).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}に自動保存
              </span>
            )}
          </div>
        </div>
        {/* 下段: タイトル入力欄 */}
        <div className="flex items-center px-2 py-1.5 sm:px-3 sm:py-2">
          <input
            type="text"
            className="flex-1 bg-white/90 border-0 px-3 py-1.5 sm:px-4 sm:py-2 text-sm sm:text-base rounded text-gray-800 focus:outline-none focus:ring-2 focus:ring-white/50"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="ドキュメントタイトル"
          />
        </div>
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
          onChange={handleContentChange}
        />
      </main>
    </div>
  )
}

export default App