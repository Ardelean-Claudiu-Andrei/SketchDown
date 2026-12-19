import type { Material } from '../model/types';
import { useApp } from '../store/app';
import { useModel } from '../store/model';
import { containers } from './actions';
import { LIBRARY, libTexture, type LibItem } from './library';

const swatch = (m: { color: string; texture?: string }) => (m.texture ? { backgroundImage: `url(${m.texture})`, backgroundSize: 'cover' } : { background: m.color });
const tile = 'w-9 h-9 rounded border';

/** Materiale: cele din model (editabile), biblioteca și texturi încărcate de utilizator. */
export function MaterialsPanel() {
  const materials = useModel((s) => s.doc.materials);
  const commitDoc = useModel((s) => s.commitDoc);
  const current = useApp((s) => s.paintMaterial);
  const choose = (id: number | null) => { useApp.getState().setPaintMaterial(id); useApp.getState().setTool('paint'); };
  const list = Object.values(materials), cur = current !== null ? materials[current] : undefined;

  const add = (m: Omit<Material, 'id'>) => {
    let id = 0;
    commitDoc((d) => { id = d.nextId++; d.materials[id] = { ...m, id }; });
    choose(id);
  };
  const fromLib = (it: LibItem) => {
    const have = list.find((m) => m.lib === it.key);
    if (have) return choose(have.id);
    add({ name: it.name, color: it.color, texture: libTexture(it), size: it.size ?? [1, 1], lib: it.key });
  };
  const upload = (file: File | undefined, target?: number) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      const texture = String(r.result);
      if (target !== undefined) commitDoc((d) => { d.materials[target].texture = texture; });
      else add({ name: file.name.replace(/\.[^.]+$/, ''), color: '#ffffff', texture, size: [1, 1] });
    };
    r.readAsDataURL(file);
  };
  const edit = (fn: (m: Material) => void) => cur && commitDoc((d) => fn(d.materials[cur.id]));
  const remove = () => cur && commitDoc((d) => {
    delete d.materials[cur.id];
    for (const m of containers(d)) for (const x of [...Object.values(m.faces), ...Object.values(m.instances)]) if (x.material === cur.id) delete x.material;
  });

  return (
    <div className="p-2 flex flex-col gap-3">
      <section>
        <div className="flex items-center justify-between mb-1">
          <b className="text-muted font-normal">În model</b>
          <span className="flex gap-1">
            <button className="px-1.5 rounded border border-line hover:border-muted" onClick={() => add({ name: `Material ${list.length + 1}`, color: '#c96f4a', size: [1, 1] })}>+ Culoare</button>
            <label className="px-1.5 rounded border border-line hover:border-muted cursor-pointer">+ Imagine
              <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
            </label>
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          <button title="Implicit (fără material)" onClick={() => choose(null)}
            className={`${tile} bg-[linear-gradient(135deg,#f2efe8_50%,#b8b2c9_50%)] ${current === null ? 'ring-2 ring-accent' : 'border-line'}`} />
          {list.map((m) => (
            <button key={m.id} title={m.name} onClick={() => choose(m.id)} style={swatch(m)}
              className={`${tile} ${current === m.id ? 'ring-2 ring-accent' : 'border-line'}`} />
          ))}
        </div>
      </section>

      {cur && (
        <section className="flex flex-col gap-1.5 border-t border-line pt-2">
          <input className="border border-line rounded px-1 py-0.5" value={cur.name} onChange={(e) => edit((m) => { m.name = e.target.value; })} />
          <div className="flex items-center gap-2">
            <input type="color" value={cur.color} onChange={(e) => edit((m) => { m.color = e.target.value; })} className="w-8 h-6 p-0 border-0 bg-transparent" />
            <label className="px-1.5 rounded border border-line hover:border-muted cursor-pointer">{cur.texture ? 'Schimbă textura' : 'Adaugă textură'}
              <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0], cur.id)} />
            </label>
            {cur.texture && <button className="text-muted hover:text-ink" onClick={() => edit((m) => { delete m.texture; })}>fără</button>}
          </div>
          {cur.texture && (
            <div className="flex items-center gap-1 text-muted">Placă
              {[0, 1].map((k) => (
                <input key={k} type="number" min={0.01} step={0.05} value={cur.size[k]} className="w-16 border border-line rounded px-1"
                  onChange={(e) => { const v = Number(e.target.value); if (v > 0) edit((m) => { m.size[k] = v; }); }} />
              ))} m
            </div>
          )}
          <button className="self-start text-muted hover:text-ink" onClick={remove}>Șterge materialul</button>
        </section>
      )}

      <section className="border-t border-line pt-2">
        <b className="text-muted font-normal">Bibliotecă</b>
        <div className="mt-1 flex flex-wrap gap-1">
          {LIBRARY.map((it) => (
            <button key={it.key} title={it.name} onClick={() => fromLib(it)} className={`${tile} border-line overflow-hidden`}
              style={{ background: it.color }}>
              {it.draw && <span className="block w-full h-full opacity-80" style={{ backgroundImage: 'repeating-linear-gradient(45deg,transparent 0 4px,rgba(0,0,0,.15) 4px 5px)' }} />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
