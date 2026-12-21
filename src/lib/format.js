const dateTimeFormatter = new Intl.DateTimeFormat("en-MY", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kuching",
});

export function formatMoney(value) {
  if (value == null || Number.isNaN(Number(value))) return null;
  return `RM${Number(value).toFixed(2)}`;
}

export function formatDateTime(value) {
  return dateTimeFormatter.format(new Date(value));
}
