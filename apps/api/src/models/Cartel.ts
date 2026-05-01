import mongoose, { Schema, type InferSchemaType } from "mongoose";

const HistoryEntrySchema = new Schema(
  {
    at: { type: Date, default: Date.now },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    action: { type: String, required: true },
    changes: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const CartelSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    number: { type: String, required: true, unique: true, trim: true },
    macAddress: { type: String, default: "", trim: true },
    ipAddress: { type: String, default: "", trim: true },
    active: { type: Boolean, default: true },
    mode: { type: String, enum: ["kiosk", "test"], default: "kiosk" },
    defaultLang: { type: String, enum: ["fr", "en", "ar"], default: "fr" },
    speciesIds: [{ type: Schema.Types.ObjectId, ref: "Species" }],
    history: { type: [HistoryEntrySchema], default: [] },
  },
  { timestamps: true }
);

CartelSchema.index({ macAddress: 1 });

export type CartelDoc = InferSchemaType<typeof CartelSchema> & { _id: mongoose.Types.ObjectId };
export const Cartel = mongoose.model("Cartel", CartelSchema);
