import { fetchNotesForUser, saveNoteToServer } from "./syncNotes";
import { getAllNotes, replaceAllNotes } from "./notes";
import { Note } from "./notes";

export async function mergeServerAndLocal(userId: string) {
  if (!userId) return [] as Note[];
  try {
    const serverNotes = await fetchNotesForUser(userId);
    const localNotes = getAllNotes(userId);

    const serverMap = new Map(serverNotes.map((n) => [n.id, n]));
    const localMap = new Map(localNotes.map((n) => [n.id, n]));

    const allIds = new Set<string>();
    serverNotes.forEach((n) => allIds.add(n.id));
    localNotes.forEach((n) => allIds.add(n.id));

    const merged: Note[] = [];

    for (const id of allIds) {
      const s = serverMap.get(id) || null;
      const l = localMap.get(id) || null;

      if (s && l) {
        const sTime = s.updatedAt
          ? Date.parse(s.updatedAt)
          : Date.parse(s.createdAt);
        const lTime = l.updatedAt
          ? Date.parse(l.updatedAt)
          : Date.parse(l.createdAt);

        if (isNaN(sTime) || isNaN(lTime)) {
          merged.push(s);
        } else if (lTime > sTime) {
          try {
            await saveNoteToServer(l, userId);
          } catch (e) {
            console.warn("Failed to push local newer note to server", e);
          }
          merged.push(l);
        } else {
          merged.push(s);
        }
      } else if (s && !l) {
        merged.push(s);
      } else if (!s && l) {
        try {
          await saveNoteToServer(l, userId);
        } catch (e) {
          console.warn("Failed to upload local-only note", e);
        }
        merged.push(l);
      }
    }

    merged.sort((a, b) => {
      const aTime = a.updatedAt
        ? Date.parse(a.updatedAt)
        : Date.parse(a.createdAt);
      const bTime = b.updatedAt
        ? Date.parse(b.updatedAt)
        : Date.parse(b.createdAt);
      return bTime - aTime;
    });

    replaceAllNotes(merged, userId);
    return merged;
  } catch (e) {
    console.error("mergeServerAndLocal error", e);
    return getAllNotes(userId);
  }
}
