import type { Types } from "mongoose";

declare global {
  namespace Express {
    interface User {
      _id: Types.ObjectId;
      email: string;
      role: "admin" | "operator";
    }
  }
}

export {};
