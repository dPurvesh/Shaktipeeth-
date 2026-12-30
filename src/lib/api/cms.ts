import { supabase } from "../supabase";
import { assertSupabase } from "./shared";

export async function fetchNewsItems() {
  const client = supabase;
  if (!client) return [];

  const { data, error } = await client.from("news_items").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error("Unable to fetch news items:", error);
    return [];
  }
  return (data || []).map((item: any) => ({
    ...item,
    tagline: item.tagline || item.excerpt || "",
    description: item.description || item.excerpt || item.summary || "",
    imageUrl: item.image_url || item.image || "",
  }));
}

export type CmsContentPayload = {
  title: string;
  tagline: string;
  description: string;
  imageUrl: string;
  date?: string;
  category?: string;
  eventDate?: string;
  status?: "draft" | "published";
};

export async function fetchConsortiumEvents() {
  const client = supabase;
  if (!client) return [];
  const { data, error } = await client.from("consortium_events").select("*").order("event_date", { ascending: true });
  if (error) {
    console.error("Unable to fetch consortium events:", error);
    return [];
  }
  return data || [];
}

export async function uploadNewsEventImage(file: File) {
  const client = supabase;
  if (!client) throw new Error("Supabase is missing");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Images must be 5 MB or smaller.");

  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `content/${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from("news-media").upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw error;
  return client.storage.from("news-media").getPublicUrl(path).data.publicUrl;
}

export async function createCmsNewsItem(payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("news_items").insert({
    id: crypto.randomUUID(),
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    summary: payload.tagline,
    image: payload.imageUrl,
    date: payload.date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    category: payload.category || "Consortium update",
    excerpt: payload.tagline,
    read_time: "2 min read",
    status: payload.status || "published",
  }).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateCmsNewsItem(id: string, payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("news_items").update({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    summary: payload.tagline,
    image: payload.imageUrl,
    date: payload.date,
    category: payload.category,
    excerpt: payload.tagline,
    status: payload.status || "published",
  }).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteCmsNewsItem(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("news_items").delete().eq("id", id);
  if (error) throw error;
}

export async function createConsortiumEvent(payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("consortium_events").insert({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    event_date: payload.eventDate,
    status: payload.status || "published",
  }).select("*").single();
  if (error) throw error;
  return data;
}

export async function updateConsortiumEvent(id: string, payload: CmsContentPayload) {
  const client = assertSupabase();
  const { data, error } = await client.from("consortium_events").update({
    title: payload.title,
    tagline: payload.tagline,
    description: payload.description,
    image_url: payload.imageUrl,
    event_date: payload.eventDate,
    status: payload.status || "published",
  }).eq("id", id).select("*").single();
  if (error) throw error;
  return data;
}

export async function deleteConsortiumEvent(id: string) {
  const client = assertSupabase();
  const { error } = await client.from("consortium_events").delete().eq("id", id);
  if (error) throw error;
}


export async function createNewsItem(item: { title: string; date: string; category: string; summary: string; image?: string; status: string }) {
  const client = supabase;
  if (!client) throw new Error("Supabase is missing");

  // Format date correctly if empty
  const payload = { ...item, date: item.date || new Date().toISOString() };
  if (!payload.image) {
    payload.image = "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80"; // fallback
  }

  const { data, error } = await client.from("news_items").insert(payload).select("*").single();
  if (error) {
    throw error;
  }
  return data;
}

export async function updateNewsItemStatus(id: string, status: string) {
  const client = supabase;
  if (!client) throw new Error("Supabase is missing");

  const { data, error } = await client.from("news_items").update({ status }).eq("id", id).select("*").single();
  if (error) {
    throw error;
  }
  return data;
}

export async function fetchResources() {
  const client = supabase;
  if (!client) return [];

  const { data, error } = await client.from("resources").select("*").order("created_at", { ascending: false });
  if (error) {
    console.error("Error fetching resources:", error);
    return [];
  }
  return data;
}
