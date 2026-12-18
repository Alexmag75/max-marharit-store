'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

import AdminCategoriesEditor from './AdminCategoriesEditor';
import AdminProductsList from './AdminProductsList';
import AboutEditor from '@/components/admin/AboutEditor';
import ContactEditor from '@/components/admin/ContactEditor';
import ProductFormEditor from '@/components/admin/ProductFormEditor';
import { AdminSection } from '@/components/admin/AdminSidebar';
import AdminPagesEditor, { SitePageItem } from '@/components/admin/AdminPagesEditor';
import AdminDesignEditor from '@/components/admin/AdminDesignEditor';
import FormatsSoftwareManager from '@/components/admin/FormatsSoftwareManager';

export interface AdminCategory {
    id: number;
    slug: string;
    title: string;
}

export interface AdminStoreLink {
    id?: number;
    storeName: string;
    licenseType?: string | null;
    buttonLabel?: string | null;
    url: string;
    clicksCount?: number;
}

export interface AdminProduct {
    id: number;
    slug: string;
    title: string;
    price: string;
    description: string;
    tags?: string | null;
    coverImage?: string | null;
    formats?: string | null;
    assetCategoryId?: number | null;
    assetCategory?: { id: number; name: string } | null;
    assetCategories?: string[] | string | null;
    fileFormat: string | null;
    softwareVersion: string | null;
    viewsCount: number;
    categoryId: number;
    category: AdminCategory;
    images: { id: number; url: string; order: number; isCover?: boolean }[];
    storeLinks: AdminStoreLink[];
}

export default function AdminDashboard({
                                           categories,
                                           initialProducts,
                                           initialPages,
                                       }: {
    categories: AdminCategory[];
    initialProducts: AdminProduct[];
    initialPages: SitePageItem[];
}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const rawSection = searchParams.get('section');
    const urlSection: AdminSection =
        rawSection === 'products' ||
        rawSection === 'formats-software' ||
        rawSection === 'pages' ||
        rawSection === 'design' ||
        rawSection === 'contact' ||
        rawSection === 'categories' ||
        rawSection === 'about'
            ? rawSection
            : 'add-product';

    const [products, setProducts] = useState<AdminProduct[]>(initialProducts);
    const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
    const [manualOverride, setManualOverride] = useState<{
        value: AdminSection;
        forUrlSection: AdminSection;
    } | null>(null);

    const section: AdminSection =
        manualOverride && manualOverride.forUrlSection === urlSection
            ? manualOverride.value
            : urlSection;

    const handleSelectSection = (nextSection: AdminSection) => {
        setManualOverride(null);
        if (nextSection === 'add-product' && editingProduct !== null) {
            setEditingProduct(null);
        }
        router.push(
            nextSection === 'add-product'
                ? '/admin?section=add-product'
                : `/admin?section=${nextSection}`
        );
    };

    const startEdit = (product: AdminProduct) => {
        setEditingProduct(product);
        setManualOverride({ value: 'add-product', forUrlSection: urlSection });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSavedProduct = (savedProduct: AdminProduct, isEdit: boolean) => {
        if (isEdit) {
            setProducts((prev) =>
                prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
            );
        } else {
            setProducts((prev) => [savedProduct, ...prev]);
        }
        setEditingProduct(null);
        setManualOverride(null);
        router.refresh();
    };

    const handleDelete = async (productId: number, productTitle: string) => {
        if (!window.confirm(`Delete product «${productTitle}» and its local files?`)) return;

        try {
            const res = await fetch(`/api/admin/products/${productId}`, {
                method: 'DELETE',
            });
            if (res.ok) {
                setProducts((prev) => prev.filter((p) => p.id !== productId));
                if (editingProduct?.id === productId) setEditingProduct(null);
                router.refresh();
            }
        } catch {
        }
    };

    return (
        <div className="flex-1 bg-[#121215] text-white flex flex-col md:flex-row">
            <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8">
                {section === 'add-product' && (
                    <ProductFormEditor
                        key={editingProduct ? `edit-${editingProduct.id}` : 'create-product'}
                        categories={categories}
                        editingProduct={editingProduct}
                        onCancelEdit={() => setEditingProduct(null)}
                        onSaved={handleSavedProduct}
                    />
                )}

                {section === 'products' && (
                    <AdminProductsList
                        products={products}
                        categories={categories}
                        onAddClick={() => handleSelectSection('add-product')}
                        onEdit={startEdit}
                        onDelete={handleDelete}
                    />
                )}

                {section === 'pages' && <AdminPagesEditor initialPages={initialPages} />}
                {section === 'design' && <AdminDesignEditor />}
                {section === 'categories' && <AdminCategoriesEditor />}
                {section === 'formats-software' && <FormatsSoftwareManager />}
                {section === 'about' && <AboutEditor />}
                {section === 'contact' && <ContactEditor />}
            </main>
        </div>
    );
}