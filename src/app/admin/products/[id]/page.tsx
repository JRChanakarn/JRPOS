"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Category, Product, ProductVariant } from "@/types";
import ProductForm from "@/components/admin/ProductForm";

export default function EditProductPage() {
  const params = useParams();
  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      const [prodRes, catRes] = await Promise.all([
        supabase
          .from("products")
          .select("*, variants:product_variants(*)")
          .eq("id", id)
          .single(),
        supabase.from("categories").select("*").order("name"),
      ]);

      if (prodRes.data) {
        const { variants: v, ...p } = prodRes.data as Product & { variants: ProductVariant[] };
        setProduct(p);
        setVariants(v || []);
      }
      if (catRes.data) setCategories(catRes.data);
      setLoading(false);
    }
    fetch();
  }, [id]);

  if (loading) {
    return <div className="py-8 text-center text-sm text-gray-400">กำลังโหลด...</div>;
  }

  if (!product) {
    return <div className="py-8 text-center text-sm text-red-500">ไม่พบสินค้า</div>;
  }

  return (
    <ProductForm
      initialProduct={product}
      initialVariants={variants}
      categories={categories}
    />
  );
}
