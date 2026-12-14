import { CompaniesView } from "@/components/CompaniesView";
import { getContent } from "@/lib/content";

export const metadata = { title: "Company lists" };

export default function CompaniesPage() {
  return <CompaniesView companies={getContent().companies} />;
}
