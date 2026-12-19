export function RadioGroup({
  label = "",
  name,
  options = [],
  value,
  onChange,
  error = "",
  columns = 2,
  class: className = "",
}) {
  const labelId = `${name}-label`;
  const gridClass = columns === 1 ? "grid-cols-1" : "grid-cols-2";

  return (
    <div
      role="radiogroup"
      aria-labelledby={label ? labelId : undefined}
      class={`flex flex-col gap-1.5 ${className}`}
    >
      {label && (
        <span id={labelId} class="px-1">
          {label}
        </span>
      )}
      <div class={`grid gap-2 ${gridClass}`}>
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              for={id}
              class={`choice-pill ${error ? "error" : ""}`}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={onChange}
                class="peer sr-only"
              />
              <span class="choice-indicator rounded-full peer-checked:[&>span]:scale-100">
                <span class="bg-bg h-1.5 w-1.5 scale-0 rounded-full transition-transform" />
              </span>
              <span class="truncate">{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && <p class="text-re px-1 text-xs">{error}</p>}
    </div>
  );
}
