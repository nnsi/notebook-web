import { openDB, IDBPDatabase } from 'idb'
import { Document, Snapshot } from '../types'

const DB_NAME = 'NotebookDB'
const DB_VERSION = 2
const STORE_NAME = 'documents'
const SNAPSHOT_STORE = 'snapshots'

const getDB = async (): Promise<IDBPDatabase> => {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true
        })
        store.createIndex('updatedAt', 'updatedAt')
      }

      if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
        const snapshotStore = db.createObjectStore(SNAPSHOT_STORE, {
          keyPath: 'id',
          autoIncrement: true
        })
        snapshotStore.createIndex('documentId', 'documentId')
        snapshotStore.createIndex('createdAt', 'createdAt')
      }
    }
  })
}

export const saveDocument = async (document: Document): Promise<number> => {
  const db = await getDB()
  const tx = db.transaction(STORE_NAME, 'readwrite')
  const store = tx.objectStore(STORE_NAME)

  if (document.id) {
    await store.put(document)
    await tx.done
    return document.id
  } else {
    // 新規ドキュメントの場合、idフィールドを削除してからaddする
    const { id, ...docWithoutId } = document
    const newId = await store.add(docWithoutId)
    await tx.done
    return newId as number
  }
}

export const loadDocument = async (id: number): Promise<Document | undefined> => {
  const db = await getDB()
  const document = await db.get(STORE_NAME, id)
  return document as Document | undefined
}

export const getAllDocuments = async (): Promise<Document[]> => {
  const db = await getDB()
  const tx = db.transaction(STORE_NAME, 'readonly')
  const store = tx.objectStore(STORE_NAME)
  const index = store.index('updatedAt')
  const documents = await index.getAll()
  documents.reverse()
  return documents as Document[]
}

export const deleteDocument = async (id: number): Promise<void> => {
  const db = await getDB()
  const tx = db.transaction([STORE_NAME, SNAPSHOT_STORE], 'readwrite')

  await tx.objectStore(STORE_NAME).delete(id)

  const snapshotStore = tx.objectStore(SNAPSHOT_STORE)
  const index = snapshotStore.index('documentId')
  const snapshots = await index.getAllKeys(id)

  for (const key of snapshots) {
    await snapshotStore.delete(key)
  }

  await tx.done
}

export const saveSnapshot = async (snapshot: Snapshot): Promise<number> => {
  const db = await getDB()
  const tx = db.transaction(SNAPSHOT_STORE, 'readwrite')
  const store = tx.objectStore(SNAPSHOT_STORE)

  const { id, ...snapshotWithoutId } = snapshot
  const newId = await store.add(snapshotWithoutId)
  await tx.done
  return newId as number
}

export const getSnapshots = async (documentId: number): Promise<Snapshot[]> => {
  const db = await getDB()
  const tx = db.transaction(SNAPSHOT_STORE, 'readonly')
  const store = tx.objectStore(SNAPSHOT_STORE)
  const index = store.index('documentId')
  const snapshots = await index.getAll(documentId)

  snapshots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return snapshots as Snapshot[]
}

export const deleteSnapshot = async (id: number): Promise<void> => {
  const db = await getDB()
  await db.delete(SNAPSHOT_STORE, id)
}