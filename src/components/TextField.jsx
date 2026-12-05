const stateStyles = {
  default: "border-1 border-ctp-surface0",
  error: "border-1 border-ctp-red",
};

export function TextField({
  label = "",
  error = "",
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
      <input
        id={id}
        class={`text-input ${error ? stateStyles.error : stateStyles.default}`}
        aria-invalid={!!error}
        {...props}
      />
      {error && <p class="text-ctp-red px-1 text-xs">{error}</p>}
    </div>
  );
}
