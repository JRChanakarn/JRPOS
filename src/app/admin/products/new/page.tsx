"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Category } from "@/types";
import ProductForm from "@/components/admin/ProductForm";

export default function NewProductPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("categories")
      .select("*")
      .order("name")
      .then(({ data }) => {
        if (data) setCategories(data);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <div className="py-8 text-center text-sm text-gray-400">กำลังโหลด...</div>;
  }

  return <ProductForm categories={categories} />;
}
