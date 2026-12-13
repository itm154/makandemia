const stateStyles = {
  default: "border border-ui-3",
  error: "border border-re",
};

export function RadioGroup({
  label = "",
  name,
  options = [],
  value,
  onChange,
  error = "",
  class: className = "",
}) {
  const labelId = `${name}-label`;

  return (
    <div
      role="radiogroup"
      aria-labelledby={label ? labelId : undefined}
      class={`flex flex-col gap-0.5 ${className}`}
    >
      {label && (
        <span id={labelId} class="px-1">
          {label}
        </span>
      )}
      <div class="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              for={id}
              class={`bg-bg has-checked:border-gr flex cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors ${error ? stateStyles.error : stateStyles.default}`}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={onChange}
                class="accent-gr cursor-pointer"
              />
              <span>{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && <p class="text-re px-1 text-xs">{error}</p>}
    </div>
  );
}
