import React from 'react'
import { Document } from '../types'

interface DocumentListProps {
  documents: Document[]
  onLoadDocument: (doc: Document) => Promise<void>
  onDeleteDocument: (docId: number) => Promise<void>
  onNewDocument: () => void
  onClose: () => void
}

const DocumentList: React.FC<DocumentListProps> = ({
  documents,
  onLoadDocument,
  onDeleteDocument,
  onNewDocument,
  onClose
}) => {
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="fixed top-0 left-0 right-0 bottom-0 bg-black/50 z-[300] flex items-center justify-center animate-in fade-in duration-200 p-4 sm:p-4 md:p-4">
      <div className="bg-white rounded-lg w-full max-w-[500px] max-h-[80vh] md:max-h-[80vh] sm:max-h-screen flex flex-col shadow-[0_4px_20px_rgba(0,0,0,0.15)] animate-in slide-in-from-bottom duration-300">
        <div className="flex items-center justify-between p-4 bg-blue-600 text-white rounded-t-lg">
          <h2 className="text-xl m-0">ドキュメント一覧</h2>
          <button
            className="bg-transparent border-0 text-white text-2xl cursor-pointer p-0 w-[30px] h-[30px] flex items-center justify-center rounded transition-colors hover:bg-white/20"
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <div className="p-4 border-b border-gray-200">
          <button
            className="w-full bg-green-500 text-white border-0 py-3 px-4 text-base rounded cursor-pointer transition-colors hover:bg-green-600 active:scale-[0.98]"
            onClick={onNewDocument}
          >
            + 新規作成
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {documents.length === 0 ? (
            <p className="text-gray-400 text-center mt-8">ドキュメントがありません</p>
          ) : (
            <ul className="list-none">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center p-3 rounded mb-2 bg-gray-50 cursor-pointer transition-colors hover:bg-gray-100 active:bg-gray-200"
                >
                  <div className="flex-1 min-w-0" onClick={() => onLoadDocument(doc)}>
                    <h3 className="text-base m-0 mb-1 text-gray-800 overflow-hidden text-ellipsis whitespace-nowrap">
                      {doc.title}
                    </h3>
                    <p className="text-[0.85rem] text-gray-600 m-0">
                      {formatDate(doc.updatedAt)}
                    </p>
                  </div>
                  <button
                    className="bg-red-500 border-0 text-white p-2 text-base cursor-pointer rounded ml-2 transition-colors hover:bg-red-600 active:scale-95"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (doc.id !== undefined) {
                        onDeleteDocument(doc.id)
                      }
                    }}
                  >
                    🗑️
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export default DocumentList