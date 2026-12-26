import type { Metadata } from "next";
import { ContentPage } from "@/components/pages/content-page";

export const metadata: Metadata = { title: "Content" };

export default function Page({ searchParams }: PageProps<"/qatfa/content">) {
  return <ContentPage kind="qatfa" searchParams={searchParams} />;
}
