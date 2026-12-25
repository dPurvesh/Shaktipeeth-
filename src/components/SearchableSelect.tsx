import { ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

interface SearchableSelectProps {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  searchable?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function SearchableSelect({
  options,
  value,
  onChange,
  onBlur,
  placeholder = "Select...",
  searchable = true,
  className = "",
  ariaLabel,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery("");
        onBlur?.();
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
        onBlur?.();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open, onBlur]);

  useEffect(() => {
    if (open && searchable) {
      searchInputRef.current?.focus();
    }
  }, [open, searchable]);

  const handleSelect = (option: string) => {
    onChange(option);
    setOpen(false);
    setQuery("");
    onBlur?.();
  };

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-[#FAF8F5] px-3 py-2 text-left text-xs transition-all focus:outline-none focus:ring-2 focus:ring-[#52685A]/15 ${
          open
            ? "border-[#52685A] bg-[#FCFAF6] ring-2 ring-[#52685A]/15"
            : "border-[#DED8CB] hover:border-[#52685A]/50"
        }`}
      >
        <span className={`truncate ${value ? "text-[#242522]" : "text-[#8C9087]"}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#5B7083] transition-transform duration-150 ${
            open ? "rotate-180 text-[#008F8A]" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-[#DED8CB] bg-[#FCFAF6] shadow-lg"
        >
          {searchable && (
            <div className="relative border-b border-[#DED8CB]/60 p-1.5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8C9087]"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="w-full rounded-lg border border-[#DED8CB]/80 bg-[#FAF8F5] py-1.5 pl-8 pr-2.5 text-xs text-[#242522] placeholder:text-[#8C9087] focus:border-[#52685A] focus:bg-[#FCFAF6] focus:outline-none"
              />
            </div>
          )}

          <ul className="portal-scroll max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-[#8C9087]">No matches found</li>
            ) : (
              filtered.map((option) => {
                const isSelected = option === value;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option)}
                      className={`flex w-full items-center px-3 py-1.5 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-[#52685A]/10 font-semibold text-[#52685A]"
                          : "text-[#242522] hover:bg-[#EEEAE0]"
                      }`}
                    >
                      <span className="truncate">{option}</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
