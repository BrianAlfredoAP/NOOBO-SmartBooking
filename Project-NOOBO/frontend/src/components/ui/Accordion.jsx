import { useId, useState } from 'react'

function AccordionItem({
  title,
  children,
  icon,
  defaultOpen = false,
  className = '',
  triggerClassName = '',
  contentClassName = '',
  stopPropagation = false,
}) {
  const [open, setOpen] = useState(defaultOpen)
  const panelId = useId()
  const buttonId = useId()

  const handleClick = (event) => {
    if (stopPropagation) {
      event.preventDefault()
      event.stopPropagation()
    }
    setOpen((current) => !current)
  }

  return (
    <div className={`ui-accordion ${open ? 'is-open' : ''} ${className}`.trim()} data-open={open ? 'true' : 'false'}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className={`ui-accordion__trigger ${triggerClassName}`.trim()}
        id={buttonId}
        onClick={handleClick}
        type="button"
      >
        <span className="ui-accordion__title">{title}</span>
        {icon && <span aria-hidden="true" className="ui-accordion__icon">{icon}</span>}
      </button>
      <div
        aria-labelledby={buttonId}
        className="ui-accordion__panel"
        id={panelId}
        role="region"
      >
        <div className={`ui-accordion__content ${contentClassName}`.trim()}>
          {children}
        </div>
      </div>
    </div>
  )
}

export default AccordionItem
