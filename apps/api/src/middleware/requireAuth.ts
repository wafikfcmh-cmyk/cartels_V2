import type { Request, Response, NextFunction } from "express";
import passport from "passport";

export type AuthedRequest = Request;

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  passport.authenticate("jwt", { session: false }, (err: Error | null, user: Express.User | false) => {
    if (err) {
      res.status(500).json({ error: "auth_error" });
      return;
    }
    if (!user) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    req.user = user as Express.User;
    next();
  })(req, res, next);
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== "admin") {
      res.status(403).json({ error: "forbidden" });
      return;
    }
    next();
  });
}
