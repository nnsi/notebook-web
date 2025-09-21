export interface Document {
  id?: number
  title: string
  content: string
  updatedAt: string
}

export interface Snapshot {
  id?: number
  documentId: number
  title: string
  content: string
  createdAt: string
  description?: string
}

export interface Heading {
  level: number
  text: string
  line: number
}