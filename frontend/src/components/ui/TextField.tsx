import { type ComponentProps, useId, useState } from 'react';

type Props = ComponentProps<'input'> & { label: string; hint?: string; error?: string };

/** An input with a visible label. Passwords get a button to show what was typed. */
export function TextField({ label, hint, error, type = 'text', ...props }: Props) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === 'password';
  const description = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          type={isPassword && shown ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={description ? `${id}-description` : undefined}
          className={`min-h-12 w-full min-w-0 rounded-lg border bg-white px-3 ${error ? 'border-red-700' : 'border-sage-700'}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
            className="min-h-12 shrink-0 rounded-lg border border-sage-300 bg-white px-3 text-sm"
          >
            Show<span className="sr-only"> password</span>
          </button>
        )}
      </div>
      {description && (
        <p
          id={`${id}-description`}
          className={`mt-1 text-sm ${error ? 'text-red-700' : 'text-sage-700'}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
