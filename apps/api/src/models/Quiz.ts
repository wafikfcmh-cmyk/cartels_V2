import mongoose, { Schema, type InferSchemaType } from "mongoose";

const I18nStringSchema = {
  fr: { type: String, default: "" },
  en: { type: String, default: "" },
  ar: { type: String, default: "" },
};

const FeedbackMessagesSchema = new Schema(
  {
    perfect: I18nStringSchema,
    good: I18nStringSchema,
    retry: I18nStringSchema,
  },
  { _id: false }
);

const QuizSchema = new Schema(
  {
    cartelId: { type: Schema.Types.ObjectId, ref: "Cartel", required: true, index: true },
    title: I18nStringSchema,
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    settings: {
      soundsEnabled: { type: Boolean, default: true },
      animationsEnabled: { type: Boolean, default: true },
      pointsPerQuestion: { type: Number, default: 1 },
      messages: {
        type: FeedbackMessagesSchema,
        default: () => ({}),
      },
    },
  },
  { timestamps: true }
);

QuizSchema.index({ cartelId: 1, sortOrder: 1 });

export type QuizDoc = InferSchemaType<typeof QuizSchema> & { _id: mongoose.Types.ObjectId };
export const Quiz = mongoose.model("Quiz", QuizSchema);
