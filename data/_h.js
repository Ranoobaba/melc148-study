// Authoring helpers for the question bank.
// mc: the FIRST choice is always the correct one; choices are shuffled when shown.
export const mc = (q, choices, why, slide) => ({ type: 'mc', q, choices, why, slide });
export const tf = (q, answer, why, slide) => ({ type: 'tf', q, answer, why, slide });
// sa: a one-paragraph short answer. points = what a full-credit answer should hit.
export const sa = (q, points, model, from) => ({ type: 'sa', q, points, model, from });
export const fc = (q, def) => ({ type: 'fc', q, def });
