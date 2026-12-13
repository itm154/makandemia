const variants = {
  primary: "bg-gr text-bg",
  secondary: "bg-bg-2 border-ui-3 border",
  destructive: "bg-re text-bg",
};

export function Button({
  variant = "primary",
  class: className = "",
  children,
  ...props
}) {
  return (
    <button
      type="button"
      class={`btn ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
