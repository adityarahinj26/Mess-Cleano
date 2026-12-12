import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { auth, storage } from './firebase';

export interface CompressedPhotoResult {
  blob: Blob;
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

export async function compressImageFromSource(
  source: HTMLVideoElement | HTMLImageElement | File | Blob,
  maxDimension = 1080,
  quality = 0.78
): Promise<CompressedPhotoResult> {
  let imgWidth = 0;
  let imgHeight = 0;
  let drawSource: CanvasImageSource;

  if (source instanceof HTMLVideoElement) {
    imgWidth = source.videoWidth || 1280;
    imgHeight = source.videoHeight || 720;
    drawSource = source;
  } else if (source instanceof HTMLImageElement) {
    imgWidth = source.naturalWidth || 1080;
    imgHeight = source.naturalHeight || 810;
    drawSource = source;
  } else {
    const objectUrl = URL.createObjectURL(source);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Could not decode selected image file.'));
        image.src = objectUrl;
      });
      imgWidth = img.naturalWidth;
      imgHeight = img.naturalHeight;
      drawSource = img;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const scale = Math.min(1, maxDimension / Math.max(imgWidth, imgHeight));
  const targetWidth = Math.max(1, Math.round(imgWidth * scale));
  const targetHeight = Math.max(1, Math.round(imgHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  ctx.drawImage(drawSource, 0, 0, targetWidth, targetHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) {
          reject(new Error('Image compression failed.'));
          return;
        }
        resolve(b);
      },
      'image/jpeg',
      quality
    );
  });

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  return {
    blob,
    dataUrl,
    sizeKB: Math.max(1, Math.round(blob.size / 1024)),
    width: targetWidth,
    height: targetHeight,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode photo.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read photo data.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadPhotoWithProgress(
  blob: Blob,
  folder: 'complaint-photos' | 'resolution-photos' | 'profile-photos',
  filename: string,
  onProgress: (percent: number) => void
): Promise<string> {
  if (blob.size > 2 * 1024 * 1024) {
    throw new Error('Compressed photo exceeds 2 MB upload limit.');
  }

  onProgress(10);

  // Primary path: Firebase Storage with real uploadBytesResumable progress
  try {
    const storagePath = `${folder}/${filename}`;
    const storageRef = ref(storage, storagePath);

    const downloadUrl = await new Promise<string>((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, blob, {
        contentType: 'image/jpeg',
      });

      const timeoutId = window.setTimeout(() => {
        uploadTask.cancel();
        reject(new Error('Firebase Storage upload timed out.'));
      }, 9000);

      uploadTask.on(
        'state_changed',
        (snapshot) => {
          const pct = Math.round((snapshot.bytesTransferred / Math.max(1, snapshot.totalBytes)) * 100);
          onProgress(Math.max(15, pct));
        },
        (error) => {
          window.clearTimeout(timeoutId);
          reject(error);
        },
        async () => {
          window.clearTimeout(timeoutId);
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            onProgress(100);
            resolve(url);
          } catch (err) {
            reject(err);
          }
        }
      );
    });

    return downloadUrl;
  } catch (storageErr) {
    console.warn('Firebase Storage unavailable or unauthorized, using authenticated server upload:', storageErr);
  }

  // Fallback path: Authenticated server upload (/api/uploads)
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to upload photographs.');
  }
  const idToken = await user.getIdToken();
  onProgress(45);
  const imageBase64 = await blobToBase64(blob);
  onProgress(70);

  const response = await fetch('/api/uploads', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      imageBase64,
      mimeType: 'image/jpeg',
      folder,
    }),
  });

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || 'Photo upload failed. Please check your connection and retry.');
  }

  const data = (await response.json()) as { url: string };
  onProgress(100);
  return data.url;
}
