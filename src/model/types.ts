// Model B-rep simplificat, complet serializabil (JSON / structuredClone).
export type Vec3 = [number, number, number];
export type Id = number;

export interface Vertex { id: Id; p: Vec3 }
export interface Edge { id: Id; a: Id; b: Id }
/** Fața: buclă exterioară CCW față de `normal`, găuri CW. Muchiile sunt implicite (vârfuri consecutive). */
export interface Face { id: Id; outer: Id[]; holes: Id[][]; normal: Vec3; color?: string }

/** Geometrie de construcție (Tape Measure / Protractor): punct sau dreaptă infinită (d unitar). */
export interface Guide { id: Id; kind: 'point' | 'line'; p: Vec3; d?: Vec3 }

/** Instanța unui grup / unei componente: definiție + transformare (Matrix4.elements). */
export interface Instance { id: Id; def: Id; matrix: number[]; name?: string; tag?: Id; color?: string }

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

export interface Doc {
  nextId: number;
  root: Model;
  defs: Record<Id, Definition>;
  tags: Record<Id, Tag>;
  scenes: Scene[];
}

export const emptyDoc = (): Doc => ({ nextId: 1, root: emptyModel(), defs: {}, tags: {}, scenes: [] });

/** Toleranța de sudură a pozițiilor, în metri. */
export const TOL = 1e-5;
