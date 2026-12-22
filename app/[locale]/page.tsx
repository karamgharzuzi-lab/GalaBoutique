import GalaHeroStage from "@/components/storefront/GalaHeroStage";

export const dynamic = "force-dynamic";

interface HomePageProps {
  params: { locale: string };
}

export default function HomePage({ params: { locale } }: HomePageProps) {
  const safeLocale = locale === "he" ? "he" : "en";
  return <GalaHeroStage locale={safeLocale} />;
}
