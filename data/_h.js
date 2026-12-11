// Authoring helpers for the question bank.
// mc: the FIRST choice is always the correct one; choices are shuffled when shown.
export const mc = (q, choices, why) => ({ type: 'mc', q, choices, why });
export const tf = (q, answer, why) => ({ type: 'tf', q, answer, why });
// sa: a one-paragraph short answer. points = what a full-credit answer should hit.
export const sa = (q, points, model) => ({ type: 'sa', q, points, model });
export const fc = (q, def) => ({ type: 'fc', q, def });
