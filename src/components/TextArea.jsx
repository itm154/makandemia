const stateStyles = {
  default: "border-1 border-ui-3",
  error: "border-1 border-re",
};

export function TextArea({
  label = "",
  error = "",
  id,
  rows = 5,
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
      <textarea
        id={id}
        rows={rows}
        class={`${className} text-input resize-y ${error ? stateStyles.error : stateStyles.default}`}
        aria-invalid={!!error}
        {...props}
      />
      {error && <p class="text-re px-1 text-xs">{error}</p>}
    </div>
  );
}
