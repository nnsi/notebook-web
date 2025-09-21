import { openDB, IDBPDatabase } from 'idb'
import { Document } from '../types'

const DB_NAME = 'NotebookDB'
const DB_VERSION = 1
const STORE_NAME = 'documents'

const getDB = async (): Promise<IDBPDatabase> => {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true
        })
        store.createIndex('updatedAt', 'updatedAt')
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
    const id = await store.add(document)
    await tx.done
    return id as number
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
  await db.delete(STORE_NAME, id)
}