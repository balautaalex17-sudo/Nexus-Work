import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { AuthForm } from "@/components/AuthForm";
import { signupAction } from "@/app/(auth)/actions";
import { BlobField } from "@/components/ui/BlobField";
import { Card } from "@/components/ui/Card";
import { LogoMark } from "@/components/ui/Logo";

export default async function SignupPage() {
  const t = await getTranslations("auth");
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="app-page min-h-screen relative overflow-hidden flex flex-col"
    >
      <BlobField
        blobs={[
          { shape: 1, color: "#5D7052", size: 460, top: "-140px", right: "-140px", opacity: 0.18 },
          { shape: 3, color: "#E6DCCD", size: 420, bottom: "-180px", left: "-140px", opacity: 0.5 },
        ]}
      />
      <Link
        href="/"
        className="absolute left-[clamp(2rem,8vw,9rem)] top-10 z-10 hidden items-center gap-3 border-b-0 lg:inline-flex"
      >
        <LogoMark size={36} />
        <span className="font-display text-xl font-semibold italic text-[#2C2C24]">{t("brand")}</span>
      </Link>
      <header className="px-4 pt-8 sm:px-6 lg:hidden">
        <div className="mx-auto w-full max-w-7xl">
          <Link href="/" className="inline-flex items-center gap-3 border-b-0">
            <LogoMark size={36} />
            <span className="font-display italic font-semibold text-xl text-[#2C2C24]">{t("brand")}</span>
          </Link>
        </div>
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pb-12 pt-0 lg:pt-0">
        <Card shapeIndex={2} className="w-full max-w-md px-8 md:px-12 py-12">
          <AuthForm
            title={t("signup.title")}
            subtitle={t("signup.subtitle")}
            submitLabel={t("signup.submit")}
            action={signupAction}
            passwordAutoComplete="new-password"
            requiresPasswordConfirmation
          />
          <p className="mt-8 pt-6 border-t border-dashed border-[#DED8CF] text-sm text-[#676256]">
            {t("signup.haveAccount")}{" "}
            <Link href="/login" className="font-bold text-[#5D7052]">
              {t("signup.logIn")}
            </Link>
            .
          </p>
        </Card>
      </div>
    </main>
  );
}
