/** Data "AAAA-MM-DD" guardada à meia-noite UTC (prazos não têm fuso). */
export const toDate = (d: string) => new Date(`${d}T00:00:00.000Z`);

/** Volta de Date para "AAAA-MM-DD" (null fica null). */
export const dateOnly = (d?: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : null);
