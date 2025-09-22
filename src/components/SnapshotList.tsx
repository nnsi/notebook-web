import React from 'react'
import { Snapshot } from '../types'

interface SnapshotListProps {
  snapshots: Snapshot[]
  onRestore: (snapshot: Snapshot) => Promise<void>
  onDelete: (snapshotId: number) => void
  onClose: () => void
}

const SnapshotList: React.FC<SnapshotListProps> = ({
  snapshots,
  onRestore,
  onDelete,
  onClose
}) => {
  return (
    <div className="absolute top-[120px] right-0 bottom-0 w-full sm:w-[400px] bg-white shadow-xl z-[80] flex flex-col">
      <div className="p-4 border-b flex items-center justify-between bg-gray-50">
        <h2 className="text-lg font-semibold text-gray-800">スナップショット</h2>
        <button
          className="text-2xl hover:bg-gray-200 rounded w-8 h-8 flex items-center justify-center"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {snapshots.length === 0 ? (
          <p className="text-gray-500 text-center">スナップショットがありません</p>
        ) : (
          <ul className="space-y-2">
            {snapshots.map((snapshot) => (
              <li key={snapshot.id} className="border rounded-lg p-3 hover:bg-gray-50 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{snapshot.title}</p>
                    <p className="text-sm text-gray-600">
                      {new Date(snapshot.createdAt).toLocaleString('ja-JP')}
                    </p>
                    {snapshot.description && (
                      <p className="text-sm text-gray-500 mt-1">{snapshot.description}</p>
                    )}
                  </div>
                  <button
                    className="text-red-500 hover:text-red-700 ml-2"
                    onClick={() => snapshot.id && onDelete(snapshot.id)}
                  >
                    🗑️
                  </button>
                </div>
                <button
                  className="bg-blue-500 text-white px-3 py-1 rounded hover:bg-blue-600 text-sm"
                  onClick={() => onRestore(snapshot)}
                  title="現在の内容が変更されている場合、復元前に自動的にスナップショットを作成します"
                >
                  復元
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default SnapshotList