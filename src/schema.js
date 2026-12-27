import { z } from "zod";
z.config({jitless:true});
const id = z.string().regex(/^[a-z0-9-]+$/),
  str = z.string().trim().min(1),
  url = z
    .string()
    .regex(
      /^(content\/lectures|demo)\/[a-z0-9-]+\/(attachments\/)?[\w-]+\.(pdf|webp|png|jpe?g)$/,
    );
const common = z.object({ id, titleAr: str, titleEn: str }).passthrough();
const related = common.extend({
  lecture: id.or(z.literal("")).optional(),
  category: id.or(z.literal("")).optional(),
  image: url.optional(),
});
export const schema = z.object({
  settings: z
    .object({
      name: str,
      counter: z
        .string()
        .regex(/^(?:[a-z0-9][a-z0-9-]{0,60})?$/)
        .optional(),
      previous: z.number().int().nonnegative().optional(),
      logo: url.optional(),
      favicon: url.optional(),
      image: url.optional(),
    })
    .passthrough(),
  version: z.object({ id, updated: str }),
  categories: z.array(common.extend({ image: url.optional() })),
  lectures: z.array(
    common
      .extend({
        category: id,
        presented: z.iso.date().or(z.literal("")),
        residents: z.array(str),
        supervisor: z.string().optional(),
        featured: z.boolean().optional(),
        order: z.number().nonnegative().optional(),
        pdf: url.optional(),
        lesson: z
          .string()
          .regex(/^lessons\/[a-z0-9-]+\.html$/)
          .optional(),
        cover: url.optional(),
        pages: z.number().int().positive().optional(),
        version: z.number().positive(),
        attachments: z.array(url).optional(),
      })
      .refine(
        (l) =>
          l.lesson
            ? l.lesson === "lessons/" + l.id + ".html" && !l.pdf
            : !!l.pdf && !!l.pages && !!l.presented && !!l.residents.length,
        "Missing file or metadata",
      ),
  ),
  questions: z.array(
    related
      .extend({ options: str, correct: str })
      .refine(
        (x) =>
          x.options.split("\n").length >= 2 &&
          x.correct
            .split(",")
            .every(
              (i) =>
                Number.isInteger(+i) &&
                +i > 0 &&
                +i <= x.options.split("\n").length,
            ),
        "Invalid options or answer",
      ),
  ),
  exams: z.array(related),
  cases: z.array(related),
  osce: z.array(related),
  flashcards: z.array(related.extend({ back: str })),
  announcements: z.array(related),
});
export const keys = Object.keys(schema.shape);
export function validate(data) {
  const db = schema.parse(data);
  for (const list of Object.values(db).filter(Array.isArray)) {
    if (new Set(list.map((x) => x.id)).size !== list.length)
      throw Error("Duplicate ID");
    for (const x of list) {
      if (x.category && !db.categories.some((c) => c.id === x.category))
        throw Error("قسم مستخدم أو غير موجود");
      if (x.lecture && !db.lectures.some((l) => l.id === x.lecture))
        throw Error("محاضرة مرتبطة بمحتوى آخر");
    }
  }
  return db;
}
export function paths(d) {
  return [
    d.settings.logo,
    d.settings.image,
    d.settings.favicon,
    ...Object.values(d)
      .filter(Array.isArray)
      .flat()
      .flatMap((x) => [
        x.pdf,
        x.lesson,
        x.cover,
        x.image,
        ...(x.attachments || []),
      ]),
  ].filter(Boolean);
}
