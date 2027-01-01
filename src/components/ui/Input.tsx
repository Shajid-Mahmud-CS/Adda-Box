
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
  Children,
  isValidElement,
} from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const baseField =
  'w-full rounded-xl bg-midnight-950/70 border border-white/10 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-cyan-400/50 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, id, ...props }, ref) => {
    const fieldId = id || props.name;

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-medium text-slate-300">
            {label}
          </label>
        )}

        <input
          ref={ref}
          id={fieldId}
          className={cn(
            baseField,
            error && 'border-rose-400/60 focus:border-rose-400 focus:ring-rose-400/20',
            className
          )}
          {...props}
        />

        {error && <p className="text-xs text-rose-300">{error}</p>}
        {!error && hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const fieldId = id || props.name;

    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-xs font-medium text-slate-300">
            {label}
          </label>
        )}

        <textarea
          ref={ref}
          id={fieldId}
          className={cn(
            baseField,
            'min-h-[96px] resize-y',
            error && 'border-rose-400/60',
            className
          )}
          {...props}
        />

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

// Custom Select

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

interface OptionItem {
  value: string;
  label: ReactNode;
  disabled: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      error,
      id,
      children,
      value,
      defaultValue,
      onChange,
      disabled,
      name,
      required,
      ...props
    },
    forwardedRef
  ) => {
    const fieldId = id || name;
    const wrapperRef = useRef<HTMLDivElement>(null);
    const selectRef = useRef<HTMLSelectElement>(null);

    const [open, setOpen] = useState(false);
    const [selectedValue, setSelectedValue] = useState(
      String(value ?? defaultValue ?? '')
    );

    const isControlled = value !== undefined;

    const options: OptionItem[] = Children.toArray(children)
      .filter(isValidElement)
      .map((child) => {
        const option = child as React.ReactElement<{
          value?: string | number;
          disabled?: boolean;
          children?: ReactNode;
        }>;

        return {
          value: String(option.props.value ?? ''),
          label: option.props.children,
          disabled: Boolean(option.props.disabled),
        };
      });

    useEffect(() => {
      if (isControlled) {
        setSelectedValue(String(value));
      }
    }, [value, isControlled]);

    useEffect(() => {
      const handleOutsideClick = (event: MouseEvent) => {
        if (
          wrapperRef.current &&
          !wrapperRef.current.contains(event.target as Node)
        ) {
          setOpen(false);
        }
      };

      const handleEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          setOpen(false);
        }
      };

      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleEscape);

      return () => {
        document.removeEventListener('mousedown', handleOutsideClick);
        document.removeEventListener('keydown', handleEscape);
      };
    }, []);

    const selectedOption = options.find(
      (option) => option.value === selectedValue
    );

    const handleSelect = (option: OptionItem) => {
      if (option.disabled) return;

      setSelectedValue(option.value);
      setOpen(false);

      if (selectRef.current) {
        selectRef.current.value = option.value;
        selectRef.current.dispatchEvent(
          new Event('change', { bubbles: true })
        );
      }
    };

    return (
      <div ref={wrapperRef} className="relative w-full space-y-1.5">
        {label && (
          <label
            htmlFor={fieldId}
            className="block text-xs font-medium text-slate-300"
          >
            {label}
          </label>
        )}

        {/* Hidden native select for form compatibility */}
        <select
          ref={(node) => {
            (selectRef as React.MutableRefObject<HTMLSelectElement | null>).current = node;

            if (typeof forwardedRef === 'function') {
              forwardedRef(node);
            } else if (forwardedRef) {
              forwardedRef.current = node;
            }
          }}
          id={fieldId}
          name={name}
          required={required}
          disabled={disabled}
          value={selectedValue}
          onChange={onChange}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute h-px w-px opacity-0"
        >
          {children}
        </select>

        {/* Dropdown trigger */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((previous) => !previous)}
          className={cn(
            baseField,
            'flex items-center justify-between gap-3 text-left',
            'cursor-pointer hover:border-red-500/50',
            open && 'border-red-500/70 ring-2 ring-red-500/10',
            error && 'border-rose-400/60',
            disabled && 'cursor-not-allowed opacity-50',
            className
          )}
          aria-haspopup="listbox"
          aria-expanded={open}
        >
          <span className={cn(!selectedOption && 'text-slate-500')}>
            {selectedOption?.label ?? 'Select an option'}
          </span>

          <ChevronDown
            size={17}
            className={cn(
              'shrink-0 text-slate-400 transition-transform duration-300',
              open && 'rotate-180 text-red-400'
            )}
          />
        </button>

        {/* Custom dropdown popup */}
        <div
          className={cn(
            'absolute left-0 right-0 top-full z-50 mt-2 origin-top',
            'rounded-xl border border-red-500/20',
            'bg-[#10131f] shadow-[0_12px_35px_rgba(0,0,0,0.45)]',
            'transition-all duration-200 ease-out',
            open
              ? 'visible translate-y-0 scale-100 opacity-100'
              : 'invisible -translate-y-2 scale-[0.98] opacity-0 pointer-events-none'
          )}
        >
          <div
            role="listbox"
            className="max-h-60 overflow-y-auto p-1.5"
          >
            {options.map((option) => {
              const isSelected = option.value === selectedValue;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={option.disabled}
                  onClick={() => handleSelect(option)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3',
                    'rounded-lg px-3 py-2.5 text-left text-sm',
                    'transition-all duration-150',
                    isSelected
                      ? 'bg-red-500/15 text-red-400'
                      : 'text-slate-300 hover:bg-red-500/10 hover:text-white',
                    option.disabled && 'cursor-not-allowed opacity-40'
                  )}
                >
                  <span>{option.label}</span>

                  {isSelected && (
                    <Check size={16} className="shrink-0 text-red-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {error && <p className="text-xs text-rose-300">{error}</p>}
      </div>
    );
  }
);

Select.displayName = 'Select';
