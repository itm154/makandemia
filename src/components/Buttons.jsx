const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  destructive: "btn-destructive",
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
