export function SelectField({
  label = "",
  options = [],
  id,
  class: className = "",
  ...props
}) {
  return (
    <div class="flex flex-col gap-0.5">
      {label && (
        <label class="px-1" for={id}>
          {label}
        </label>
      )}
      <select id={id} class={`text-input ${className}`} {...props}>
        {options.map((opt) => {
          const value = typeof opt === "string" ? opt : opt.value;
          const text = typeof opt === "string" ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
    </div>
  );
}
