import { assertSupabase } from "./shared";

export async function uploadDocument(file: File, bucket = 'documents') {
  const client = assertSupabase();
  const { data: userData } = await client.auth.getUser();
  if (!userData?.user) {
    // Graceful fallback for onboarding / pre-auth uploads to use the allowed verifications/ folder
    return uploadAnonymousDocument(file, bucket);
  }
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${userData.user.id}/${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  const { data, error } = await client.storage.from(bucket).upload(fileName, file);
  if (error) throw error;
  
  return data.path;
}

export async function uploadAnonymousDocument(file: File, bucket = 'documents') {
  const client = assertSupabase();
  const fileExt = file.name.split('.').pop();
  const fileName = `verifications/${Math.random().toString(36).substring(2)}.${fileExt}`;
  
  const { data, error } = await client.storage.from(bucket).upload(fileName, file);
  
  // If storage upload fails (likely due to RLS blocking anonymous uploads), 
  // gracefully fallback to Base64 encoding which gets saved in Postgres instead.
  if (error) {
    console.warn("Storage bucket upload failed, falling back to database encoding:", error.message);
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }
  
  return data.path;
}

export function extractStoragePath(pathOrUrl: string, bucket = 'documents'): string {
  if (!pathOrUrl) return '';
  const bucketMarker = `/${bucket}/`;
  const idx = pathOrUrl.indexOf(bucketMarker);
  if (idx !== -1) {
    let clean = pathOrUrl.substring(idx + bucketMarker.length);
    const qIdx = clean.indexOf('?');
    if (qIdx !== -1) clean = clean.substring(0, qIdx);
    return clean;
  }
  return pathOrUrl;
}

export async function getDocumentUrl(pathOrUrl: string, bucket = 'documents'): Promise<string | null> {
  try {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith("data:")) return pathOrUrl;
    const client = assertSupabase();
    const cleanPath = extractStoragePath(pathOrUrl, bucket);

    // If it's an external web URL (not in Supabase storage), return as-is
    if ((cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) && !cleanPath.includes(bucket)) {
      return cleanPath;
    }

    const { data: signedData, error: signedErr } = await client.storage.from(bucket).createSignedUrl(cleanPath, 3600);
    if (!signedErr && signedData?.signedUrl) {
      return signedData.signedUrl;
    }
    const { data: pubData } = client.storage.from(bucket).getPublicUrl(cleanPath);
    if (pubData?.publicUrl) {
      return pubData.publicUrl;
    }
    return pathOrUrl;
  } catch (e) {
    console.warn("Could not get storage URL:", e);
    return pathOrUrl;
  }
}

export async function downloadDocumentBlob(pathOrUrl: string, bucket = 'documents'): Promise<Blob | null> {
  try {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith("data:")) {
      const res = await fetch(pathOrUrl);
      return await res.blob();
    }
    const client = assertSupabase();
    const cleanPath = extractStoragePath(pathOrUrl, bucket);
    const { data, error } = await client.storage.from(bucket).download(cleanPath);
    if (!error && data) return data;

    // Fallback: try signed URL or direct fetch
    const signedUrl = await getDocumentUrl(cleanPath, bucket);
    if (signedUrl) {
      const res = await fetch(signedUrl);
      if (res.ok) return await res.blob();
    }
    return null;
  } catch (e) {
    console.warn("Could not download storage blob:", e);
    return null;
  }
}
