// 移植旧版 storage.js / config.js 的 localStorage 读写（会话 + 配置）
import type { Session } from './state';

const PROFILES_KEY = 'pomodoro_time_profiles';
const ACTIVE_PROFILE_KEY = 'pomodoro_active_profile';
export const SOUND_PREF_KEY = 'pomodoro_sound_muted';
export const VOLUME_PREF_KEY = 'pomodoro_mokugyo_volume';
export const MAX_PROFILES = 5;

export interface Profile {
  name: string;
  split: number;
  exec: number;
  review: number;
  rounds: number;
}

export const DEFAULT_PROFILE: Profile = { name: '经典', split: 5, exec: 25, review: 5, rounds: 1 };

// ---- 当天会话 ----
function dayKey(date?: string): string {
  return 'pomodoro_' + (date ?? new Date().toISOString().split('T')[0]);
}

export function loadTodaySessions(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(dayKey()) || '[]');
  } catch (e) {
    return [];
  }
}

export function saveSession(session: Session): void {
  if (session.phases.length === 0 && session.ideas.length === 0) return;
  const key = dayKey(session.date);
  const sessions = JSON.parse(localStorage.getItem(key) || '[]');
  sessions.push(session);
  localStorage.setItem(key, JSON.stringify(sessions));
}

// ---- 配置 ----
export function loadProfiles(): Profile[] {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
  } catch (e) {
    return [];
  }
}

export function saveProfiles(list: Profile[]): void {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
}

export function getActiveProfileName(): string {
  return localStorage.getItem(ACTIVE_PROFILE_KEY) || '';
}

export function setActiveProfileName(name: string): void {
  localStorage.setItem(ACTIVE_PROFILE_KEY, name);
}

export function getActiveProfile(): Profile {
  const name = getActiveProfileName();
  return loadProfiles().find((p) => p.name === name) ?? DEFAULT_PROFILE;
}

// 首次使用：写入一个默认配置
export function ensureDefaultProfile(): void {
  if (loadProfiles().length === 0) {
    saveProfiles([DEFAULT_PROFILE]);
    setActiveProfileName(DEFAULT_PROFILE.name);
  }
}
