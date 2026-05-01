import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as JwtStrategy, ExtractJwt } from "passport-jwt";
import bcrypt from "bcryptjs";
import type { Request } from "express";
import { config } from "./config.js";
import { User, type UserDoc } from "./models/User.js";

function cookieExtractor(req: Request): string | null {
  const c = req.cookies?.token;
  return typeof c === "string" && c.length > 0 ? c : null;
}

export function configurePassport(): void {
  passport.use(
    new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
      try {
        const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
        if (!user) return done(null, false, { message: "Invalid credentials" });
        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) return done(null, false, { message: "Invalid credentials" });
        return done(null, user);
      } catch (e) {
        return done(e as Error);
      }
    })
  );

  passport.use(
    new JwtStrategy(
      {
        secretOrKey: config.jwtSecret,
        jwtFromRequest: ExtractJwt.fromExtractors([
          cookieExtractor,
          ExtractJwt.fromAuthHeaderAsBearerToken(),
        ]),
      },
      async (payload: { sub: string }, done) => {
        try {
          const user = await User.findById(payload.sub);
          if (!user) return done(null, false);
          return done(null, user);
        } catch (e) {
          return done(e as Error);
        }
      }
    )
  );
}

export type AuthedUser = UserDoc;
