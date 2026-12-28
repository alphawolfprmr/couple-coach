// The coach's face and moods, and the matching icons. Pictures come from tools/clay.py.
import React from 'react';
const P = import.meta.glob('./clay/*.webp', { eager: true, query: '?url', import: 'default' }); const url = (n) => P[`./clay/${n}.webp`]; const cx = (...a) => a.filter(Boolean).join(' ');
export const Icon = ({ name, size = 28, className }) => <img src={url(`icon-${name}`)} alt="" width={size} height={size} draggable={false} className={cx('shrink-0 select-none', className)} style={{ width: size, height: size }} />;
export const Medal = ({ id, className }) => <img src={url(`medal-${id}`)} alt="" draggable={false} className={cx('select-none', className)} />;
export const Face = ({ size = 22, className }) => <img src={url('coach-face')} alt="" draggable={false} className={cx('inline-block shrink-0 select-none', className)} style={{ width: size, height: size }} />;
export const CoachMark = ({ size = 36 }) => <span className="grid shrink-0 place-items-end justify-center overflow-hidden rounded-full bg-stretch" style={{ width: size, height: size }}><Face size={size * 0.92} /></span>;
const TWO = { idle: 'blink', wave: 'wave2', cheer: 'cheer2' }; // a second drawing to flip to
export function Coachy({ mood = 'idle', size = 96, className }) {
  return <span aria-hidden="true" className={cx('coachy relative inline-block shrink-0 select-none', `is-${mood}`, className)} style={{ width: size, height: size }}><span key={mood} className="body absolute inset-0 block"><img src={url(`coach-${mood}`)} alt="" draggable={false} className="one absolute inset-0 size-full" />{TWO[mood] && <img src={url(`coach-${TWO[mood]}`)} alt="" draggable={false} className="two absolute inset-0 size-full" />}</span>{mood === 'rest' && <><i className="zz">z</i><i className="zz zz2">z</i></>}</span>;
}
