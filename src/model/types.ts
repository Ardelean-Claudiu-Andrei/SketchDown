// Model B-rep simplificat, complet serializabil (JSON / structuredClone).
export type Vec3 = [number, number, number];
export type Id = number;

export interface Vertex { id: Id; p: Vec3 }
export interface Edge { id: Id; a: Id; b: Id }
/** Fața: buclă exterioară CCW față de `normal`, găuri CW. Muchiile sunt implicite (vârfuri consecutive). */
export interface Face { id: Id; outer: Id[]; holes: Id[][]; normal: Vec3; color?: string }

export interface Model {
  nextId: number;
  vertices: Record<Id, Vertex>;
  edges: Record<Id, Edge>;
  faces: Record<Id, Face>;
}

export const emptyModel = (): Model => ({ nextId: 1, vertices: {}, edges: {}, faces: {} });

/** Toleranța de sudură a pozițiilor, în metri. */
export const TOL = 1e-5;
