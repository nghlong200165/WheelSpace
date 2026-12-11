"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { TextField } from "@/components/ui/fields";
import { WARD_NOT_LISTED, canonicalWard, hasWardList, searchWards, type WardOption } from "@/lib/wards";

// "Phường / Xã": a search-as-you-type list for provinces that have one (TP. Hồ Chí Minh, post-2025
// names, also found by the old district), a plain text box for the others. The typed text is what
// is submitted; the server keeps only names from the list and stores the official spelling.
export function WardField({
  province,
  label,
  defaultValue,
  error,
}: {
  province: string;
  label: string;
  defaultValue?: string;
  error?: string;
}) {
  if (!hasWardList(province)) {
    return <TextField label={label} name="ward" defaultValue={defaultValue} error={error} />;
  }
  return <WardCombobox province={province} label={label} defaultValue={defaultValue} error={error} />;
}

function WardCombobox({ province, label, defaultValue = "", error }: { province: string; label: string; defaultValue?: string; error?: string }) {
  const listId = useId();
  const [query, setQuery] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const options: WardOption[] = open ? searchWards(province, query) : [];
  // Checked as soon as the customer leaves the box, not only after submitting.
  const localError = touched && query.trim() && canonicalWard(province, query) === null ? WARD_NOT_LISTED : undefined;
  const shownError = localError ?? error;

  function pick(option: WardOption) {
    setQuery(option.name);
    setOpen(false);
    setTouched(true);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open || options.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter") {
      // Picks the highlighted ward instead of submitting the form.
      e.preventDefault();
      pick(options[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="ward" className="text-[13px]">
        {label}
      </label>
      <div className="relative">
        <input
          id="ward"
          name="ward"
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open && options.length > 0}
          aria-controls={listId}
          aria-activedescendant={open && options.length > 0 ? `${listId}-${active}` : undefined}
          aria-invalid={!!shownError}
          aria-describedby={shownError ? "ward-error" : "ward-hint"}
          value={query}
          placeholder="Gõ tên phường hoặc quận cũ"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
            setTouched(false);
          }}
          onFocus={() => setOpen(true)}
          // Lets a click on a suggestion land before the list closes.
          onBlur={() => setTimeout(() => (setOpen(false), setTouched(true)), 120)}
          onKeyDown={onKeyDown}
          className="h-11 w-full border border-line bg-surface px-3.5 text-sm text-ink outline-none transition-colors focus:border-ink aria-invalid:border-accent"
        />
        {open && options.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto border border-line bg-surface py-1 shadow-[0_12px_28px_rgba(18,18,18,0.10)]"
          >
            {options.map((o, i) => (
              <li
                key={o.name}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer flex-col px-3.5 py-2 ${i === active ? "bg-ground" : ""}`}
              >
                <span className="text-sm">{o.name}</span>
                <span className="text-xs text-muted">Trước đây: {o.former.join(", ")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {shownError ? (
        <span id="ward-error" className="text-xs text-accent">
          {shownError}
        </span>
      ) : (
        <span id="ward-hint" className="text-xs text-muted">
          Tên phường / xã mới từ 01/7/2025. Không nhớ tên mới? Gõ quận cũ, VD: &quot;quận 3&quot;, &quot;thủ đức&quot;.
        </span>
      )}
    </div>
  );
}
