import { useEffect, useRef, useState, type JSX, type ReactNode } from 'react'
import './Menu.css'

export interface MenuItem {
  label: string
  icon?: ReactNode
  onSelect: () => void
  disabled?: boolean
  danger?: boolean
}

/** Menu entries; a `{ separator: true }` renders a divider line. */
export type MenuEntry = MenuItem | { separator: true }

interface MenuProps {
  /** Button content (icon or label). */
  trigger: ReactNode
  triggerClassName?: string
  items: MenuEntry[]
  align?: 'left' | 'right'
  ariaLabel?: string
}

/** Lightweight dropdown menu; closes on outside click or Escape. */
export function Menu({
  trigger,
  triggerClassName = 'btn btn--icon',
  items,
  align = 'right',
  ariaLabel,
}: MenuProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent): void {
      const target = event.target as Node | null
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div className="menu" ref={containerRef}>
      <button
        type="button"
        className={triggerClassName}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((value) => !value)}
      >
        {trigger}
      </button>
      {open && (
        <div
          className={`menu-list menu-list--${align}`}
          role="menu"
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false)
          }}
        >
          {items.map((item, index) =>
            'separator' in item ? (
              <div key={`sep-${index}`} className="menu-separator" role="separator" />
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={item.danger ? 'menu-item menu-item--danger' : 'menu-item'}
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false)
                  item.onSelect()
                }}
              >
                {item.icon && <span className="menu-item-icon">{item.icon}</span>}
                <span>{item.label}</span>
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}