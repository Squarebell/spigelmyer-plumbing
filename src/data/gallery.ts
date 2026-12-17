import fs from "node:fs";
import path from "node:path";
import { sitePath } from "./site-path";
import { galleryCategories } from "./content";

type Photo = { category: string; file: string; alt: string };
const root = path.join(process.cwd(), "public/images/gallery");
const catalog: Photo[] = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));
export const categories = galleryCategories.map((cat) => {
  const directory = path.join(root, cat.id);
  const files = fs.existsSync(directory)
    ? fs.readdirSync(directory, { withFileTypes: true })
        .filter(f => f.isFile() && /\.(jpe?g|png|webp|gif)$/i.test(f.name))
        .map(f => f.name).sort()
    : [];

  // Preserve catalog order and include any files added directly to this folder.
  const remaining = new Set(files);
  const listed = catalog.filter(photo => photo.category === cat.id && remaining.delete(photo.file));
  const photos = [...listed, ...Array.from(remaining, file => ({ file, alt: "" }))];
  return {
    ...cat,
    images: photos.map(({ file, alt }, i) => ({
      src: sitePath(`/images/gallery/${cat.id}/${encodeURIComponent(file)}`),
      alt: alt?.trim() || `${cat.title} project photo ${i + 1}`,
    })),
  };
});
