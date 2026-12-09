import { type JSX, type ReactNode } from 'react'
import './SectionRow.css'

interface SectionRowProps {
  title: string
  /** Optional node rendered on the right of the section title. */
  action?: ReactNode
  children: ReactNode
}

/** Titled section with a horizontally scrolling row of cards. */
export function SectionRow({ title, action, children }: SectionRowProps): JSX.Element {
  return (
    <section className="section">
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      <div className="section-row">{children}</div>
    </section>
  )
}