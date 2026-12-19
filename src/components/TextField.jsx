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
        class={`${className} text-input`}
        aria-invalid={!!error}
        {...props}
      />
      {error && <p class="text-re px-1 text-xs">{error}</p>}
    </div>
  );
}
