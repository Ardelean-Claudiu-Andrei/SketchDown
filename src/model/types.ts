// Model B-rep simplificat, complet serializabil (JSON / structuredClone).
export type Vec3 = [number, number, number];
export type Id = number;

export interface Vertex { id: Id; p: Vec3 }
export interface Edge { id: Id; a: Id; b: Id }
/** Fața: buclă exterioară CCW față de `normal`, găuri CW. Muchiile sunt implicite (vârfuri consecutive). */
export interface Face { id: Id; outer: Id[]; holes: Id[][]; normal: Vec3; material?: Id }

/** Geometrie de construcție (Tape Measure / Protractor): punct sau dreaptă infinită (d unitar). */
export interface Guide { id: Id; kind: 'point' | 'line'; p: Vec3; d?: Vec3 }

/** Instanța unui grup / unei componente: definiție + transformare (Matrix4.elements). */
export interface Instance { id: Id; def: Id; matrix: number[]; name?: string; tag?: Id; material?: Id }

/** Container de entități: rădăcina documentului sau conținutul unei definiții. */
export interface Model {
  nextId: number;
  vertices: Record<Id, Vertex>;
  edges: Record<Id, Edge>;
  faces: Record<Id, Face>;
  guides: Record<Id, Guide>;
  instances: Record<Id, Instance>;
}

export const emptyModel = (): Model => ({ nextId: 1, vertices: {}, edges: {}, faces: {}, guides: {}, instances: {} });

/** Grupul e o definiție cu o singură instanță (devine unic la editare); componenta e partajată. */
export interface Definition { id: Id; name: string; kind: 'group' | 'component'; ents: Model }
export interface Tag { id: Id; name: string; visible: boolean }
export interface CamState { pos: Vec3; target: Vec3; projection: 'perspective' | 'parallel'; zoom: number }
/** Scena: cameră + tag-urile ascunse. */
export interface Scene { id: Id; name: string; cam: CamState; hidden: Id[] }

/** Material: culoare și, opțional, textură (data URL) cu dimensiunea unei plăci în metri. */
export interface Material { id: Id; name: string; color: string; texture?: string; size: [number, number]; lib?: string }
export type Style = 'shaded' | 'wireframe' | 'hidden';
/** Umbre: data (AAAA-LL-ZZ), ora locală în minute, fusul orar față de UTC, locația (axa verde = nord). */
export interface Shadows { on: boolean; date: string; minutes: number; utc: number; lat: number; lon: number }
/** Plan de secțiune în coordonatele lumii; `n` arată partea păstrată. */
export interface Section { id: Id; p: Vec3; n: Vec3 }

export interface Doc {
  nextId: number;
  root: Model;
  defs: Record<Id, Definition>;
  tags: Record<Id, Tag>;
  scenes: Scene[];
  materials: Record<Id, Material>;
  style: Style;
  shadows: Shadows;
  sections: Section[];
  activeSection: Id | null;
  showSections: boolean;
}

export const emptyDoc = (): Doc => ({
  nextId: 1, root: emptyModel(), defs: {}, tags: {}, scenes: [], materials: {},
  style: 'shaded',
  shadows: { on: false, date: '2026-06-21', minutes: 13 * 60, utc: 3, lat: 44.43, lon: 26.1 },
  sections: [], activeSection: null, showSections: true,
});

/** Toleranța de sudură a pozițiilor, în metri. */
export const TOL = 1e-5;
