import { t } from '../i18n';
import { request } from './http';
import { rateLimitText } from './rateLimit';
import type { ChapterRequest, DifficultyLevel, PathAdminDetailDto, PathUnlockMode, RoomAdminDto, RoomPathDto, RoomTasksAdminDto, RoomTaskRequest, RoomWriteRequest } from '../types/api';
import type { FieldErrors } from '../components/admin/ContentFields';

export interface PathSave {
  revision: number; chaptersRevision: number; title: string; description: string; bannerUrl: string | null;
  published: boolean; chapters: ChapterRequest[]; unlockMode: PathUnlockMode;
}
export interface RoomSave extends Omit<RoomWriteRequest, 'difficulty'> {
  difficulty: DifficultyLevel | null; revision: number; tasksRevision: number; tasks: RoomTaskRequest[];
  pathId?: number; chapterId?: number; pathRevision?: number; parentDraft?: PathSave; chapterIndex?: number;
}
export interface RoomEditor { room: RoomAdminDto; tasks: RoomTasksAdminDto; pathId?: number | null; paths?: RoomPathDto[]; live?: boolean }
export interface RoomImportTarget { chapterId: number; contentRevision: number; chaptersRevision: number }
export class ContentError extends Error {
  fields: FieldErrors;
  constructor(message: string, fields: FieldErrors = {}) { super(message); this.fields = fields; }
}
export async function contentRequest<T>(path: string, sessionKey: string | null, options: RequestInit = {}): Promise<T> {
  const response = await request<T, { message?: string; detail?: string; fields?: FieldErrors }>(`/api/admin/content${path}`, { ...options, auth: { sessionKey } });
  if (!response.ok) {
    const limited = await rateLimitText(response);
    if (limited) throw new ContentError(limited);
    const body = await response.json();
    throw new ContentError(body.message || body.detail || t('Nie udało się zapisać materiału.'), body.fields ?? {});
  }
  return response.json();
}
function multipart(data: unknown, file: File | null) {
  const body = new FormData();
  body.append('content', new Blob([JSON.stringify(data)], { type: 'application/json' }));
  if (file) body.append('file', file);
  return body;
}
export function savePath(id: number | null, data: PathSave, file: File | null, sessionKey: string | null) {
  return contentRequest<PathAdminDetailDto>(id === null ? '/paths' : `/paths/${id}`, sessionKey, { method: id === null ? 'POST' : 'PUT', body: multipart(data, file) });
}
export function importPath(file: File, sessionKey: string | null) {
  const body = new FormData();
  body.append('file', file);
  return contentRequest<PathAdminDetailDto>('/paths/import', sessionKey, { method: 'POST', body });
}
export function importPathRooms(id: number, target: RoomImportTarget, file: File, sessionKey: string | null) {
  const body = new FormData();
  body.append('target', new Blob([JSON.stringify(target)], { type: 'application/json' }));
  body.append('file', file);
  return contentRequest<PathAdminDetailDto>(`/paths/${id}/rooms/import`, sessionKey, { method: 'POST', body });
}
export function saveRoom(id: number | null, data: RoomSave, file: File | null, sessionKey: string | null) {
  return contentRequest<RoomEditor>(id === null ? '/rooms' : `/rooms/${id}`, sessionKey, { method: id === null ? 'POST' : 'PUT', body: multipart(data, file) });
}
