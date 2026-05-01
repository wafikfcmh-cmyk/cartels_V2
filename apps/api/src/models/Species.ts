import mongoose, { Schema, type InferSchemaType } from "mongoose";
import type { SpeciesSectionKey } from "@cartel/shared";

const I18nStringSchema = {
  fr: { type: String, default: "" },
  en: { type: String, default: "" },
  ar: { type: String, default: "" },
};

const SectionSchema = new Schema(
  {
    key: {
      type: String,
      enum: [
        "localNames",
        "habitat",
        "size",
        "diet",
        "distribution",
        "particularity",
        "other",
      ] satisfies SpeciesSectionKey[],
      required: true,
    },
    title: I18nStringSchema,
    body: I18nStringSchema,
  },
  { _id: false }
);

const ImageSchema = new Schema(
  {
    url: { type: String, required: true },
    caption: I18nStringSchema,
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const SpeciesSchema = new Schema(
  {
    scientificName: { type: String, required: true, trim: true },
    commonName: I18nStringSchema,
    shortDescription: I18nStringSchema,
    sections: { type: [SectionSchema], default: [] },
    images: { type: [ImageSchema], default: [] },
    videoUrl: { type: String, default: "" },
    audioUrl: { type: String, default: "" },
    active: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

SpeciesSchema.index({ scientificName: "text", "commonName.fr": "text", "commonName.en": "text" });

export type SpeciesDoc = InferSchemaType<typeof SpeciesSchema> & { _id: mongoose.Types.ObjectId };
export const Species = mongoose.model("Species", SpeciesSchema);
