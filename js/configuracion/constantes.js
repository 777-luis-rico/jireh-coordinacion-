export const BUCKET_AVATARES = "coordinator-avatars";
export const BUCKET_IMAGENES_PRODUCTOS = "menu-product-images";

export const TAMANO_MAXIMO_AVATAR = 5 * 1024 * 1024;
export const TAMANO_MAXIMO_IMAGEN_PRODUCTO = 5 * 1024 * 1024;

export const EXTENSIONES_PRODUCTOS = new Map([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
    ["image/avif", "avif"]
]);

export const EXTENSIONES_IMAGEN = new Map([
    ["image/jpeg", "jpg"],
    ["image/png", "png"],
    ["image/webp", "webp"],
    ["image/avif", "avif"],
    ["image/gif", "gif"],
    ["image/heic", "heic"],
    ["image/heif", "heif"],
    ["image/heic-sequence", "heic"],
    ["image/heif-sequence", "heif"]
]);
