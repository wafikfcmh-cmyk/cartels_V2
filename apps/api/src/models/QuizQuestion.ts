import mongoose, { Schema, type InferSchemaType } from "mongoose";

const I18nStringSchema = {
  fr: { type: String, default: "" },
  en: { type: String, default: "" },
  ar: { type: String, default: "" },
};

const OptionSchema = new Schema(
  {
    text: I18nStringSchema,
  },
  { _id: false }
);

const QuizQuestionSchema = new Schema(
  {
    quizId: { type: Schema.Types.ObjectId, ref: "Quiz", required: true, index: true },
    order: { type: Number, default: 0 },
    type: { type: String, enum: ["mcq", "boolean"], required: true },
    stem: I18nStringSchema,
    options: { type: [OptionSchema], validate: [(v: unknown[]) => v.length >= 2 && v.length <= 8, "2–8 options"] },
    correctIndex: { type: Number, required: true, min: 0 },
    explanation: I18nStringSchema,
  },
  { timestamps: true }
);

QuizQuestionSchema.index({ quizId: 1, order: 1 });

export type QuizQuestionDoc = InferSchemaType<typeof QuizQuestionSchema> & { _id: mongoose.Types.ObjectId };
export const QuizQuestion = mongoose.model("QuizQuestion", QuizQuestionSchema);
