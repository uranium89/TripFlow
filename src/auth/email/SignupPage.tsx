import { Link } from "react-router";
import { SignupForm } from "wasp/client/auth";
import { vi } from "../../i18n/vi";
import { AuthLayout } from "../AuthLayout";

export function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm
        additionalFields={[
          {
            name: "username",
            type: "input",
            label: vi.auth.usernameLabel,
            validations: {
              required: vi.auth.usernameRequired,
              minLength: {
                value: 6,
                message: vi.auth.usernameMinLength,
              },
            },
          },
        ]}
      />
      <br />
      <span className="text-sm font-medium text-neutral-900">
        {vi.auth.alreadyHaveAccount}{" "}
        <Link to="/login" className="font-semibold underline">
          {vi.auth.goToLogin}
        </Link>
        .
      </span>
    </AuthLayout>
  );
}
