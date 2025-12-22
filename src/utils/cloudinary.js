// src/utils/cloudinary.js

// Mengambil konfigurasi dari file .env
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

export const uploadToCloudinary = async (file) => {
  if (!file) return null;

  // Validasi: Pastikan konfigurasi ada
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    console.error("Konfigurasi Cloudinary belum dipasang di file .env");
    throw new Error("Missing Cloudinary Configuration");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", "agrobuyer"); // Opsional: nama folder di Cloudinary

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error(`Upload gagal: ${response.statusText}`);
    }

    const data = await response.json();

    if (data.secure_url) {
      return {
        url: data.secure_url,       // URL gambar (https)
        publicId: data.public_id    // ID gambar
      };
    } else {
      throw new Error("Gagal mendapatkan URL gambar dari respon Cloudinary");
    }
  } catch (error) {
    console.error("Error uploading to Cloudinary:", error);
    throw error;
  }
};