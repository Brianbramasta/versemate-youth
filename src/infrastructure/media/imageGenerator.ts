import { toBlob } from "html-to-image";

export interface ImageExportOptions {
  width?: number;
  height?: number;
  pixelRatio?: number;
}

export async function elementToPngBlob(
  element: HTMLElement,
  options: ImageExportOptions = {},
): Promise<Blob> {
  const { width = 1080, height = 1920, pixelRatio = 2 } = options;

  const blob = await toBlob(element, {
    cacheBust: true,
    width,
    height,
    pixelRatio,
    style: {
      transform: "none",
      left: "0",
      top: "0",
    },
  });

  if (!blob) {
    throw new Error("Gagal mengonversi kartu ayat menjadi gambar.");
  }

  return blob;
}
