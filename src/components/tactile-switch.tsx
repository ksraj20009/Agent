"use client";

export function TactileSwitch({
  id,
  checked,
  onChange,
  disabled,
  label,
  variant = "danger",
}: {
  id?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label: string;
  variant?: "danger" | "mint";
}) {
  return (
    <label
      htmlFor={id}
      className="inline-flex items-center justify-center min-w-[42px] min-h-[36px] cursor-pointer select-none shrink-0"
    >
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className={`ag-switch ${variant === "mint" ? "ag-switch-mint" : ""}`}
      />
    </label>
  );
}
