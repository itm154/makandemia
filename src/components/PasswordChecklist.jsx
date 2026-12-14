import { Check, X } from "lucide-preact";
import { PASSWORD_RULES } from "../lib/checkPassword";

export function PasswordChecklist({ password = "" }) {
  const hasInput = password.length > 0;

  return (
    <ul class="flex flex-col gap-1 text-sm">
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(password);
        const colorClass = !hasInput
          ? "text-tx-3"
          : passed
            ? "text-gr"
            : "text-re";

        return (
          <li key={rule.id} class={`flex items-center gap-2 ${colorClass}`}>
            {passed ? (
              <Check class="h-4 w-4 shrink-0" />
            ) : (
              <X class="h-4 w-4 shrink-0" />
            )}
            <span>{rule.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
