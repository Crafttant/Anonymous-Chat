import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, '../uploads');

// Ensure base uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

let isCloudinaryConfigured = false;

if (process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)) {
  try {
    const configObj = process.env.CLOUDINARY_URL 
      ? {} 
      : {
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key: process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET
        };
    cloudinary.config(configObj);
    isCloudinaryConfigured = true;
    console.log('Cloudinary configured successfully.');
  } catch (error) {
    console.error('Cloudinary configuration failed, falling back to local storage:', error.message);
  }
} else {
  console.log('Cloudinary credentials not provided. Using local disk storage.');
}

export const storageService = {
  uploadFile: async (file, roomId) => {
    if (isCloudinaryConfigured) {
      try {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: `timechat/${roomId}`,
          resource_type: 'auto'
        });
        // Delete local temp file created by multer
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
        return {
          url: result.secure_url,
          publicId: result.public_id,
          type: result.resource_type
        };
      } catch (error) {
        console.error('Cloudinary upload failed, falling back to local file path:', error.message);
      }
    }

    // Local Disk Storage fallback (move file from temp uploads/ to uploads/<roomId>/)
    const roomFolder = path.join(UPLOADS_DIR, roomId);
    if (!fs.existsSync(roomFolder)) {
      fs.mkdirSync(roomFolder, { recursive: true });
    }

    const filename = `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const destinationPath = path.join(roomFolder, filename);

    fs.renameSync(file.path, destinationPath);

    return {
      url: `/uploads/${roomId}/${filename}`,
      publicId: destinationPath, // store local path as reference for deletion
      type: file.mimetype.split('/')[0] // 'image', 'video', or 'audio'
    };
  },

  deleteRoomFiles: async (roomId) => {
    // 1. Local files cleanup
    const roomFolder = path.join(UPLOADS_DIR, roomId);
    if (fs.existsSync(roomFolder)) {
      try {
        fs.rmSync(roomFolder, { recursive: true, force: true });
        console.log(`Deleted local files for room: ${roomId}`);
      } catch (err) {
        console.error(`Error deleting local folder for room ${roomId}:`, err.message);
      }
    }

    // 2. Cloudinary files cleanup
    if (isCloudinaryConfigured) {
      try {
        // Delete all resources under folder `timechat/<roomId>`
        await cloudinary.api.delete_resources_by_prefix(`timechat/${roomId}`);
        await cloudinary.api.delete_folder(`timechat/${roomId}`);
        console.log(`Deleted Cloudinary assets for room: ${roomId}`);
      } catch (error) {
        // Folder might not exist or be empty, ignore
        console.log(`Cloudinary folder cleanup note: ${error.message}`);
      }
    }
  }
};
