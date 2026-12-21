import { useCallback, useRef, useState } from "preact/hooks";

/**
 * @template {Record<string, any>} T
 * @param {T} initialValues
 * @param {{ trim?: boolean | (keyof T)[], normalize?: Partial<{ [K in keyof T]: (value: T[K]) => any }> }} [options]
 */
export function useFormChanges(initialValues, options = {}) {
  const [baseline, setBaseline] = useState(() => ({ ...initialValues }));
  const [values, setValues] = useState(() => ({ ...initialValues }));

  const baselineRef = useRef(baseline);
  baselineRef.current = baseline;
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const trim = options.trim ?? false;
  const normalizeMap = options.normalize;

  const normalize = (key, value) => {
    const fn = normalizeMap?.[key];
    if (fn) return fn(value);
    if (
      typeof value === "string" &&
      (trim === true || (Array.isArray(trim) && trim.includes(key)))
    ) {
      return value.trim();
    }
    return value;
  };

  /** @type {Record<keyof T, boolean>} */
  const changed = /** @type {any} */ ({});
  /** @type {Partial<T>} */
  const changes = {};
  let hasChanges = false;

  for (const key of Object.keys(baseline)) {
    const currentVal = normalize(key, values[key]);
    const baseVal = normalize(key, baseline[key]);
    const isDirty = !Object.is(currentVal, baseVal);
    changed[key] = isDirty;
    if (isDirty) {
      changes[key] = currentVal;
      hasChanges = true;
    }
  }

  /** @type {<K extends keyof T>(key: K, value: T[K]) => void} */
  const setField = useCallback((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  /** @param {T} [nextValues] */
  const reset = useCallback((nextValues) => {
    const snapshot =
      nextValues !== undefined ? { ...nextValues } : { ...baselineRef.current };
    if (nextValues !== undefined) {
      baselineRef.current = snapshot;
      setBaseline(snapshot);
    }
    valuesRef.current = snapshot;
    setValues(snapshot);
  }, []);

  /** @param {Partial<T>} [partial] */
  const sync = useCallback((partial) => {
    if (partial === undefined) {
      const snapshot = { ...valuesRef.current };
      baselineRef.current = snapshot;
      setBaseline(snapshot);
      return;
    }
    setBaseline((prev) => {
      const next = { ...prev, ...partial };
      baselineRef.current = next;
      return next;
    });
    setValues((prev) => {
      const next = { ...prev, ...partial };
      valuesRef.current = next;
      return next;
    });
  }, []);

  return {
    values,
    baseline,
    changed,
    changes,
    hasChanges,
    setField,
    setValues,
    reset,
    sync,
  };
}
