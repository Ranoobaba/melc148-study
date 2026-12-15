import beforeModern from './before-modern.js';
import abbasid from './abbasid.js';
import crusades from './crusades.js';
import ottoman from './ottoman.js';
import tanzimat from './tanzimat.js';
import egypt from './egypt.js';
import iran from './iran.js';
import wahhabi from './wahhabi.js';
import reform from './reform.js';
import image from './image.js';
import suez from './suez.js';
import sykes from './sykes.js';
import mandate from './mandate.js';
import arabnat from './arabnat.js';
import themes from './themes.js';

export const parts = [
  { id: 'midterm', title: 'Before the midterm', chapters: [beforeModern, abbasid, crusades, ottoman, tanzimat] },
  { id: 'final', title: 'Since the midterm', chapters: [egypt, iran, wahhabi, reform, image, suez, sykes, mandate, arabnat] },
  { id: 'themes', title: 'Predicted long questions', chapters: [themes] },
];

export default parts.flatMap((p) => p.chapters.map((c) => ({ ...c, part: p.id })));
