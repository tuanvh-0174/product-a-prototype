"use client";

type RadioChoiceGroupProps = {
  /** Input name; the first radio's id is `${name}-0` (focus target after a failed submit). */
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  /** "" = nothing chosen (no default, BR-006). */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

/**
 * Native radio group with a visible legend (arrow keys move the choice, Tab leaves the group),
 * large touch targets for tablets, and the error tied to every radio via aria-describedby.
 * Used for the lot unit (SCR-lot-intake E05) and the appraisal result (SCR-lot-appraisal E03).
 */
export function RadioChoiceGroup({ name, legend, options, value, onChange, error, required, disabled }: RadioChoiceGroupProps) {
  const errorId = `${name}-error`;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option, index) => (
          <label
            key={option.value}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-input px-3 text-sm transition-colors has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50"
          >
            <input
              type="radio"
              id={`${name}-${index}`}
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={disabled}
              onChange={() => onChange(option.value)}
              aria-describedby={error ? errorId : undefined}
              className="size-4 accent-primary outline-none"
            />
            {option.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
