import { supabase } from "./supabase";
import { Note } from "./notes";

export async function fetchNotesForUser(userId: string) {
  if (!userId) return [] as Note[];
  const { data, error } = await supabase
    .from("notes")
    .select("id, element_symbol, title, content, created_at, updated_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("fetchNotesForUser error", error);
    return [] as Note[];
  }

  return (data || []).map((r: any) => ({
    id: r.id,
    elementSymbol: r.element_symbol,
    title: r.title,
    content: r.content,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  })) as Note[];
}

export async function saveNoteToServer(note: Note, userId: string) {
  if (!userId) throw new Error("User required to save note to server");
  const payload = {
    id: note.id,
    user_id: userId,
    element_symbol: note.elementSymbol,
    title: note.title,
    content: note.content,
    created_at: note.createdAt,
    updated_at: note.updatedAt || note.createdAt,
  };

  const { data, error } = await supabase
    .from("notes")
    .upsert([payload])
    .select("*");
  if (error) {
    console.error("saveNoteToServer error", error);
    throw error;
  }

  const row = data && Array.isArray(data) && data[0] ? data[0] : null;
  if (!row) return note;

  return {
    id: row.id,
    elementSymbol: row.element_symbol,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  } as Note;
}

export async function deleteNoteFromServer(id: string, userId: string) {
  if (!userId) throw new Error("User required to delete note from server");
  const { error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) {
    console.error("deleteNoteFromServer error", error);
    throw error;
  }
}
