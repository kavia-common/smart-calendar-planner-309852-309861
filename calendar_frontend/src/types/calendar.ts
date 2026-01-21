export type CategoryId = 'work' | 'personal' | 'health' | 'social' | 'focus'

export type ReminderKind = 'none' | 'dot' | 'bell'

export interface CalendarEvent {
  id: string
  title: string
  description?: string
  categoryId: CategoryId
  location?: string

  /** ISO string */
  start: string
  /** ISO string */
  end: string

  /** UI-only reminder indicator */
  reminder: ReminderKind

  createdAt: string
  updatedAt: string
}

export interface Category {
  id: CategoryId
  name: string
  color: string
}
