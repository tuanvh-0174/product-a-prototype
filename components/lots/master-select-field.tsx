"use client";

import { FilterSelect } from "@/components/filter-select";
import { FormField } from "@/components/form-field";
import type { MasterRef } from "@/lib/lots/lot-record";

type Props = {
  id: string;
  label: string;
  placeholder: string;
  /** Rows of a master table (A1); shown by name, submitted by id. */
  options: readonly Pick<MasterRef, "id" | "name">[];
  value: string;
  error?: string;
  disabled: boolean;
  onChange: (value: string) => void;
};

/** Required select of one lot master (wholesaler, item, package type) with its label and error. */
export function MasterSelectField({ id, label, placeholder, options, value, error, disabled, onChange }: Props) {
  return (
    <FormField id={id} label={label} required error={error}>
      {(control) => (
        <FilterSelect
          {...control}
          className="h-10"
          value={value}
          placeholder={placeholder}
          options={options.map((option) => ({ value: option.id, label: option.name }))}
          disabled={disabled || options.length === 0}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </FormField>
  );
}
