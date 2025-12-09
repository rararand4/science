export interface Note {
  id: string;
  elementSymbol: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}
const STORAGE_KEY_PREFIX = "ionization_notes_v1";
const LEGACY_KEY = "ionization_notes_v1"; // previous single-key storage

// migrate legacy single-key storage into anonymous bucket on first load
try {
  const legacy = localStorage.getItem(LEGACY_KEY);
  const anonKey = `${STORAGE_KEY_PREFIX}_anon`;
  if (legacy && !localStorage.getItem(anonKey)) {
    localStorage.setItem(anonKey, legacy);
    localStorage.removeItem(LEGACY_KEY);
  }
} catch (e) {
  // ignore
}

function storageKey(userId?: string | null) {
  if (!userId) return `${STORAGE_KEY_PREFIX}_anon`;
  // keep keys short-ish but unique
  return `${STORAGE_KEY_PREFIX}_user_${userId}`;
}

function readStorage(userId?: string | null): Note[] {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return [];
    return JSON.parse(raw) as Note[];
  } catch (e) {
    console.error("Failed to read notes from storage", e);
    return [];
  }
}

function writeStorage(notes: Note[], userId?: string | null) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(notes));
  } catch (e) {
    console.error("Failed to write notes to storage", e);
  }
}

// If userId is provided, operate on that user's local notes; otherwise use anonymous bucket
export function getAllNotes(userId?: string | null): Note[] {
  return readStorage(userId);
}

export function getNotesForElement(
  symbol: string,
  userId?: string | null
): Note[] {
  return readStorage(userId).filter((n) => n.elementSymbol === symbol);
}

export function saveNote(
  note: Omit<Note, "id" | "createdAt" | "updatedAt">,
  userId?: string | null
) {
  const notes = readStorage(userId);
  const id = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const now = new Date().toISOString();
  const newNote: Note = { ...note, id, createdAt: now, updatedAt: now };
  notes.unshift(newNote);
  writeStorage(notes, userId);
  return newNote;
}

export function updateNote(
  id: string,
  patch: Partial<Omit<Note, "id" | "createdAt">>,
  userId?: string | null
) {
  const notes = readStorage(userId);
  const idx = notes.findIndex((n) => n.id === id);
  if (idx === -1) return null;
  const now = new Date().toISOString();
  notes[idx] = { ...notes[idx], ...patch, updatedAt: now } as Note;
  writeStorage(notes, userId);
  return notes[idx];
}

export function deleteNote(id: string, userId?: string | null) {
  const notes = readStorage(userId).filter((n) => n.id !== id);
  writeStorage(notes, userId);
}

export function replaceAllNotes(notes: Note[], userId?: string | null) {
  writeStorage(notes, userId);
}
