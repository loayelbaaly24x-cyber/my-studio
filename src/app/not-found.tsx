import { ButtonLink } from "@/components/ui/button";

// The root 404 renders outside the app shell, so it shows both languages.
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="tabular text-[40px] font-semibold tracking-[-0.04em] text-faint">404</p>
      <h1 className="mt-2 text-[15px] font-medium text-ink">This page doesn&apos;t exist</h1>
      <p className="mt-1 text-[12.5px] text-muted">The link may be old, or the page has moved.</p>
      <p lang="ar" dir="rtl" className="mt-3 text-[13px] text-muted">الصفحة دي مش موجودة. ممكن يكون الرابط قديم أو الصفحة اتنقلت.</p>
      <ButtonLink href="/dashboard" className="mt-6">
        Back to dashboard · الرجوع للوحة التحكم
      </ButtonLink>
    </div>
  );
}
