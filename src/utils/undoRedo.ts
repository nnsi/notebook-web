export interface HistoryEntry {
  timestamp: number
  type: 'content' | 'title'
  oldValue: string
  newValue: string
  cursorPosition?: number
}

export class UndoRedoManager {
  private undoStack: HistoryEntry[] = []
  private redoStack: HistoryEntry[] = []
  private maxStackSize: number = 100
  private isApplyingHistory: boolean = false
  private lastValue: { content: string; title: string } = { content: '', title: '' }
  private debounceTimer: NodeJS.Timeout | null = null
  private minChangeInterval: number = 500

  constructor(initialContent: string = '', initialTitle: string = '') {
    this.lastValue = { content: initialContent, title: initialTitle }
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0
  }

  public pushChange(type: 'content' | 'title', newValue: string, cursorPosition?: number): void {
    if (this.isApplyingHistory) return

    const oldValue = type === 'content' ? this.lastValue.content : this.lastValue.title

    if (oldValue === newValue) return

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
    }

    this.debounceTimer = setTimeout(() => {
      const entry: HistoryEntry = {
        timestamp: Date.now(),
        type,
        oldValue,
        newValue,
        cursorPosition
      }

      this.undoStack.push(entry)
      if (this.undoStack.length > this.maxStackSize) {
        this.undoStack.shift()
      }

      this.redoStack = []

      if (type === 'content') {
        this.lastValue.content = newValue
      } else {
        this.lastValue.title = newValue
      }
    }, this.minChangeInterval)
  }

  public forcePushChange(type: 'content' | 'title', newValue: string, cursorPosition?: number): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }

    const oldValue = type === 'content' ? this.lastValue.content : this.lastValue.title

    if (oldValue === newValue) return

    const entry: HistoryEntry = {
      timestamp: Date.now(),
      type,
      oldValue,
      newValue,
      cursorPosition
    }

    this.undoStack.push(entry)
    if (this.undoStack.length > this.maxStackSize) {
      this.undoStack.shift()
    }

    this.redoStack = []

    if (type === 'content') {
      this.lastValue.content = newValue
    } else {
      this.lastValue.title = newValue
    }
  }

  public undo(): { type: 'content' | 'title'; value: string; cursorPosition?: number } | null {
    if (!this.canUndo()) return null

    const entry = this.undoStack.pop()!
    this.redoStack.push(entry)

    this.isApplyingHistory = true

    if (entry.type === 'content') {
      this.lastValue.content = entry.oldValue
    } else {
      this.lastValue.title = entry.oldValue
    }

    setTimeout(() => {
      this.isApplyingHistory = false
    }, 100)

    return {
      type: entry.type,
      value: entry.oldValue,
      cursorPosition: entry.cursorPosition
    }
  }

  public redo(): { type: 'content' | 'title'; value: string; cursorPosition?: number } | null {
    if (!this.canRedo()) return null

    const entry = this.redoStack.pop()!
    this.undoStack.push(entry)

    this.isApplyingHistory = true

    if (entry.type === 'content') {
      this.lastValue.content = entry.newValue
    } else {
      this.lastValue.title = entry.newValue
    }

    setTimeout(() => {
      this.isApplyingHistory = false
    }, 100)

    return {
      type: entry.type,
      value: entry.newValue,
      cursorPosition: entry.cursorPosition
    }
  }

  public clear(): void {
    this.undoStack = []
    this.redoStack = []
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }
  }

  public updateLastValue(content: string, title: string): void {
    this.lastValue = { content, title }
  }

  public getStackSizes(): { undoSize: number; redoSize: number } {
    return {
      undoSize: this.undoStack.length,
      redoSize: this.redoStack.length
    }
  }
}