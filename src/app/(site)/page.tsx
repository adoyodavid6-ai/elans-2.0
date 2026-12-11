import type { Metadata } from "next";
import { getCatalogue } from "@/lib/content";
import { JsonLd, organisationLd } from "@/components/site/JsonLd";
import { NavyHome } from "@/components/site/home/NavyHome";

export const metadata: Metadata = {
  title: { absolute: "Elans · Automation for every department" },
  description:
    "Finance, sales, operations, HR, procurement, compliance and reporting, connected on one platform. Elans designs, builds and runs the workflows, and a person approves anything that matters.",
  alternates: { canonical: "/" },
};
export const revalidate = 60;

export default async function Home() {
  const cat = await getCatalogue();
  return (
    <>
      <JsonLd data={organisationLd(cat.settings)} />
      <NavyHome />
    </>
  );
}
