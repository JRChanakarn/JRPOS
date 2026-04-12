"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Category, Product, ProductVariant, VariantFormData } from "@/types";
import { deleteProductImage } from "@/lib/storage";
import ImageUpload from "./ImageUpload";

interface Props {
  initialProduct?: Product;
  initialVariants?: ProductVariant[];
  categories: Category[];
}

function emptyVariant(): VariantFormData {
  return { sku: "", price: 0, stock: 0, size: "", color: "" };
}

export default function ProductForm({ initialProduct, initialVariants, categories }: Props) {
  const router = useRouter();
  const isEditing = !!initialProduct;

  const [name, setName] = useState(initialProduct?.name ?? "");
  const [categoryId, setCategoryId] = useState(initialProduct?.category_id ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initialProduct?.image ?? null);
  const [variants, setVariants] = useState<VariantFormData[]>(
    initialVariants?.map((v) => ({
      id: v.id,
      sku: v.sku,
      price: v.price,
      stock: v.stock,
      size: v.size ?? "",
      color: v.color ?? "",
    })) ?? [emptyVariant()]
  );
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const activeVariants = variants.filter((v) => !v._destroy);

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "กรุณากรอกชื่อสินค้า";
    if (!categoryId) errs.category = "กรุณาเลือกหมวดหมู่";

    if (activeVariants.length === 0) {
      errs.variants = "ต้องมีอย่างน้อย 1 ตัวเลือก";
    } else {
      activeVariants.forEach((v, i) => {
        if (!v.sku.trim()) errs[`sku_${i}`] = "กรุณากรอก SKU";
        if (v.price <= 0) errs[`price_${i}`] = "ราคาต้องมากกว่า 0";
        if (v.stock < 0) errs[`stock_${i}`] = "สต็อกต้องไม่ติดลบ";
      });

      // Check SKU duplicates within form
      const skus = activeVariants.map((v) => v.sku.trim().toLowerCase());
      const dupes = skus.filter((s, i) => s && skus.indexOf(s) !== i);
      if (dupes.length > 0) errs.variants = "มี SKU ซ้ำกัน";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);

    try {
      if (isEditing && initialProduct) {
        // Update product
        const { error: prodErr } = await supabase
          .from("products")
          .update({
            name: name.trim(),
            category_id: categoryId,
            image: imageUrl,
          })
          .eq("id", initialProduct.id);

        if (prodErr) throw prodErr;

        // Handle variants
        for (const v of variants) {
          if (v._destroy && v.id) {
            // Delete
            await supabase.from("product_variants").delete().eq("id", v.id);
          } else if (v.id && !v._destroy) {
            // Update
            await supabase
              .from("product_variants")
              .update({
                sku: v.sku.trim(),
                price: v.price,
                stock: v.stock,
                size: v.size || null,
                color: v.color || null,
              })
              .eq("id", v.id);
          } else if (!v.id && !v._destroy) {
            // Insert new
            await supabase.from("product_variants").insert({
              product_id: initialProduct.id,
              sku: v.sku.trim(),
              price: v.price,
              stock: v.stock,
              size: v.size || null,
              color: v.color || null,
            });
          }
        }
      } else {
        // Create product
        const { data: prod, error: prodErr } = await supabase
          .from("products")
          .insert({
            name: name.trim(),
            category_id: categoryId,
            image: imageUrl,
          })
          .select()
          .single();

        if (prodErr) throw prodErr;

        // Insert all variants
        const variantInserts = activeVariants.map((v) => ({
          product_id: prod.id,
          sku: v.sku.trim(),
          price: v.price,
          stock: v.stock,
          size: v.size || null,
          color: v.color || null,
        }));

        const { error: varErr } = await supabase
          .from("product_variants")
          .insert(variantInserts);

        if (varErr) throw varErr;
      }

      router.push("/admin/products");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("23505") || msg.includes("unique")) {
        setErrors({ variants: "รหัส SKU นี้ถูกใช้แล้ว กรุณาเปลี่ยน" });
      } else {
        alert(`เกิดข้อผิดพลาด: ${msg}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateVariant = (index: number, field: keyof VariantFormData, value: string | number) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v))
    );
  };

  const removeVariant = (index: number) => {
    setVariants((prev) => {
      const v = prev[index];
      if (v.id) {
        // Mark existing for deletion
        return prev.map((item, i) => (i === index ? { ...item, _destroy: true } : item));
      }
      // Remove new variant
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleRemoveImage = async () => {
    if (imageUrl && imageUrl.includes("supabase")) {
      await deleteProductImage(imageUrl);
    }
    setImageUrl(null);
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Back link */}
      <button
        onClick={() => router.push("/admin/products")}
        className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
        </svg>
        กลับไปรายการสินค้า
      </button>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        {isEditing ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
      </h1>

      <div className="space-y-6">
        {/* Product Info */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="mb-4 text-base font-semibold text-gray-900">ข้อมูลสินค้า</h2>

          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                ชื่อสินค้า <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น เสื้อม่อฮ่อม"
                className={`w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 ${
                  errors.name
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:border-indigo-500 focus:ring-indigo-500"
                }`}
              />
              {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                หมวดหมู่ <span className="text-red-500">*</span>
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-1 ${
                  errors.category
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500"
                    : "border-gray-300 focus:border-indigo-500 focus:ring-indigo-500"
                }`}
              >
                <option value="">เลือกหมวดหมู่</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-red-500">{errors.category}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">รูปภาพ</label>
              <ImageUpload
                currentImage={imageUrl}
                onUpload={setImageUrl}
                onRemove={handleRemoveImage}
              />
            </div>
          </div>
        </div>

        {/* Variants */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              ตัวเลือกสินค้า <span className="text-red-500">*</span>
            </h2>
            <button
              type="button"
              onClick={() => setVariants((prev) => [...prev, emptyVariant()])}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              + เพิ่มตัวเลือก
            </button>
          </div>

          {errors.variants && (
            <p className="mb-3 text-xs text-red-500">{errors.variants}</p>
          )}

          <div className="space-y-3">
            {variants.map((v, i) => {
              if (v._destroy) return null;
              const activeIndex = activeVariants.indexOf(v);
              return (
                <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">
                      ตัวเลือกที่ {activeIndex + 1}
                    </span>
                    {activeVariants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(i)}
                        className="text-sm text-red-500 hover:text-red-700"
                      >
                        ลบ
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">SKU *</label>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => updateVariant(i, "sku", e.target.value)}
                        placeholder="เช่น MHM-S"
                        className={`w-full rounded border px-2 py-1.5 text-sm ${
                          errors[`sku_${activeIndex}`] ? "border-red-300" : "border-gray-300"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">ราคา *</label>
                      <input
                        type="number"
                        value={v.price || ""}
                        onChange={(e) => updateVariant(i, "price", parseFloat(e.target.value) || 0)}
                        placeholder="0"
                        min="0"
                        className={`w-full rounded border px-2 py-1.5 text-sm ${
                          errors[`price_${activeIndex}`] ? "border-red-300" : "border-gray-300"
                        }`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">สต็อก *</label>
                      <input
                        type="number"
                        value={v.stock || ""}
                        onChange={(e) => updateVariant(i, "stock", parseInt(e.target.value) || 0)}
                        placeholder="0"
                        min="0"
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">ไซส์</label>
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) => updateVariant(i, "size", e.target.value)}
                        placeholder="เช่น S, M, L"
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">สี</label>
                      <input
                        type="text"
                        value={v.color}
                        onChange={(e) => updateVariant(i, "color", e.target.value)}
                        placeholder="เช่น แดง"
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={() => router.push("/admin/products")}
            className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-lg bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : isEditing ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}
          </button>
        </div>
      </div>
    </div>
  );
}
