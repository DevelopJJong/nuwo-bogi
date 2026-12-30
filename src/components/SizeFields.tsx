'use client';
import { useState } from 'react';

export type Field<K extends string> = { key: K; label: string; min: number; max: number };

/** 줄자로 잰 치수를 넣는 칸. 맞는 값일 때만 그림에 반영하고, 아니면 받을 수 있는 범위를 알려 준다. */
export function SizeFields<K extends string>({ name, value, fields, onChange }: { name: string; value: Record<K, number>; fields: Field<K>[]; onChange: (v: Record<K, number>) => void }) {
  const key = fields.map((f) => value[f.key]).join(), [text, setText] = useState(() => fields.map((f) => String(value[f.key]))), [seen, setSeen] = useState(key);
  // 주소나 담아 둔 방으로 값이 바뀌면 입력 칸도 맞춘다
  if (seen !== key) { setSeen(key); if (fields.some((f, i) => Number(text[i]) !== value[f.key])) setText(fields.map((f) => String(value[f.key]))); }
  const ok = (f: Field<K>, t: string) => t.trim() !== '' && Number.isInteger(Number(t)) && Number(t) >= f.min && Number(t) <= f.max;
  const bad = fields.find((f, i) => !ok(f, text[i])), id = `say-${name.replaceAll(' ', '-')}`;
  const put = (i: number, t: string) => {
    const next = text.map((x, n) => (n === i ? t : x));
    setText(next);
    if (fields.every((f, n) => ok(f, next[n]))) onChange({ ...value, ...Object.fromEntries(fields.map((f, n) => [f.key, Number(next[n])])) });
  };
  return (
    <div className="own" role="group" aria-label={`${name} 크기`}>
      {fields.map((f, i) => (
        <label key={f.key}><span>{f.label}</span><span className="cm"><input type="number" inputMode="numeric" min={f.min} max={f.max} value={text[i]} aria-invalid={!ok(f, text[i])} aria-describedby={bad ? id : undefined} onChange={(e) => put(i, e.target.value)} /><span>cm</span></span></label>
      ))}
      {bad && <p id={id} role="status">{bad.label}는 {bad.min}cm부터 {bad.max.toLocaleString('ko')}cm까지 넣을 수 있어요. 그림은 아직 {value[bad.key]}cm예요.</p>}
    </div>
  );
}
