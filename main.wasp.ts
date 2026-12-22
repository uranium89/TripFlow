import { api, app, page, query, route } from "@wasp.sh/spec";
import { App } from "./src/App" with { type: "ref" };
import { EmailVerificationPage } from "./src/auth/email/EmailVerificationPage" with { type: "ref" };
import { LoginPage } from "./src/auth/email/LoginPage" with { type: "ref" };
import { PasswordResetPage } from "./src/auth/email/PasswordResetPage" with { type: "ref" };
import { RequestPasswordResetPage } from "./src/auth/email/RequestPasswordResetPage" with { type: "ref" };
import { SignupPage } from "./src/auth/email/SignupPage" with { type: "ref" };
import { userSignupFields } from "./src/auth/email/userSignupFields" with { type: "ref" };
import { HomePage } from "./src/home/HomePage" with { type: "ref" };
import { getMe } from "./src/auth/queries" with { type: "ref" };
import { healthCheck } from "./src/health" with { type: "ref" };
import { catalogSpec } from "./src/catalog/catalog.wasp";
import { knowledgeSpec } from "./src/knowledge/knowledge.wasp";

export default app({
  name: "tripflow",
  wasp: { version: "^0.26.2" },
  title: "TripFlow",
  head: ["<link rel='icon' href='/favicon.ico' />"],
  auth: {
    userEntity: "User",
    methods: {
      email: {
        fromField: {
          name: "TripFlow",
          email: "hello@example.com",
        },
        userSignupFields,
        emailVerification: {
          clientRoute: "EmailVerificationRoute",
        },
        passwordReset: {
          clientRoute: "PasswordResetRoute",
        },
      },
    },
    onAuthSucceededRedirectTo: "/",
    onAuthFailedRedirectTo: "/login",
  },
  emailSender: {
    provider: "SMTP",
    defaultFrom: { name: "TripFlow", email: "no-reply@example.com" },
  },
  client: {
    rootComponent: App,
  },
  spec: [
    api("GET", "/health", healthCheck, { auth: false }),
    catalogSpec,
    knowledgeSpec,
    query(getMe, { entities: ["User"] }),
    route("HomeRoute", "/", page(HomePage)),
    route("LoginRoute", "/login", page(LoginPage)),
    route("SignupRoute", "/signup", page(SignupPage)),
    route(
      "RequestPasswordResetRoute",
      "/request-password-reset",
      page(RequestPasswordResetPage),
    ),
    route("PasswordResetRoute", "/password-reset", page(PasswordResetPage)),
    route(
      "EmailVerificationRoute",
      "/email-verification",
      page(EmailVerificationPage),
    ),
  ],
});
