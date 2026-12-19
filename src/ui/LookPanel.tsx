import type { Doc, Style } from '../model/types';
import { useModel } from '../store/model';

const STYLES: [Style, string][] = [['shaded', 'Umbrit'], ['wireframe', 'Wireframe'], ['hidden', 'Linii ascunse']];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const field = 'border border-line rounded px-1 py-0.5 bg-white';

/** Aspect: stil de afișare, umbre (dată / oră / locație), planuri de secțiune. */
export function LookPanel() {
  const doc = useModel((s) => s.doc);
  const commitDoc = useModel((s) => s.commitDoc);
  const set = (fn: (d: Doc) => void) => commitDoc((d) => fn(d));
  const sh = doc.shadows;
  return (
    <div className="p-2 flex flex-col gap-3">
      <section>
        <b className="text-muted font-normal">Stil</b>
        <div className="mt-1 flex gap-1">
          {STYLES.map(([s, label]) => (
            <button key={s} onClick={() => set((d) => { d.style = s; })}
              className={`flex-1 py-1 rounded border ${doc.style === s ? 'border-accent text-accent bg-accent/10' : 'border-line hover:border-muted'}`}>{label}</button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-1.5 border-t border-line pt-2">
        <label className="flex items-center gap-2"><input type="checkbox" checked={sh.on} onChange={() => set((d) => { d.shadows.on = !sh.on; })} /> Umbre</label>
        <label className="flex items-center gap-2">Ora <b className="w-11">{hhmm(sh.minutes)}</b>
          <input type="range" min={0} max={1439} step={5} value={sh.minutes} className="flex-1"
            onChange={(e) => set((d) => { d.shadows.minutes = Number(e.target.value); })} />
        </label>
        <label className="flex items-center gap-2">Data
          <input type="date" value={sh.date} className={field} onChange={(e) => e.target.value && set((d) => { d.shadows.date = e.target.value; })} />
        </label>
        <div className="grid grid-cols-3 gap-1 text-muted">
          {([['utc', 'UTC ±'], ['lat', 'Lat.'], ['lon', 'Long.']] as const).map(([k, label]) => (
            <label key={k} className="flex flex-col">{label}
              <input type="number" step={k === 'utc' ? 1 : 0.01} value={sh[k]} className={field}
                onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v)) set((d) => { d.shadows[k] = v; }); }} />
            </label>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-1 border-t border-line pt-2">
        <div className="flex items-center justify-between">
          <b className="text-muted font-normal">Secțiuni</b>
          <label className="flex items-center gap-1 text-muted"><input type="checkbox" checked={doc.showSections} onChange={() => set((d) => { d.showSections = !doc.showSections; })} /> planuri</label>
        </div>
        <label className="flex items-center gap-2 px-1"><input type="radio" checked={doc.activeSection === null} onChange={() => set((d) => { d.activeSection = null; })} /> Niciuna activă</label>
        {doc.sections.map((s, i) => (
          <div key={s.id} className="group flex items-center gap-2 px-1">
            <input type="radio" checked={doc.activeSection === s.id} onChange={() => set((d) => { d.activeSection = s.id; })} />
            <span className="flex-1">Secțiune {i + 1}</span>
            <button title="Inversează partea păstrată" className="text-muted hover:text-ink"
              onClick={() => set((d) => { const x = d.sections.find((y) => y.id === s.id)!; x.n = [-x.n[0], -x.n[1], -x.n[2]]; })}>⇄</button>
            <button title="Șterge" className="text-muted hover:text-ink"
              onClick={() => set((d) => { d.sections = d.sections.filter((y) => y.id !== s.id); if (d.activeSection === s.id) d.activeSection = null; })}>×</button>
          </div>
        ))}
        {!doc.sections.length && <p className="text-muted px-1">Folosește unealta „Plan de secțiune” (⊟) din bara din stânga.</p>}
      </section>
    </div>
  );
}
