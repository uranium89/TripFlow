import { Link } from "react-router";
import { LoginForm } from "wasp/client/auth";
import { vi } from "../../i18n/vi";
import { AuthLayout } from "../AuthLayout";

export function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
      <br />
      <span className="text-sm font-medium text-neutral-900">
        {vi.auth.noAccountYet}{" "}
        <Link to="/signup" className="font-semibold underline">
          {vi.auth.goToSignup}
        </Link>
        .
      </span>
      <br />
      <span className="text-sm font-medium text-neutral-900">
        {vi.auth.forgotPassword}{" "}
        <Link to="/request-password-reset" className="font-semibold underline">
          {vi.auth.resetIt}
        </Link>
        .
      </span>
    </AuthLayout>
  );
}
