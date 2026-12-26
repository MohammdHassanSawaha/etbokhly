import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import type { imageFile } from "./schema.js";

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

export async function uploadImage(
  file: z.output<typeof imageFile>,
  id: string,
  folder: "avatars" | "meals",
) {
  const settings = z
    .object({
      cloud_name: z.string().min(1),
      api_key: z.string().min(1),
      api_secret: z.string().min(1),
    })
    .safeParse({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
  if (!settings.success) throw new Error("Cloudinary is not configured");
  cloudinary.config(settings.data);
  const result = await cloudinary.uploader.upload(
    "data:" + file.mimetype + ";base64," + file.buffer.toString("base64"),
    {
      folder: "Etbokhly/" + folder,
      public_id: (folder === "avatars" ? "user_" : "meal_") + id + "_" + Date.now(),
      resource_type: "image",
    },
  );
  return result.secure_url;
}
