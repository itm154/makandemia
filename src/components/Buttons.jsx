const variants = {
  primary: "bg-ctp-green text-ctp-base",
  secondary: "bg-ctp-mantle border-ctp-surface0 border",
  destructive: "bg-ctp-red text-ctp-base",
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
