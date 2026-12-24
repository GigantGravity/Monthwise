/** Ob sich im Formular etwas geändert hat, z. B. für die Rückfrage beim Schließen */
export const haveValuesChanged = <T extends object>(initialValues: T, values: T): boolean =>
  (Object.keys(initialValues) as Array<keyof T>).some((key) => values[key] !== initialValues[key])
