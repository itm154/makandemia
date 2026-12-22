export const PASSWORD_RULES = [
  {
    id: "no-spaces",
    label: "No spaces",
    message: "Password must not contain any spaces",
    test: (password) => !/\s/.test(password),
  },
  {
    id: "length",
    label: "6 to 8 characters",
    message: "Password must be 6 to 8 characters",
    test: (password) => password.length >= 6 && password.length <= 8,
  },
  {
    id: "uppercase",
    label: "At least 1 uppercase letter",
    message: "Password must include at least 1 uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    id: "number",
    label: "At least 1 number",
    message: "Password must include at least 1 number",
    test: (password) => /[0-9]/.test(password),
  },
  {
    id: "special",
    label: "At least 1 special character",
    message: "Password must include at least 1 special character",
    test: (password) => /[^A-Za-z0-9\s]/.test(password),
  },
];

export function isPasswordValid(password = "") {
  return PASSWORD_RULES.every((rule) => rule.test(password));
}

export function checkPassword(password = "") {
  const failed = PASSWORD_RULES.find((rule) => !rule.test(password));
  return failed ? failed.message : null;
}

export function isUsernameValid(username = "") {
  const trimmed = username.trim();
  return trimmed.length > 0 && /^[A-Za-z\s]+$/.test(trimmed);
}
