"use client";

import { useState, type ComponentProps, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { EyeBoldIcon, LockKeyholeBoldIcon, LetterBoldIcon, UserBoldIcon } from "@solar-icons/react";
import {
  Button,
  Checkbox,
  Panel,
  TextField,
  isEmailAddress,
} from "@aideui/core";

type AuthMode = "login" | "register" | "forgot" | "reset";

type AuthCopy = {
  title: string;
  subtitle?: string;
  primaryLabel: string;
  footerText: string;
  footerLabel: string;
};

type AuthDraft = {
  name: string;
  username: string;
  email: string;
  password: string;
  confirm: string;
};

const emptyDraft: AuthDraft = {
  name: "",
  username: "",
  email: "",
  password: "",
  confirm: "",
};

const copyByMode: Record<AuthMode, AuthCopy> = {
  login: {
    title: "Welcome Back!",
    subtitle: "Welcome back, please enter your details.",
    primaryLabel: "Log in",
    footerText: "Don't have an account?",
    footerLabel: "Register now",
  },
  register: {
    title: "Welcome to AideUI!",
    subtitle: "Register now and start your adventure.",
    primaryLabel: "Register",
    footerText: "Already have an account?",
    footerLabel: "Log in",
  },
  forgot: {
    title: "Forgot Password",
    subtitle:
      "Enter a sample email address to preview the reset form.",
    primaryLabel: "Send Reset Instructions",
    footerText: "Back to log in page?",
    footerLabel: "Back now",
  },
  reset: {
    title: "Reset Password",
    primaryLabel: "Reset Password",
    footerText: "Don't have an account?",
    footerLabel: "Register now",
  },
};

function requiredEmail(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email.";
  if (!isEmailAddress(email)) return "Enter a valid email address.";
  return "";
}

function fieldError(mode: AuthMode, draft: AuthDraft, agreed: boolean) {
  const errors: Partial<Record<keyof AuthDraft | "agreed", string>> = {};
  if (mode === "register") {
    if (!draft.name.trim()) errors.name = "Enter your name.";
    if (!draft.username.trim()) errors.username = "Enter a username.";
  }
  if (mode === "login") {
    const identifier = draft.email.trim();
    if (!identifier) errors.email = "Enter your username or email.";
    else if (identifier.includes("@") && !isEmailAddress(identifier)) errors.email = "Enter a valid email address.";
  }
  if (mode === "register" || mode === "forgot") {
    const emailError = requiredEmail(draft.email);
    if (emailError) errors.email = emailError;
  }
  if (mode === "login" || mode === "register") {
    if (!draft.password.trim()) errors.password = "Enter a sample password.";
  }
  if (mode === "reset") {
    if (!draft.password.trim()) errors.password = "Enter a new password.";
    if (!draft.confirm) errors.confirm = "Confirm your new password.";
    else if (draft.password && draft.confirm !== draft.password) errors.confirm = "Passwords do not match.";
  }
  if (mode === "register" && !agreed) {
    errors.agreed = "Agree to the Terms & Privacy Policy to continue.";
  }
  return errors;
}

function invalidProps(message?: string) {
  return message ? { state: "error" as const, errorMessage: message } : {};
}

type AuthPageProps = {
  mode: AuthMode;
  basePath: string;
  enterPath: string;
  previewImage: string;
};

export function ProtaskAuthPage(props: AuthPageProps) {
  return <AuthForm key={props.basePath + props.mode} {...props} />;
}

function PasswordField(props: ComponentProps<typeof TextField>) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      autoComplete="off"
      placeholder="Your password..."
      iconLeft={<LockKeyholeBoldIcon size={18} />}
      iconRight={
        <Button variant="unstyled" type="button" aria-label={`${visible ? "Hide" : "Show"} ${props.label}`}
          onClick={() => setVisible(current => !current)}>
          <EyeBoldIcon size={18} />
        </Button>
      }
    />
  );
}

function AuthForm({ mode, basePath, enterPath, previewImage }: AuthPageProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<AuthDraft>(emptyDraft);
  const [agreed, setAgreed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const errors = attempted ? fieldError(mode, draft, agreed) : {};
  const copy = copyByMode[mode];
  const heroImage = previewImage.startsWith("/images/protask/")
    ? previewImage
    : "/images/protask/auth-login.jpg";

  const footerHref = mode === "login" || mode === "reset" ? `${basePath}/register` : basePath;
  const update = (key: keyof AuthDraft) => (value: string) =>
    setDraft(current => ({ ...current, [key]: value }));

  const go = (href: string) => {
    setDraft(emptyDraft);
    setAgreed(false);
    setAttempted(false);
    router.push(href);
  };

  const submit = () => {
    const nextErrors = fieldError(mode, draft, agreed);
    setAttempted(true);
    if (Object.keys(nextErrors).length) return;
    go(mode === "forgot" ? `${basePath}/reset-password` : enterPath);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const onFormKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.nativeEvent.isComposing || event.key !== "Enter") return;
    if (!(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    submit();
  };

  return (
    <main className="min-h-screen bg-background p-4 lg:p-6">
      <div className="grid min-h-[calc(100vh-32px)] grid-cols-1 gap-6 lg:min-h-[calc(100vh-48px)] lg:grid-cols-[minmax(360px,640px)_minmax(420px,1fr)]">
        <Panel variant="custom" as="section" className="relative hidden overflow-hidden rounded-2xl bg-fg-grey-100 lg:block">
          <Image
            src={heroImage}
            alt="AideUI sign-in preview"
            fill
            sizes="640px"
            className="object-cover object-left"
            priority
          />
        </Panel>

        <Panel variant="custom" as="section" className="relative flex min-h-[720px] items-center justify-center rounded-2xl bg-background">
          <div className="flex w-full max-w-96 flex-col items-center gap-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <h1 className="wrap-anywhere text-2xl font-semibold leading-8 tracking-fg text-fg-black">
                {copy.title}
              </h1>
              {copy.subtitle && (
                <p className="text-base font-normal leading-6 tracking-fg text-fg-grey-700">
                  {copy.subtitle}
                </p>
              )}
            </div>

            {(mode === "login" || mode === "register") && (
              <>
                <div className="flex w-full flex-col gap-4">
                  <SocialButton iconSrc="/images/brands/google.svg">
                    {mode === "login" ? "Log in with Google" : "Register with Google"}
                  </SocialButton>
                  <SocialButton iconSrc="/images/brands/facebook.svg">
                    {mode === "login" ? "Log in with Facebook" : "Register with Facebook"}
                  </SocialButton>
                </div>
                <div className="flex w-full items-center gap-2">
                  <div className="h-px flex-1 bg-fg-grey-200" />
                  <span className="text-sm font-normal leading-5 tracking-fg text-fg-grey-700">
                    or
                  </span>
                  <div className="h-px flex-1 bg-fg-grey-200" />
                </div>
              </>
            )}

            <form
              className="flex w-full flex-col gap-4"
              onSubmit={onSubmit}
              onKeyDown={onFormKeyDown}
              noValidate
              autoComplete="off"
              data-form-type="other"
            >
              {mode === "register" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <TextField
                    label="Name"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Your name..."
                    iconLeft={<UserBoldIcon size={18} />}
                    value={draft.name}
                    onChange={update("name")}
                    {...invalidProps(errors.name)}
                  />
                  <TextField
                    label="Username"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Your username..."
                    iconLeft={<UserBoldIcon size={18} />}
                    value={draft.username}
                    onChange={update("username")}
                    {...invalidProps(errors.username)}
                  />
                </div>
              )}

              {(mode === "login" || mode === "register" || mode === "forgot") && (
                <TextField
                  label={mode === "login" ? "Username/email" : "Email"}
                  type={mode === "login" ? "text" : "email"}
                  inputMode={mode === "login" ? "text" : "email"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={mode === "login" ? "Your username/email..." : "Your email..."}
                  iconLeft={<LetterBoldIcon size={18} />}
                  value={draft.email}
                  onChange={update("email")}
                  {...invalidProps(errors.email)}
                />
              )}

              {mode === "login" && (
                <PasswordField
                  label="Password"
                  value={draft.password}
                  onChange={update("password")}
                  headerAction={
                    <Button variant="unstyled"
                      type="button"
                      onClick={() => go(`${basePath}/forgot-password`)}
                      className="text-sm font-medium leading-5 tracking-fg text-fg-blue"
                    >
                      Forgot Password
                    </Button>
                  }
                  {...invalidProps(errors.password)}
                />
              )}

              {mode === "register" && (
                <>
                  <PasswordField
                    label="Password"
                    value={draft.password}
                    onChange={update("password")}
                    {...invalidProps(errors.password)}
                  />
                  <div className="flex items-start gap-2 overflow-hidden">
                    <Checkbox
                      checked={agreed}
                      onChange={setAgreed}
                      aria-label="Agree to the terms and privacy policy"
                      color="blue"
                    />
                    <span className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">
                      I agree to all the Terms & Privacy Policy
                    </span>
                  </div>
                  {errors.agreed && (
                    <p role="alert" className="text-xs text-fg-red">{errors.agreed}</p>
                  )}
                </>
              )}

              {mode === "reset" && (
                <>
                  <PasswordField
                    label="New Password"
                    value={draft.password}
                    onChange={update("password")}
                    {...invalidProps(errors.password)}
                  />
                  <PasswordField
                    label="Confirm Password"
                    value={draft.confirm}
                    onChange={update("confirm")}
                    {...invalidProps(errors.confirm)}
                  />
                </>
              )}

              <p className="text-xs text-fg-grey-700">Demo only. No account is created and no email is sent. Use sample details only.</p>
              <Button className="w-full" type="submit">
                {copy.primaryLabel}
              </Button>
            </form>

            <div className="flex items-center justify-center gap-2 text-sm leading-5 tracking-fg">
              <span className="font-normal text-fg-grey-700">{copy.footerText}</span>
              <Button variant="unstyled"
                type="button"
                onClick={() => go(footerHref)}
                className="font-bold text-fg-blue"
              >
                {copy.footerLabel}
              </Button>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-1 text-sm font-normal leading-5 tracking-fg text-fg-grey-700 md:flex">
            <span>2024 Made With By Sugab</span>
          </div>
        </Panel>
      </div>
    </main>
  );
}

function SocialButton({
  iconSrc,
  children,
}: {
  iconSrc: string;
  children: string;
}) {
  return (
    <Button
      type="button"
      color="grey"
      variant="tertiary"
      className="w-full"
      disabled
      title="Social sign-in is unavailable in this demo."
      iconLeft={<Image src={iconSrc} alt="" width={20} height={20} />}
    >
      {children}
    </Button>
  );
}
