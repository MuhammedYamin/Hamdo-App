import { client } from './client';
import type {
  Khatam,
  StartKhatamRequest,
  UpdateKhatamProgressRequest,
} from '../types/khatam.types';

/**
 * Khatam Journey — cross-device Qur'an completion tracking.
 *
 * All endpoints require auth. They do NOT require a verified email — this
 * is personal data, not a social action. The backend enforces the "one
 * active khatam per user" rule; we don't pre-check.
 *
 * Field semantics (from the backend doc):
 *   - completedJuz is cumulative across cycles (0…targetJuz).
 *   - currentJuz is position within the current cycle (1…30).
 *   - lastPage is Madani Mushaf page 1…604, optional.
 */

export const getActiveKhatam = async (): Promise<Khatam | null> => {
  // Backend returns { data: <Khatam> | null } — after envelope unwrap,
  // res.data is the Khatam object or null.
  const res = await client.get<Khatam | null>('/api/khatam/active');
  return res.data;
};

export const startKhatam = async (
  body: StartKhatamRequest,
): Promise<Khatam> => {
  // Backend rejects anything other than targetJuz / targetDays ∈ {30,60,90}
  // via VALIDATION_ERROR. We trust the caller — the type system enforces it.
  const res = await client.post<Khatam>('/api/khatam/start', body);
  return res.data;
};

export const updateKhatamProgress = async (
  body: UpdateKhatamProgressRequest,
): Promise<Khatam> => {
  // Partial update — at least one field required. Backend rejects
  // out-of-bounds values with VALIDATION_ERROR (absolute range) or
  // INVALID_PROGRESS (per-khatam bound).
  const res = await client.patch<Khatam>('/api/khatam/progress', body);
  return res.data;
};

export const completeKhatam = async (): Promise<Khatam> => {
  // No body. Idempotent — second call returns the same completed khatam.
  // 404 KHATAM_NOT_FOUND if user has never started one.
  const res = await client.post<Khatam>('/api/khatam/complete');
  return res.data;
};

export const khatamApi = {
  getActiveKhatam,
  startKhatam,
  updateKhatamProgress,
  completeKhatam,
} as const;
