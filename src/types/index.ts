export interface Document {
  id?: number
  title: string
  content: string
  updatedAt: string
}

export interface Heading {
  level: number
  text: string
  line: number
}