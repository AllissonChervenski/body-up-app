import { useId, useState } from 'react';

export function SearchableName({ label, value, onChange, options, onPick, id, required, placeholder }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-options`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = options.slice(0, 12);
  const selected = matches[active];

  function pick(option) {
    setOpen(false);
    setActive(-1);
    onPick(option);
  }

  function keyDown(event) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      setActive(-1);
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!matches.length) return;
      event.preventDefault();
      setOpen(true);
      const previous = active < matches.length ? active : -1;
      const next = event.key === 'ArrowDown' ? (previous + 1) % matches.length
        : previous <= 0 ? matches.length - 1 : previous - 1;
      setActive(next);
      requestAnimationFrame(() => document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: 'nearest' }));
    }
    if (event.key === 'Enter' && open && selected) {
      event.preventDefault();
      pick(selected);
    }
  }

  return <div className="searchable-name" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false);
      setActive(-1);
    }
  }}>
    <label className="field" htmlFor={inputId}>
      <span>{label}</span>
      <input id={inputId} role="combobox" aria-autocomplete="list" aria-expanded={open && matches.length > 0}
        aria-controls={open && matches.length ? listId : undefined}
        aria-activedescendant={open && selected ? `${listId}-${active}` : undefined}
        autoComplete="off" maxLength={100} required={required} pattern={'.*\\S.*'}
        placeholder={placeholder} value={value} onFocus={() => setOpen(true)} onKeyDown={keyDown}
        onChange={event => { onChange(event.target.value); setOpen(true); setActive(-1); }} />
    </label>
    {open && (matches.length ? <ul id={listId} className="search-options" role="listbox" aria-label={label}>
      {matches.map((option, index) => <li key={option.key} id={`${listId}-${index}`} role="option"
        aria-selected={active === index} onPointerDown={event => { event.preventDefault(); }}
        onClick={() => pick(option)}>
        <span>{option.name}</span>{option.detail && <small>{option.detail}</small>}
      </li>)}
    </ul> : <p className="analysis-message" role="status">Nenhum resultado para este nome.</p>)}
  </div>;
}
