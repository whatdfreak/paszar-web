// Route group (public) — semua halaman storefront dibungkus
// Header, Footer, dan CartDrawer di sini.
// Admin layout di src/app/dashboard punya layoutnya sendiri.

import Header, { type SearchProductItem } from "@/components/public/Header";
import Footer from "@/components/public/Footer";
import CartDrawer from "@/components/public/CartDrawer";
import LangHydrator from "@/components/public/LangHydrator";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

async function getSearchProducts(): Promise<SearchProductItem[]> {
  try {
    const items = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        nameEn: true,
        slug: true,
        price: true,
        image: true,
        category: { select: { name: true, nameEn: true } },
      },
    });
    return items.map((p) => ({
      id: p.id,
      name: p.name,
      nameEn: p.nameEn,
      slug: p.slug,
      price: p.price,
      image: p.image,
      category: p.category.name,
      categoryEn: p.category.nameEn,
    }));
  } catch {
    return [];
  }
}

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const searchProducts = await getSearchProducts();

  return (
    <LangHydrator initialLang="id">
      <Header searchProducts={searchProducts} />
      <main className="flex-1">{children}</main>
      <Footer />
      {/* Global cart UI — rendered at layout level so they overlay everything */}
      <CartDrawer />
    </LangHydrator>
  );
}
