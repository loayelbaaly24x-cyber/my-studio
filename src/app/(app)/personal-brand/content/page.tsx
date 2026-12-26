import type { Metadata } from "next";
import { ContentPage } from "@/components/pages/content-page";

export const metadata: Metadata = { title: "Content" };

export default function Page({ searchParams }: PageProps<"/personal-brand/content">) {
  return <ContentPage kind="personal_brand" searchParams={searchParams} />;
}
