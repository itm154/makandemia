import { AlertCircle, AlertTriangle, CheckCircle, Info } from "lucide-preact";

const VARIANTS = {
  success: {
    className: "toast-success",
    Icon: CheckCircle,
    role: "status",
  },
  error: {
    className: "toast-error",
    Icon: AlertCircle,
    role: "alert",
  },
  warning: {
    className: "toast-warning",
    Icon: AlertTriangle,
    role: "status",
  },
  info: {
    className: "toast-info",
    Icon: Info,
    role: "status",
  },
};

export function Toast({ message, variant = "success" }) {
  if (!message) return null;

  const { className, Icon, role } = VARIANTS[variant] ?? VARIANTS.success;

  return (
    <div role={role} class={`toast ${className}`}>
      <Icon class="toast-icon" size={20} />
      <span class="toast-message">{message}</span>
    </div>
  );
}
