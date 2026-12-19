import { Check } from "lucide-preact";

export function Checkbox({
  label = "",
  checked = false,
  onChange,
  error = "",
  id,
  class: className = "",
  ...props
}) {
  return (
    <label for={id} class={`choice-pill ${error ? "error" : ""} ${className}`}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        class="peer sr-only"
        {...props}
      />
      <span class="choice-indicator rounded peer-checked:[&>svg]:scale-100">
        <Check class="h-3 w-3 scale-0 stroke-3 transition-transform" />
      </span>
      <span class="truncate">{label}</span>
    </label>
  );
}
