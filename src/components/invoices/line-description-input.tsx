import { useId, useState, type KeyboardEvent } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { InvoiceItem } from '@/types/invoice';

type LineDescriptionInputProps = {
  registration: UseFormRegisterReturn;
  value: string;
  items: InvoiceItem[];
  onSelect: (item: InvoiceItem) => void;
  invalid: boolean;
  placeholder: string;
};

/** Texto libre que sugiere ítems guardados al enfocar o escribir. */
export function LineDescriptionInput({
  registration,
  value,
  items,
  onSelect,
  invalid,
  placeholder,
}: LineDescriptionInputProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = value.trim().toLowerCase();
  const matches = items.filter((item) => item.description.toLowerCase().includes(query));
  const visible = open && matches.length > 0;

  const show = () => {
    setOpen(true);
    setActive(-1);
  };
  const select = (item: InvoiceItem) => {
    onSelect(item);
    setOpen(false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (matches.length === 0) return;
      e.preventDefault();
      if (!visible) return show();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) =>
        i < 0 && step < 0 ? matches.length - 1 : (i + step + matches.length) % matches.length
      );
    } else if (e.key === 'Enter' && visible && matches[active]) {
      // Elige el ítem en vez de enviar el formulario
      e.preventDefault();
      select(matches[active]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Input
        {...registration}
        id={registration.name}
        role="combobox"
        aria-expanded={visible}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={visible && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        autoComplete="off"
        placeholder={placeholder}
        onFocus={show}
        onClick={show}
        onChange={(e) => {
          show();
          return registration.onChange(e);
        }}
        onBlur={(e) => {
          setOpen(false);
          return registration.onBlur(e);
        }}
        onKeyDown={onKeyDown}
      />
      {visible && (
        <ul
          id={listId}
          role="listbox"
          // Evita que el input pierda el foco antes del click
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border bg-popover p-1 shadow-md"
        >
          {matches.map((item, i) => (
            <li
              key={item.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => select(item)}
              className={cn(
                'flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 text-sm hover:bg-muted md:min-h-9',
                i === active && 'bg-muted'
              )}
            >
              <span className="truncate">{item.description}</span>
              <span className="font-mono text-xs whitespace-nowrap text-muted-foreground">
                {formatMoney(item.rate, item.currency)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
